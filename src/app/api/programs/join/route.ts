import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getAuthContext } from '@/lib/auth-server';
import { isProgramFree, programKeyFromType } from '@/lib/program-settings';
import { ADMIN_WHATSAPP_LOCAL, isValidWhatsapp, normalizeWhatsapp } from '@/lib/whatsapp';
import { ALL_JUZ_NUMBERS, assignMufradatGroup, AssignedGroupInfo } from '@/lib/user-activation';

function fail(message: string, status: number) {
  return NextResponse.json({ error: { message } }, { status });
}

/**
 * Join a FREE program: records the registration as verified and activates access
 * immediately (the same profile changes an admin approval makes, minus billing).
 */
export async function POST(req: NextRequest) {
  const ctx = await getAuthContext(req);
  if (!ctx.userId) return fail('Silakan login terlebih dahulu.', 401);

  let body: any;
  try {
    body = await req.json();
  } catch {
    return fail('Body tidak valid.', 400);
  }

  const halaqahId = typeof body.halaqah_id === 'string' ? body.halaqah_id : '';
  if (!/^[0-9a-f-]{36}$/i.test(halaqahId)) return fail('Program tidak valid.', 400);

  const userName = typeof body.user_name === 'string' ? body.user_name.trim().slice(0, 120) : '';
  const rawWhatsapp = typeof body.whatsapp === 'string' ? body.whatsapp : '';
  if (!userName) return fail('Nama wajib diisi.', 400);
  if (!isValidWhatsapp(rawWhatsapp)) return fail('Nomor WhatsApp tidak valid.', 400);
  const whatsapp = normalizeWhatsapp(rawWhatsapp);

  const level = Number.isInteger(body.level) && body.level >= 1 && body.level <= 3 ? body.level : null;
  const targetJuz = Number.isInteger(body.target_juz) && body.target_juz >= 1 && body.target_juz <= 30 ? body.target_juz : null;

  // Only known, short metadata fields from the client are stored.
  const rawMeta = body.metadata && typeof body.metadata === 'object' && !Array.isArray(body.metadata) ? body.metadata : {};
  if (rawMeta.savedAdminWa !== true) {
    return fail(
      `Wajib menyimpan nomor WhatsApp Admin Hi AQLI (${ADMIN_WHATSAPP_LOCAL}) di kontak HP dan mencentang konfirmasi terlebih dahulu.`,
      400
    );
  }

  const metadata: Record<string, string | boolean> = {
    akadAccepted: rawMeta.akadAccepted === true,
    savedAdminWa: true,
    savedAdminWaNumber: ADMIN_WHATSAPP_LOCAL,
  };
  for (const key of ['schedule', 'target', 'level'] as const) {
    if (typeof rawMeta[key] === 'string' && rawMeta[key].length <= 40) metadata[key] = rawMeta[key];
  }

  const client = await pool.connect();
  try {
    const { rows: halaqahRows } = await client.query(
      `SELECT id, title, program_type, quota, is_premium, base_price FROM public.halaqahs WHERE id = $1 LIMIT 1`,
      [halaqahId]
    );
    const halaqah = halaqahRows[0];
    if (!halaqah) return fail('Program tidak ditemukan.', 404);

    const programKey = programKeyFromType(halaqah.program_type);
    if (!isProgramFree(programKey, halaqah)) {
      return fail('Program ini berbayar. Silakan gunakan alur pembayaran.', 409);
    }

    await client.query('BEGIN');

    const { rows: userRows } = await client.query(
      `SELECT id, email, followed_halaqahs, mufradat_group_id, mufradat_accessible_juz, is_tikrar_paid, is_blacklisted
         FROM public.users WHERE id = $1 FOR UPDATE`,
      [ctx.userId]
    );
    const user = userRows[0];
    if (!user) {
      await client.query('ROLLBACK');
      return fail('Akun tidak ditemukan.', 404);
    }
    if (user.is_blacklisted) {
      await client.query('ROLLBACK');
      return fail('Akun ini tidak dapat mendaftar program. Silakan hubungi admin.', 403);
    }

    // Idempotent: reuse an existing active registration for this program.
    const { rows: existingRows } = await client.query(
      `SELECT id FROM public.halaqah_registrations
        WHERE user_id = $1 AND halaqah_id = $2 AND status IN ('verified', 'active')
        LIMIT 1`,
      [ctx.userId, halaqahId]
    );

    let registrationId: string = existingRows[0]?.id;
    if (!registrationId) {
      // A pending registration from the old paid flow is promoted instead of duplicated.
      const { rows: pendingRows } = await client.query(
        `UPDATE public.halaqah_registrations
            SET status = 'verified', verified_at = now(), start_date = now(), updated_at = now(),
                metadata = COALESCE(metadata, '{}'::jsonb) || $3::jsonb
          WHERE id = (
            SELECT id FROM public.halaqah_registrations
             WHERE user_id = $1 AND halaqah_id = $2 AND status = 'pending_verification'
               AND (payment_type IS NULL OR payment_type = 'initial')
             ORDER BY created_at DESC LIMIT 1
          )
          RETURNING id`,
        [
          ctx.userId,
          halaqahId,
          JSON.stringify({
            promoted_free: true,
            savedAdminWa: true,
            savedAdminWaNumber: ADMIN_WHATSAPP_LOCAL,
          }),
        ]
      );
      registrationId = pendingRows[0]?.id;
    }

    if (!registrationId && (programKey === 'ngaji' || programKey === 'halaqah') && Number(halaqah.quota) > 0) {
      await client.query(`SELECT id FROM public.halaqahs WHERE id = $1 FOR UPDATE`, [halaqahId]);
      const { rows: countRows } = await client.query(
        `SELECT count(*)::int AS n FROM public.halaqah_registrations
          WHERE halaqah_id = $1 AND status IN ('verified', 'active', 'pending_verification')`,
        [halaqahId]
      );
      if ((countRows[0]?.n || 0) >= Number(halaqah.quota)) {
        await client.query('ROLLBACK');
        return fail('Kuota kelas ini sudah penuh.', 409);
      }
    }

    if (!registrationId) {
      registrationId = crypto.randomUUID();
      await client.query(
        `INSERT INTO public.halaqah_registrations (
           id, user_id, user_name, user_email, whatsapp, halaqah_id, halaqah_title,
           is_paid, level, target_juz, amount, payment_method, status,
           registration_fee, referral_discount_amount, unique_code, metadata,
           verified_at, start_date, created_at, updated_at
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7,
           false, $8, $9, 0, 'free', 'verified',
           0, 0, 0, $10,
           now(), now(), now(), now()
         )`,
        [
          registrationId, ctx.userId, userName, user.email, whatsapp, halaqahId, halaqah.title,
          level, targetJuz, JSON.stringify({ ...metadata, free_program: true }),
        ]
      );
    }

    // Profile access activation + persist saved admin WA confirmation
    const followed: string[] = Array.isArray(user.followed_halaqahs) ? user.followed_halaqahs : [];
    const sets: string[] = [
      'followed_halaqahs = $2',
      'whatsapp = $3',
      "metadata = COALESCE(metadata, '{}'::jsonb) || $4::jsonb",
      'updated_at = now()',
    ];
    const values: any[] = [
      ctx.userId,
      JSON.stringify(followed.includes(halaqahId) ? followed : [...followed, halaqahId]),
      whatsapp,
      JSON.stringify({
        has_saved_admin_wa: true,
        saved_admin_wa_number: ADMIN_WHATSAPP_LOCAL,
        saved_admin_wa_at: new Date().toISOString(),
      }),
    ];
    const push = (sql: string, value: any) => {
      values.push(value);
      sets.push(sql.replace('?', `$${values.length}`));
    };

    let assignedGroup: AssignedGroupInfo | null = null;
    if (programKey === 'mufradat') {
      if (!user.mufradat_group_id) {
        assignedGroup = await assignMufradatGroup(client);
        push('mufradat_group_id = ?', assignedGroup.id);
      } else {
        const { rows: grpRows } = await client.query<AssignedGroupInfo>(
          `SELECT id, name, whatsapp_link FROM public.mufradat_groups WHERE id = $1 LIMIT 1`,
          [user.mufradat_group_id]
        );
        assignedGroup = grpRows[0] || null;
      }

      const currentJuz: number[] = Array.isArray(user.mufradat_accessible_juz) ? user.mufradat_accessible_juz : [];
      const mergedJuz = Array.from(new Set([...currentJuz, ...ALL_JUZ_NUMBERS])).sort((a, b) => a - b);
      push('mufradat_accessible_juz = ?::jsonb', JSON.stringify(mergedJuz));
      push('mufradat_status = ?', 'active');

      if (typeof metadata.schedule === 'string') {
        const { rows: schedCols } = await client.query(
          `SELECT column_name FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'mufradat_schedule'`
        );
        if (schedCols.length > 0) {
          push('mufradat_schedule = ?', metadata.schedule);
        }
      }
    }

    if (programKey === 'tikrar') {
      push('is_tikrar_paid = ?', true);
      const { rows: juzCols } = await client.query(
        `SELECT column_name FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'users' AND column_name IN ('paid_juz', 'paidJuz')`
      );
      for (const { column_name } of juzCols) {
        push(`${column_name === 'paidJuz' ? '"paidJuz"' : 'paid_juz'} = ?`, targetJuz || 30);
      }
      push('tikrar_level = ?', level || 3);
      if (!user.is_tikrar_paid) sets.push('tikrar_start_date = now()');
    }

    await client.query(`UPDATE public.users SET ${sets.join(', ')} WHERE id = $1`, values);
    await client.query('COMMIT');

    return NextResponse.json({
      data: {
        registration_id: registrationId,
        program: programKey,
        mufradat_group: assignedGroup,
      },
      error: null,
    });
  } catch (err: any) {
    try {
      await client.query('ROLLBACK');
    } catch {}
    console.error('[PROGRAM_JOIN_ERROR]', err);
    return fail('Gagal mendaftar program.', 500);
  } finally {
    client.release();
  }
}
