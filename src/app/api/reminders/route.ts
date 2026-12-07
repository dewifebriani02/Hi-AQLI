import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getAuthContext } from '@/lib/auth-server';
import { whatsappService, normalizePhoneNumber } from '@/lib/services/whatsapp';
import { ADMIN_WHATSAPP_LOCAL } from '@/lib/whatsapp';
import {
  TIKRAR_WA_DOA_BARAKAH,
  TIKRAR_WA_SALUTATION,
} from '@/lib/tikrar-schedule-generator';

export const dynamic = 'force-dynamic';

export type ProgramReminderKey =
  | 'global'
  | 'mufradat'
  | 'tikrar'
  | 'mutabaah'
  | 'muhasabah'
  | 'sehat'
  | 'tilawah'
  | 'ngaji';

const DEFAULT_WA_REMINDERS: Record<ProgramReminderKey, boolean> = {
  global: true,
  mufradat: true,
  tikrar: true,
  mutabaah: true,
  muhasabah: true,
  sehat: true,
  tilawah: true,
  ngaji: true,
};

export async function GET(req: NextRequest) {
  try {
    const ctx = await getAuthContext(req);
    if (!ctx.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const res = await pool.query(
      `SELECT id, full_name, username, salutation, whatsapp, phone, wa_opt_out, metadata FROM public.users WHERE id = $1 LIMIT 1`,
      [ctx.userId]
    );
    const user = res.rows[0];
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const metadata = user.metadata || {};
    const savedReminders = metadata.wa_reminders || {};
    const waReminders: Record<ProgramReminderKey, boolean> = {
      ...DEFAULT_WA_REMINDERS,
      ...savedReminders,
      global: user.wa_opt_out ? false : savedReminders.global !== false,
    };

    return NextResponse.json({
      wa_reminders: waReminders,
      mutabaah_target: metadata.mutabaah_target || null,
      muhasabah_target: metadata.muhasabah_target || null,
      sehat_target: metadata.sehat_target || null,
      tilawah_target: metadata.tilawah_target || null,
      ngaji_target: metadata.ngaji_target || null,
      has_whatsapp: Boolean(user.whatsapp || user.phone),
      whatsapp_number: user.whatsapp || user.phone || null,
      has_saved_admin_wa: Boolean(metadata.has_saved_admin_wa),
    });
  } catch (error: any) {
    console.error('[REMINDERS_GET_ERROR]:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getAuthContext(req);
    if (!ctx.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { action } = body;

    const userRes = await pool.query(
      `SELECT id, full_name, username, salutation, whatsapp, phone, wa_opt_out, wa_blocked_at, metadata FROM public.users WHERE id = $1 LIMIT 1`,
      [ctx.userId]
    );
    const user = userRes.rows[0];
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const currentMeta = typeof user.metadata === 'object' && user.metadata !== null ? user.metadata : {};
    const currentReminders: Record<string, boolean> = {
      ...DEFAULT_WA_REMINDERS,
      ...(currentMeta.wa_reminders || {}),
      global: user.wa_opt_out ? false : currentMeta.wa_reminders?.global !== false,
    };

    // 1. Toggle reminder for a specific program or global
    if (action === 'toggle_reminder') {
      const program = body.program as ProgramReminderKey;
      const enabled = Boolean(body.enabled);

      if (!program || !(program in DEFAULT_WA_REMINDERS)) {
        return NextResponse.json({ error: 'Program tidak valid' }, { status: 400 });
      }

      const nextReminders = {
        ...currentReminders,
        [program]: enabled,
      };

      let nextWaOptOut = Boolean(user.wa_opt_out);
      if (program === 'global') {
        nextWaOptOut = !enabled;
      } else if (enabled && !nextReminders.global) {
        nextReminders.global = true;
        nextWaOptOut = false;
      }

      const nextMeta = {
        ...currentMeta,
        wa_reminders: nextReminders,
        ...(body.saved_admin_wa === true
          ? {
              has_saved_admin_wa: true,
              saved_admin_wa_number: ADMIN_WHATSAPP_LOCAL,
              saved_admin_wa_at: new Date().toISOString(),
            }
          : {}),
      };

      await pool.query(
        `UPDATE public.users SET metadata = $1::jsonb, wa_opt_out = $2, updated_at = NOW() WHERE id = $3`,
        [JSON.stringify(nextMeta), nextWaOptOut, ctx.userId]
      );

      return NextResponse.json({
        success: true,
        program,
        enabled,
        wa_reminders: nextReminders,
      });
    }

    // 2. Save Mutaba'ah Target + optional WA notification
    if (action === 'save_mutabaah_target') {
      const target = body.target || {};
      const waReminderEnabled =
        typeof body.wa_reminder_enabled === 'boolean'
          ? body.wa_reminder_enabled
          : currentReminders.mutabaah !== false;

      if (waReminderEnabled && !currentMeta.has_saved_admin_wa && body.saved_admin_wa !== true) {
        return NextResponse.json(
          {
            error: `Wajib menyimpan nomor WhatsApp Admin Hi AQLI (${ADMIN_WHATSAPP_LOCAL}) di kontak HP dan mencentang konfirmasi terlebih dahulu.`,
          },
          { status: 400 }
        );
      }

      const sanitizedTarget = {
        preset_id: String(target.preset_id || 'istiqomah'),
        preset_label: String(target.preset_label || 'Menengah Sunnah'),
        daily_target_count: Math.max(1, Math.min(28, Number(target.daily_target_count) || 18)),
        active_days_per_week: Math.max(1, Math.min(7, Number(target.active_days_per_week) || 7)),
        focus_categories: Array.isArray(target.focus_categories)
          ? target.focus_categories.map(String)
          : ['Wajib & Rawatib', 'Dzikir Pagi & Petang', 'Qiyamul Lail & Subuh'],
        morning_reminder_time: String(target.morning_reminder_time || '05:30'),
        evening_reminder_time: String(target.evening_reminder_time || '20:30'),
        commitment_note: String(target.commitment_note || '').trim(),
        updated_at: new Date().toISOString(),
      };

      const nextReminders = {
        ...currentReminders,
        mutabaah: waReminderEnabled,
        ...(waReminderEnabled ? { global: true } : {}),
      };
      const nextWaOptOut = waReminderEnabled ? false : Boolean(user.wa_opt_out);

      const nextMeta = {
        ...currentMeta,
        mutabaah_target: sanitizedTarget,
        wa_reminders: nextReminders,
        ...(body.saved_admin_wa === true
          ? {
              has_saved_admin_wa: true,
              saved_admin_wa_number: ADMIN_WHATSAPP_LOCAL,
              saved_admin_wa_at: new Date().toISOString(),
            }
          : {}),
      };

      await pool.query(
        `UPDATE public.users SET metadata = $1::jsonb, wa_opt_out = $2, updated_at = NOW() WHERE id = $3`,
        [JSON.stringify(nextMeta), nextWaOptOut, ctx.userId]
      );

      let waSent = false;
      const rawPhone = user.whatsapp || user.phone || '';
      const phone = normalizePhoneNumber(rawPhone);
      if (phone && waReminderEnabled && !nextWaOptOut && !user.wa_blocked_at) {
        const salutation = user.salutation?.trim() || TIKRAR_WA_SALUTATION;
        const displayName = user.full_name || user.username || 'Sahabat Quran';
        const callName = `${salutation} ${String(displayName).trim().split(/\s+/)[0]}`;

        const focusText =
          sanitizedTarget.focus_categories.length > 0
            ? sanitizedTarget.focus_categories.join(', ')
            : 'Seluruh Kategori Yaumiyah';

        const pct = Math.round((sanitizedTarget.daily_target_count / 28) * 100);
        const waText =
          `Assalamu'alaikum warahmatullah wabarakatuh, ${salutation} ${displayName} 🌸\n\n` +
          `Alhamdulillah, ${TIKRAR_WA_DOA_BARAKAH}! Target & Pengingat *Hi Mutaba'ah (Amalan Yaumiyah)* ${callName} telah berhasil disimpan:\n\n` +
          `📌 *Paket Komitmen:* ${sanitizedTarget.preset_label}\n` +
          `🎯 *Target Harian:* Minimal ${sanitizedTarget.daily_target_count} dari 28 Amalan / Hari (~${pct}%)\n` +
          `🗓️ *Komitmen Pekanan:* ${sanitizedTarget.active_days_per_week} Hari Aktif / Pekan\n` +
          `✨ *Fokus Kategori:* ${focusText}\n` +
          `⏰ *Jadwal Pengingat WA:* Pagi ${sanitizedTarget.morning_reminder_time} WIB & Malam ${sanitizedTarget.evening_reminder_time} WIB\n` +
          (sanitizedTarget.commitment_note
            ? `💬 *Niat & Catatan:* _"${sanitizedTarget.commitment_note}"_\n`
            : '') +
          `\n_"Amalan yang paling dicintai oleh Allah adalah amalan yang kontinu (istiqomah) walaupun sedikit."_ (HR. Bukhari & Muslim)\n\n` +
          `Mari mulai isi ceklis amalan hari ini:\n` +
          `🔗 https://hiaqli.pro/mutabaah\n\n` +
          `_Pengingat WhatsApp Hi Mutaba'ah saat ini AKTIF. Pastikan nomor Admin Hi AQLI (${ADMIN_WHATSAPP_LOCAL}) tersimpan di kontak HP ${callName}._`;

        try {
          const sendRes = await whatsappService.sendTextMessage(phone, waText);
          waSent = sendRes.success;
          await pool
            .query(
              `INSERT INTO public.whatsapp_logs (id, user_id, recipient, message, status, type, metadata, created_at)
               VALUES ($1, $2, $3, $4, $5, 'mutabaah_target_saved', $6, now())`,
              [
                crypto.randomUUID(),
                ctx.userId,
                phone,
                waText,
                sendRes.success ? 'sent' : 'failed',
                JSON.stringify({
                  target: sanitizedTarget,
                  provider: sendRes.provider,
                  messageId: sendRes.messageId,
                  error: sendRes.error,
                }),
              ]
            )
            .catch(() => {});
        } catch (waErr) {
          console.warn('[MUTABAAH_TARGET_WA_WARN]:', waErr);
        }
      }

      return NextResponse.json({
        success: true,
        mutabaah_target: sanitizedTarget,
        wa_reminders: nextReminders,
        wa_sent: waSent,
      });
    }

    // 3. Save Muhasabah Target + optional WA notification
    if (action === 'save_muhasabah_target') {
      const target = body.target || {};
      const waReminderEnabled =
        typeof body.wa_reminder_enabled === 'boolean'
          ? body.wa_reminder_enabled
          : currentReminders.muhasabah !== false;

      if (waReminderEnabled && !currentMeta.has_saved_admin_wa && body.saved_admin_wa !== true) {
        return NextResponse.json(
          {
            error: `Wajib menyimpan nomor WhatsApp Admin Hi AQLI (${ADMIN_WHATSAPP_LOCAL}) di kontak HP dan mencentang konfirmasi terlebih dahulu.`,
          },
          { status: 400 }
        );
      }

      const sanitizedTarget = {
        preset_id: String(target.preset_id || 'penjagaan_hati'),
        preset_label: String(target.preset_label || 'Penjagaan Lisan & Hati'),
        daily_target_points: Math.max(4, Math.min(14, Number(target.daily_target_points) || 11)),
        active_days_per_week: Math.max(1, Math.min(7, Number(target.active_days_per_week) || 7)),
        focus_pillars: Array.isArray(target.focus_pillars)
          ? target.focus_pillars.map(String)
          : ['4 Syarat Wanita Surga', 'Menjauhi Dosa Besar & Lisan', 'Kebaikan & Akhlak'],
        personal_guard_focus: String(
          target.personal_guard_focus || 'Menjaga lisan dari ghibah & mengeluh'
        ),
        evening_reminder_time: String(target.evening_reminder_time || '21:00'),
        muhasabah_pledge: String(target.muhasabah_pledge || '').trim(),
        updated_at: new Date().toISOString(),
      };

      const nextReminders = {
        ...currentReminders,
        muhasabah: waReminderEnabled,
        ...(waReminderEnabled ? { global: true } : {}),
      };
      const nextWaOptOut = waReminderEnabled ? false : Boolean(user.wa_opt_out);

      const nextMeta = {
        ...currentMeta,
        muhasabah_target: sanitizedTarget,
        wa_reminders: nextReminders,
        ...(body.saved_admin_wa === true
          ? {
              has_saved_admin_wa: true,
              saved_admin_wa_number: ADMIN_WHATSAPP_LOCAL,
              saved_admin_wa_at: new Date().toISOString(),
            }
          : {}),
      };

      await pool.query(
        `UPDATE public.users SET metadata = $1::jsonb, wa_opt_out = $2, updated_at = NOW() WHERE id = $3`,
        [JSON.stringify(nextMeta), nextWaOptOut, ctx.userId]
      );

      let waSent = false;
      const rawPhone = user.whatsapp || user.phone || '';
      const phone = normalizePhoneNumber(rawPhone);
      if (phone && waReminderEnabled && !nextWaOptOut && !user.wa_blocked_at) {
        const salutation = user.salutation?.trim() || TIKRAR_WA_SALUTATION;
        const displayName = user.full_name || user.username || 'Sahabat Quran';
        const callName = `${salutation} ${String(displayName).trim().split(/\s+/)[0]}`;

        const pct = Math.round((sanitizedTarget.daily_target_points / 14) * 100);
        const waText =
          `Assalamu'alaikum warahmatullah wabarakatuh, ${salutation} ${displayName} 🌸\n\n` +
          `Alhamdulillah, ${TIKRAR_WA_DOA_BARAKAH}! Target & Pengingat *Hi Muhasabah (Evaluasi Diri & Hati)* ${callName} telah berhasil disimpan:\n\n` +
          `🪞 *Paket Penjagaan:* ${sanitizedTarget.preset_label}\n` +
          `🎯 *Target Evaluasi Harian:* Minimal ${sanitizedTarget.daily_target_points} dari 14 Poin Terjaga (~${pct}%)\n` +
          `🛡️ *Fokus Penjagaan Utama:* ${sanitizedTarget.personal_guard_focus}\n` +
          `📌 *Pilar Prioritas:* ${sanitizedTarget.focus_pillars.join(', ')}\n` +
          `⏰ *Jadwal Evaluasi Malam:* ${sanitizedTarget.active_days_per_week} Malam / Pekan (Pukul ${sanitizedTarget.evening_reminder_time} WIB)\n` +
          (sanitizedTarget.muhasabah_pledge
            ? `🤲 *Tekad & Doa Diri:* _"${sanitizedTarget.muhasabah_pledge}"_\n`
            : '') +
          `\n_"Hisablah (evaluasilah) diri kalian sebelum kalian dihisab, dan timbanglah amal kalian sebelum ditimbang."_ (Umar bin Khattab radhiyallahu 'anhu)\n\n` +
          `Mari lakukan evaluasi diri malam ini:\n` +
          `🔗 https://hiaqli.pro/muhasabah\n\n` +
          `_Pengingat WhatsApp Hi Muhasabah saat ini AKTIF. Pastikan nomor Admin Hi AQLI (${ADMIN_WHATSAPP_LOCAL}) tersimpan di kontak HP ${callName}._`;

        try {
          const sendRes = await whatsappService.sendTextMessage(phone, waText);
          waSent = sendRes.success;
          await pool
            .query(
              `INSERT INTO public.whatsapp_logs (id, user_id, recipient, message, status, type, metadata, created_at)
               VALUES ($1, $2, $3, $4, $5, 'muhasabah_target_saved', $6, now())`,
              [
                crypto.randomUUID(),
                ctx.userId,
                phone,
                waText,
                sendRes.success ? 'sent' : 'failed',
                JSON.stringify({
                  target: sanitizedTarget,
                  provider: sendRes.provider,
                  messageId: sendRes.messageId,
                  error: sendRes.error,
                }),
              ]
            )
            .catch(() => {});
        } catch (waErr) {
          console.warn('[MUHASABAH_TARGET_WA_WARN]:', waErr);
        }
      }

      return NextResponse.json({
        success: true,
        muhasabah_target: sanitizedTarget,
        wa_reminders: nextReminders,
        wa_sent: waSent,
      });
    }

    // 4. Send immediate test / manual reminder for Mutaba'ah or Muhasabah
    if (action === 'send_test_reminder') {
      const program = body.program as 'mutabaah' | 'muhasabah';
      const rawPhone = user.whatsapp || user.phone || '';
      const phone = normalizePhoneNumber(rawPhone);

      if (!phone) {
        return NextResponse.json(
          { error: 'Nomor WhatsApp belum terdaftar di profil Anda. Silakan lengkapi di halaman Profil.' },
          { status: 400 }
        );
      }

      const salutation = user.salutation?.trim() || TIKRAR_WA_SALUTATION;
      const displayName = user.full_name || user.username || 'Sahabat Quran';
      const callName = `${salutation} ${String(displayName).trim().split(/\s+/)[0]}`;

      const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
      const logRes = await pool
        .query(
          `SELECT activity_id FROM public.mutabaah_logs WHERE user_id = $1 AND date = $2 AND completed = true`,
          [ctx.userId, todayStr]
        )
        .catch(() => ({ rows: [] as any[] }));

      const completedIds = new Set(logRes.rows.map((r: any) => String(r.activity_id || '')));

      let waText = '';
      if (program === 'mutabaah') {
        const target = currentMeta.mutabaah_target || {
          daily_target_count: 18,
          preset_label: 'Menengah Sunnah',
        };
        const completedCount = Array.from(completedIds).filter((id) => !id.startsWith('m_')).length;
        const remaining = Math.max(0, Number(target.daily_target_count || 18) - completedCount);

        waText =
          `Assalamu'alaikum warahmatullah wabarakatuh, ${salutation} ${displayName} 🌸\n\n` +
          `🌿 *Pengingat Amalan Yaumiyah — Hi Mutaba'ah*\n` +
          `Hari ini ${callName} telah mencatat *${completedCount} amalan* dari target harian *${target.daily_target_count} amalan* (${target.preset_label}).\n\n` +
          (remaining > 0
            ? `Masih ada *${remaining} amalan lagi* untuk mencapai target istiqomah hari ini. Yuk sempurnakan dan ceklis amalan sebelum beristirahat!`
            : `MasyaAllah Tabarakallah! Target harian Mutaba'ah ${callName} hari ini sudah tercapai! 🎉`) +
          `\n\n🔗 *Buka Ceklis Hi Mutaba'ah:*\nhttps://hiaqli.pro/mutabaah`;
      } else {
        const target = currentMeta.muhasabah_target || {
          daily_target_points: 11,
          preset_label: 'Penjagaan Lisan & Hati',
          personal_guard_focus: 'Menjaga lisan & hati',
        };
        const completedCount = Array.from(completedIds).filter((id) => id.startsWith('m_')).length;

        waText =
          `Assalamu'alaikum warahmatullah wabarakatuh, ${salutation} ${displayName} 🌸\n\n` +
          `🪞 *Pengingat Evaluasi Diri — Hi Muhasabah*\n` +
          `Sebelum beristirahat malam ini, mari luangkan 2 menit untuk bermuhasabah atas penjagaan hati, lisan, dan amal hari ini.\n\n` +
          `• Target Evaluasi: *${target.daily_target_points}/14 Poin (${target.preset_label})*\n` +
          `• Fokus Penjagaan: *${target.personal_guard_focus}*\n` +
          `• Tercatat Hari Ini: *${completedCount}/14 Poin*\n\n` +
          `🔗 *Isi Evaluasi Hi Muhasabah Malam Ini:*\nhttps://hiaqli.pro/muhasabah`;
      }

      const sendRes = await whatsappService.sendTextMessage(phone, waText);
      await pool
        .query(
          `INSERT INTO public.whatsapp_logs (id, user_id, recipient, message, status, type, metadata, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, now())`,
          [
            crypto.randomUUID(),
            ctx.userId,
            phone,
            waText,
            sendRes.success ? 'sent' : 'failed',
            `${program}_reminder_manual`,
            JSON.stringify({
              provider: sendRes.provider,
              messageId: sendRes.messageId,
              error: sendRes.error,
            }),
          ]
        )
        .catch(() => {});

      if (!sendRes.success) {
        return NextResponse.json(
          { error: sendRes.error || 'Gagal mengirim pesan WhatsApp. Pastikan nomor WhatsApp aktif.' },
          { status: 502 }
        );
      }

      return NextResponse.json({
        success: true,
        wa_sent: true,
      });
    }

    return NextResponse.json({ error: 'Action tidak dikenali' }, { status: 400 });
  } catch (error: any) {
    console.error('[REMINDERS_POST_ERROR]:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
