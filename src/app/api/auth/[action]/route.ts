import { NextRequest, NextResponse } from 'next/server';
import { pool, query } from '@/lib/db';
import { hashPassword, verifyPassword, signToken, getTokenFromRequest, verifyToken } from '@/lib/auth-server';
import { activateUserPrograms } from '@/lib/user-activation';
import { ADMIN_WHATSAPP_LOCAL, isValidWhatsapp, normalizeWhatsapp } from '@/lib/whatsapp';
import { v4 as uuidv4 } from 'uuid';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ action: string }> }
) {
  const { action } = await params;

  try {
    if (action === 'login') {
      const body = await req.json();
      const email = body.email?.trim().toLowerCase();
      const password = body.password;

      if (!email || !password) {
        return NextResponse.json({ error: { message: 'Email dan password wajib diisi' } }, { status: 400 });
      }

      const { rows } = await query(
        `SELECT * FROM public.users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
        [email]
      );

      if (rows.length === 0) {
        return NextResponse.json({ error: { message: 'Email atau password salah' } }, { status: 401 });
      }

      const userRow = rows[0];

      // Akun tanpa password lokal (dibuat via Google / migrasi) tidak boleh "diklaim" dengan
      // password apa pun yang pertama kali dicoba: siapa pun yang tahu emailnya bisa mengambil
      // alih akun. Pengguna seperti ini harus login dengan Google.
      if (!userRow.encrypted_password) {
        return NextResponse.json(
          { error: { message: 'Akun ini belum memiliki password. Silakan masuk dengan Google.' } },
          { status: 401 }
        );
      }

      if (!verifyPassword(password, userRow.encrypted_password)) {
        return NextResponse.json({ error: { message: 'Email atau password salah' } }, { status: 401 });
      }

      const user = {
        id: userRow.id,
        email: userRow.email,
        role: userRow.roleId || userRow.role_id || 'learner',
        roleId: userRow.roleId || userRow.role_id || 'learner',
        has_password: true,
        user_metadata: {
          full_name: userRow.full_name || userRow.username || email.split('@')[0],
          username: userRow.username,
          avatar_url: userRow.avatar_url || userRow.metadata?.avatar_url || null,
          ...(userRow.metadata || {})
        },
        app_metadata: {},
        created_at: userRow.created_at,
      };

      const token = signToken({
        id: user.id,
        email: user.email,
        role: user.role,
        roleId: user.roleId,
        user_metadata: user.user_metadata,
      });

      const session = {
        access_token: token,
        token_type: 'bearer',
        expires_in: 3600 * 24 * 30,
        user,
      };

      const response = NextResponse.json({ data: { user, session }, error: null });

      response.cookies.set('hiaqli_token', token, {
        httpOnly: false, // Accessible to JS client for sync
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 3600 * 24 * 30,
      });

      return response;
    }

    if (action === 'register' || action === 'signup') {
      const body = await req.json();
      const email = body.email?.trim().toLowerCase();
      const password = body.password;
      const metadata = body.options?.data || {};

      if (!email || !password) {
        return NextResponse.json({ error: { message: 'Email dan password wajib diisi' } }, { status: 400 });
      }
      if (typeof password !== 'string' || password.length < 6) {
        return NextResponse.json({ error: { message: 'Password minimal 6 karakter' } }, { status: 400 });
      }

      const rawPhone = metadata.whatsapp || metadata.phone || '';
      if (!isValidWhatsapp(rawPhone)) {
        return NextResponse.json(
          { error: { message: 'Nomor WhatsApp aktif wajib diisi dengan format yang valid.' } },
          { status: 400 }
        );
      }

      if (metadata.saved_admin_wa !== true) {
        return NextResponse.json(
          {
            error: {
              message: `Wajib menyimpan nomor WhatsApp Admin (${ADMIN_WHATSAPP_LOCAL}) di kontak HP terlebih dahulu sebelum mendaftar.`,
            },
          },
          { status: 400 }
        );
      }

      // Check existing
      const existing = await query(
        `SELECT id FROM public.users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
        [email]
      );

      if (existing.rows.length > 0) {
        return NextResponse.json({ error: { message: 'Email sudah terdaftar. Silakan login.' } }, { status: 400 });
      }

      const id = uuidv4();
      const hashed = hashPassword(password);
      const username = metadata.username || metadata.full_name || email.split('@')[0];
      const fullName = metadata.full_name || username;
      const phone = normalizeWhatsapp(rawPhone);
      const salutation = metadata.salutation || 'Ukhti';
      const firstNameRaw = (fullName || username || 'AQLI').split(' ')[0].toUpperCase().replace(/[^A-Z0-9]/g, '') || 'AQLI';

      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        let referredById: string | null = null;
        if (typeof metadata.referred_by_code === 'string' && metadata.referred_by_code.trim()) {
          const refRes = await client.query(
            `SELECT id FROM public.users WHERE UPPER(referral_code) = UPPER($1) LIMIT 1`,
            [metadata.referred_by_code.trim()]
          );
          referredById = refRes.rows[0]?.id || null;
        }

        let referralCode = `AQLI-${firstNameRaw}01`;
        for (let seq = 1; seq <= 99; seq++) {
          const candidate = `AQLI-${firstNameRaw}${String(seq).padStart(2, '0')}`;
          const taken = await client.query(
            `SELECT id FROM public.users WHERE referral_code = $1 LIMIT 1`,
            [candidate]
          );
          if (taken.rows.length === 0) {
            referralCode = candidate;
            break;
          }
          if (seq === 99) {
            referralCode = `AQLI-${firstNameRaw}${Math.floor(100 + Math.random() * 899)}`;
          }
        }

        const mergedMeta = {
          has_chosen_salutation: true,
          ...metadata,
          has_saved_admin_wa: true,
          saved_admin_wa_number: ADMIN_WHATSAPP_LOCAL,
          saved_admin_wa_at: new Date().toISOString(),
        };
        await client.query(
          `INSERT INTO public.users (
            id, email, encrypted_password, username, full_name, phone, whatsapp,
            salutation, referred_by_id, referral_code, role_id, "roleId", metadata, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'learner', 'learner', $11, now(), now())`,
          [id, email, hashed, username, fullName, phone, phone, salutation, referredById, referralCode, JSON.stringify(mergedMeta)]
        );

        await activateUserPrograms(client, id);
        await client.query('COMMIT');
      } catch (txErr) {
        try {
          await client.query('ROLLBACK');
        } catch {}
        throw txErr;
      } finally {
        client.release();
      }

      const user = {
        id,
        email,
        role: 'learner',
        roleId: 'learner',
        has_password: true,
        user_metadata: {
          full_name: fullName,
          username,
          ...metadata,
          has_saved_admin_wa: true,
          saved_admin_wa_number: ADMIN_WHATSAPP_LOCAL,
        },
        app_metadata: {},
        created_at: new Date().toISOString(),
      };

      const token = signToken({
        id: user.id,
        email: user.email,
        role: user.role,
        roleId: user.roleId,
        user_metadata: user.user_metadata,
      });

      const session = {
        access_token: token,
        token_type: 'bearer',
        expires_in: 3600 * 24 * 30,
        user,
      };

      const response = NextResponse.json({ data: { user, session }, error: null });

      response.cookies.set('hiaqli_token', token, {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 3600 * 24 * 30,
      });

      return response;
    }

    if (action === 'set-password' || action === 'update-user' || action === 'update-password') {
      const token = getTokenFromRequest(req);
      if (!token) {
        return NextResponse.json({ error: { message: 'Sesi tidak ditemukan. Silakan masuk kembali.' } }, { status: 401 });
      }
      const decoded = verifyToken(token);
      if (!decoded?.id) {
        return NextResponse.json({ error: { message: 'Tautan atau sesi telah kedaluwarsa.' } }, { status: 401 });
      }

      const body = await req.json();
      const { password, current_password } = body;

      if (!password || typeof password !== 'string' || password.length < 6) {
        return NextResponse.json({ error: { message: 'Kata sandi minimal 6 karakter.' } }, { status: 400 });
      }

      const existingRes = await query(
        `SELECT * FROM public.users WHERE id = $1 LIMIT 1`,
        [decoded.id]
      );
      if (existingRes.rows.length === 0) {
        return NextResponse.json({ error: { message: 'Pengguna tidak ditemukan.' } }, { status: 404 });
      }

      const existingUser = existingRes.rows[0];
      if (existingUser.encrypted_password) {
        if (!current_password || typeof current_password !== 'string') {
          return NextResponse.json(
            { error: { message: 'Kata sandi saat ini wajib diisi untuk mengubah kata sandi.' } },
            { status: 400 }
          );
        }
        if (!verifyPassword(current_password, existingUser.encrypted_password)) {
          return NextResponse.json(
            { error: { message: 'Kata sandi saat ini tidak sesuai.' } },
            { status: 401 }
          );
        }
      }

      const hashed = hashPassword(password);
      const { rows } = await query(
        `UPDATE public.users SET encrypted_password = $1, updated_at = now() WHERE id = $2 RETURNING *`,
        [hashed, decoded.id]
      );

      const u = rows[0];
      const user = {
        id: u.id,
        email: u.email,
        role: u.roleId || u.role_id || 'learner',
        roleId: u.roleId || u.role_id || 'learner',
        has_password: true,
        user_metadata: {
          full_name: u.full_name || u.username || u.email?.split('@')[0],
          username: u.username,
          ...(u.metadata || {}),
        },
        app_metadata: {},
        created_at: u.created_at,
      };

      const session = {
        access_token: token,
        token_type: 'bearer',
        expires_in: 3600 * 24 * 30,
        user,
      };

      return NextResponse.json({ data: { user, session }, error: null });
    }

    if (action === 'logout' || action === 'signout') {
      const response = NextResponse.json({ data: { success: true }, error: null });
      response.cookies.set('hiaqli_token', '', {
        path: '/',
        expires: new Date(0),
      });
      return response;
    }

    return NextResponse.json({ error: { message: 'Invalid action' } }, { status: 404 });
  } catch (err: any) {
    console.error(`[AUTH_API_ERROR] ${action}:`, err);
    return NextResponse.json({ error: { message: err.message || 'Internal Server Error' } }, { status: 500 });
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ action: string }> }
) {
  const { action } = await params;

  try {
    if (action === 'me' || action === 'session') {
      const token = getTokenFromRequest(req);
      if (!token) {
        return NextResponse.json({ data: { user: null, session: null }, error: null });
      }

      const decoded = verifyToken(token);
      if (!decoded) {
        return NextResponse.json({ data: { user: null, session: null }, error: null });
      }

      // Fetch fresh user data from DB
      const { rows } = await query(
        `SELECT * FROM public.users WHERE id = $1 LIMIT 1`,
        [decoded.id]
      );

      if (rows.length === 0) {
        return NextResponse.json({ data: { user: null, session: null }, error: null });
      }

      const u = rows[0];
      const avatarUrl = u.avatar_url || u.metadata?.avatar_url || (decoded as any)?.user_metadata?.avatar_url || null;
      const user = {
        id: u.id,
        email: u.email,
        role: u.roleId || u.role_id || 'learner',
        roleId: u.roleId || u.role_id || 'learner',
        has_password: Boolean(u.encrypted_password),
        user_metadata: {
          full_name: u.full_name || u.username || u.email?.split('@')[0],
          username: u.username,
          avatar_url: avatarUrl,
          ...(u.metadata || {}),
          ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
        },
        app_metadata: {},
        created_at: u.created_at,
      };

      const session = {
        access_token: token,
        token_type: 'bearer',
        expires_in: 3600 * 24 * 30,
        user,
      };

      return NextResponse.json({ data: { user, session }, error: null });
    }

    return NextResponse.json({ error: { message: 'Invalid action' } }, { status: 404 });
  } catch (err: any) {
    console.error(`[AUTH_GET_ERROR] ${action}:`, err);
    return NextResponse.json({ error: { message: err.message } }, { status: 500 });
  }
}
