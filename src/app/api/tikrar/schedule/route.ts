import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getAuthContext } from '@/lib/auth-server';
import {
  estimatePaceDuration,
  formatDateID,
  formatMonthsID,
  getJuzPageRange,
  getTikrarPaceOption,
  resolveTikrarPaceCode,
  TIKRAR_WA_DOA_BARAKAH,
  TIKRAR_WA_SALUTATION,
  toDateKeyWIB,
} from '@/lib/tikrar-schedule-generator';
import { formatQuotaRange, generateTikrarStepSchedule, normalizeTargetRange } from '@/lib/tikrar-steps';
import { buildTikrarSummary, ensureTikrarPaceColumn, replacePendingBlockSchedules } from '@/lib/tikrar-server';
import { whatsappService, normalizePhoneNumber } from '@/lib/services/whatsapp';
import { ADMIN_WHATSAPP_LOCAL } from '@/lib/whatsapp';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let durationConstraintMigrated = false;

export async function GET(req: NextRequest) {
  try {
    const ctx = await getAuthContext(req);
    if (!ctx.userId) {
      return NextResponse.json({ error: { message: 'Silakan login terlebih dahulu.' } }, { status: 401 });
    }
    const summary = await buildTikrarSummary(ctx.userId);
    return NextResponse.json({ data: summary, error: null });
  } catch (err: any) {
    console.error('[TIKRAR_SCHEDULE_GET_ERROR]:', err);
    return NextResponse.json(
      { error: { message: err?.message || 'Gagal memuat jadwal Tikrar.' } },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const client = await pool.connect();
  try {
    const ctx = await getAuthContext(req);
    if (!ctx.userId) {
      return NextResponse.json(
        { error: { message: 'Silakan login terlebih dahulu untuk menyimpan jadwal.' } },
        { status: 401 }
      );
    }

    const body = await req.json();

    // Dukungan mengaktifkan kembali jadwal sebelumnya yang sudah ada di database tanpa menghapus data
    if (typeof body.reactivate_target_id === 'string' && UUID_RE.test(body.reactivate_target_id)) {
      await ensureTikrarPaceColumn(client);
      await client.query('BEGIN');
      const { rows: targetCheck } = await client.query(
        `SELECT id, juz, start_page, end_page, to_char(start_date, 'YYYY-MM-DD') AS start_date,
                duration_months, pace_code, active_days_per_week, halaqah_id
         FROM public.tikrar_targets
         WHERE id = $1 AND user_id = $2
         LIMIT 1`,
        [body.reactivate_target_id, ctx.userId]
      );
      const targetRow = targetCheck[0];
      if (!targetRow) {
        await client.query('ROLLBACK');
        return NextResponse.json(
          { error: { message: 'Jadwal sebelumnya tidak ditemukan.' } },
          { status: 404 }
        );
      }

      await client.query(
        `UPDATE public.tikrar_targets SET is_active = false, ended_at = COALESCE(ended_at, now()) WHERE user_id = $1 AND is_active`,
        [ctx.userId]
      );
      await client.query(
        `UPDATE public.tikrar_targets SET is_active = true, ended_at = NULL WHERE id = $1 AND user_id = $2`,
        [targetRow.id, ctx.userId]
      );

      const resolvedPace = resolveTikrarPaceCode(targetRow.pace_code, Number(targetRow.duration_months) || 2);
      const paceOpt = getTikrarPaceOption(resolvedPace);
      const sched = generateTikrarStepSchedule({
        juz: Number(targetRow.juz),
        startPage: Number(targetRow.start_page),
        endPage: Number(targetRow.end_page),
        startDate: targetRow.start_date,
        paceCode: resolvedPace,
        durationMonths: Number(targetRow.duration_months),
        activeDaysPerWeek: Number(targetRow.active_days_per_week) || 5,
      });

      await client.query(
        `UPDATE public.users
         SET "paidJuz" = $1,
             tikrar_level = $2,
             tikrar_target_duration_months = $3,
             tikrar_active_days_per_week = $4,
             tikrar_start_date = $5::date,
             tikrar_current_page = $6,
             updated_at = now()
         WHERE id = $7`,
        [
          Number(targetRow.juz),
          paceOpt.tikrarLevel,
          Number(targetRow.duration_months),
          Number(targetRow.active_days_per_week) || 5,
          targetRow.start_date,
          Number(targetRow.start_page),
          ctx.userId,
        ]
      );

      await replacePendingBlockSchedules(
        client,
        ctx.userId,
        targetRow.halaqah_id || null,
        Number(targetRow.juz),
        sched
      );

      await client.query('COMMIT');
      const fresh = await buildTikrarSummary(ctx.userId);
      return NextResponse.json({
        data: { targetId: targetRow.id, summary: fresh, whatsappSent: false, reactivated: true },
        error: null,
      });
    }

    const { juz, startPage, endPage } = normalizeTargetRange(
      Number(body.juz),
      Number(body.start_page ?? body.start_from_page),
      Number(body.end_page)
    );
    const paceCode = resolveTikrarPaceCode(body.pace_code, Number(body.duration_months) || 2);
    const paceMeta = getTikrarPaceOption(paceCode);
    const durationMonths = paceMeta.durationMonths;
    const activeDaysPerWeek = Math.max(1, Math.min(7, Math.floor(Number(body.active_days_per_week) || 5)));
    const startDate = toDateKeyWIB(body.start_date || new Date());
    const rawHalaqahId = typeof body.halaqah_id === 'string' ? body.halaqah_id.trim() : '';
    const halaqahId = UUID_RE.test(rawHalaqahId) ? rawHalaqahId : null;

    if (!durationConstraintMigrated) {
      await client
        .query(`
          ALTER TABLE public.tikrar_targets DROP CONSTRAINT IF EXISTS tikrar_targets_duration_months_check;
          ALTER TABLE public.tikrar_targets ADD CONSTRAINT tikrar_targets_duration_months_check CHECK (duration_months BETWEEN 1 AND 36);
        `)
        .catch(() => {});
      durationConstraintMigrated = true;
    }
    await ensureTikrarPaceColumn(client);

    const schedule = generateTikrarStepSchedule({ juz, startPage, endPage, startDate, paceCode, activeDaysPerWeek });

    await client.query('BEGIN');

    const { rows: currentUserRows } = await client.query(
      `SELECT id, full_name, username, salutation, whatsapp, phone, followed_halaqahs, wa_blocked_at, wa_opt_out, metadata
       FROM public.users WHERE id = $1 LIMIT 1`,
      [ctx.userId]
    );
    const userInfo = currentUserRows[0] || {};
    const existingMeta = typeof userInfo.metadata === 'object' && userInfo.metadata !== null ? userInfo.metadata : {};
    const existingWaReminders = existingMeta.wa_reminders || {};
    const waReminderEnabled =
      typeof body.wa_reminder_enabled === 'boolean'
        ? body.wa_reminder_enabled
        : existingWaReminders.tikrar !== false;

    if (waReminderEnabled && !existingMeta.has_saved_admin_wa && body.saved_admin_wa !== true) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        {
          error: {
            message: `Wajib menyimpan nomor WhatsApp Admin Hi AQLI (${ADMIN_WHATSAPP_LOCAL}) di kontak HP dan mencentang konfirmasi terlebih dahulu.`,
          },
        },
        { status: 400 }
      );
    }

    await client.query(
      `UPDATE public.tikrar_targets SET is_active = false, ended_at = now() WHERE user_id = $1 AND is_active`,
      [ctx.userId]
    );
    const { rows: targetRows } = await client.query(
      `INSERT INTO public.tikrar_targets (
         user_id, halaqah_id, juz, start_page, end_page, start_date, duration_months, pace_code, active_days_per_week, daily_step_quota
       ) VALUES ($1, $2, $3, $4, $5, $6::date, $7, $8, $9, $10)
       RETURNING id`,
      [ctx.userId, halaqahId, juz, startPage, endPage, startDate, durationMonths, paceCode, activeDaysPerWeek, schedule.dailyQuota]
    );

    const nextWaReminders = {
      ...existingWaReminders,
      tikrar: waReminderEnabled,
      ...(waReminderEnabled ? { global: true } : {}),
    };

    const existingFollowed: string[] = Array.isArray(userInfo?.followed_halaqahs)
      ? userInfo.followed_halaqahs
      : [];
    const nextFollowed =
      halaqahId && !existingFollowed.includes(halaqahId) ? [...existingFollowed, halaqahId] : existingFollowed;

    await client.query(
      `UPDATE public.users
       SET "paidJuz" = $1,
           tikrar_level = $2,
           tikrar_target_duration_months = $3,
           tikrar_active_days_per_week = $4,
           tikrar_start_date = $5::date,
           tikrar_halaqah_id = COALESCE($6::uuid, tikrar_halaqah_id),
           tikrar_current_page = $7,
           tikrar_current_block = 1,
           followed_halaqahs = $8::jsonb,
           is_tikrar_paid = true,
           wa_opt_out = CASE WHEN $10::boolean = true THEN false ELSE COALESCE(wa_opt_out, false) END,
           metadata = COALESCE(metadata, '{}'::jsonb) || $11::jsonb,
           updated_at = now()
       WHERE id = $9`,
      [
        juz,
        paceMeta.tikrarLevel,
        durationMonths,
        activeDaysPerWeek,
        startDate,
        halaqahId,
        startPage,
        JSON.stringify(nextFollowed),
        ctx.userId,
        waReminderEnabled,
        JSON.stringify({
          wa_reminders: nextWaReminders,
          ...(body.saved_admin_wa === true
            ? {
                has_saved_admin_wa: true,
                saved_admin_wa_number: ADMIN_WHATSAPP_LOCAL,
                saved_admin_wa_at: new Date().toISOString(),
              }
            : {}),
        }),
      ]
    );

    const juzRange = getJuzPageRange(juz);
    const markPriorPagesDone = Boolean(body.mark_prior_pages_done);
    if (markPriorPagesDone && startPage > juzRange.startPage) {
      for (let p = juzRange.startPage; p < startPage; p++) {
        await client.query(
          `INSERT INTO public.tikrar_prior_hafalan (user_id, page_number, status, updated_at)
           VALUES ($1, $2, 'untested', now())
           ON CONFLICT (user_id, page_number) DO NOTHING`,
          [ctx.userId, p]
        ).catch(() => {});
      }
    }

    await replacePendingBlockSchedules(client, ctx.userId, halaqahId, juz, schedule);

    await client.query('COMMIT');

    const fresh = await buildTikrarSummary(ctx.userId);

    // Kirim notifikasi WhatsApp otomatis saat peserta menyimpan Target & Jadwal Hi Tikrar (bila pengingat aktif)
    let whatsappSent = false;
    try {
      const rawPhone = userInfo.whatsapp || userInfo.phone || '';
      const phone = normalizePhoneNumber(rawPhone);
      if (phone && !userInfo.wa_blocked_at && waReminderEnabled) {
        const salutation = userInfo.salutation?.trim() || TIKRAR_WA_SALUTATION;
        const displayName = userInfo.full_name || userInfo.username || 'Thalibah';
        const callName = `${salutation} ${String(displayName).trim().split(/\s+/)[0]}`;
        const totalPages = Math.max(1, endPage - startPage + 1);
        const endDateKey = fresh?.target?.endDate || schedule.endDate || startDate;
        const firstDateKey = schedule.days[0]?.date || startDate;
        const est = estimatePaceDuration(paceCode, totalPages, activeDaysPerWeek);

        const waMessage =
          `Assalamu'alaikum warahmatullah wabarakatuh, ${salutation} ${displayName} 🌸\n\n` +
          `Alhamdulillah, ${TIKRAR_WA_DOA_BARAKAH}! Target & Jadwal *Hi Tikrar* ${callName} telah berhasil disimpan dan diaktifkan:\n\n` +
          `📖 *Target Juz:* Juz ${juz} (Hal. ${startPage}–${endPage} • ${totalPages} Halaman)\n` +
          `🎯 *Akad:* ${paceMeta.label} (${paceMeta.portionLabel})\n` +
          `🔢 *Porsi Harian:* ${formatQuotaRange(schedule)} Langkah / Hari Aktif\n` +
          `🗓️ *Hari Aktif:* ${activeDaysPerWeek} Hari / Pekan\n` +
          `⏳ *Periode:* ${formatDateID(firstDateKey)} s.d. ${formatDateID(endDateKey)} (≈ ${formatMonthsID(est.months)} bulan)\n\n` +
          `Mari awali langkah pertama menghafal di *Halaman ${startPage}* pada ${formatDateID(firstDateKey)}:\n` +
          `🔗 https://hiaqli.pro/tikrar\n\n` +
          `Semoga Allah senantiasa memudahkan, mengokohkan hafalan, dan memberkahi setiap ayat yang ${callName} lantunkan. Aamiin ya Rabbal 'alamin 🤲✨\n\n` +
          `_Pastikan nomor Admin Hi AQLI (${ADMIN_WHATSAPP_LOCAL}) tersimpan di kontak HP ${callName} agar pengingat langkah harian berikutnya terkirim lancar._`;

        const sendRes = await whatsappService.sendTextMessage(phone, waMessage);
        whatsappSent = sendRes.success;

        await pool
          .query(
            `INSERT INTO public.whatsapp_logs (id, user_id, recipient, message, status, type, metadata, created_at)
             VALUES ($1, $2, $3, $4, $5, 'tikrar_schedule_saved', $6, now())`,
            [
              crypto.randomUUID(),
              ctx.userId,
              phone,
              waMessage,
              sendRes.success ? 'sent' : 'failed',
              JSON.stringify({
                targetId: targetRows[0]?.id,
                juz,
                startPage,
                endPage,
                durationMonths,
                paceCode,
                activeDaysPerWeek,
                dailyQuota: schedule.dailyQuota,
                provider: sendRes.provider,
                messageId: sendRes.messageId,
                error: sendRes.error,
              }),
            ]
          )
          .catch(() => {});
      }
    } catch (waErr) {
      console.warn('[TIKRAR_SCHEDULE_WA_NOTIFY_WARN]:', waErr);
    }

    return NextResponse.json({
      data: { targetId: targetRows[0]?.id, summary: fresh, whatsappSent },
      error: null,
    });
  } catch (err: any) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[TIKRAR_SCHEDULE_POST_ERROR]:', err);
    return NextResponse.json(
      { error: { message: err?.message || 'Gagal membuat jadwal Tikrar.' } },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
