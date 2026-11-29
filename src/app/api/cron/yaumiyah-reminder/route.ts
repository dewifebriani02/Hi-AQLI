import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { whatsappService, normalizePhoneNumber } from '@/lib/services/whatsapp';
import { TIKRAR_WA_SALUTATION } from '@/lib/tikrar-schedule-generator';

export const dynamic = 'force-dynamic';

const NO_REPLY_FOOTER =
  '\n\n━━━━━━━━━━━━━━━━━━━━\n📌 _Pesan ini dikirim secara otomatis oleh sistem HI AQLI. Mohon untuk tidak membalas pesan ini._';

/**
 * Cron endpoint: Sends daily WhatsApp reminders for Hi Mutaba'ah and Hi Muhasabah
 * to users who have configured a target and have NOT disabled WhatsApp reminders.
 */
export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      const { searchParams } = new URL(req.url);
      if (searchParams.get('secret') !== cronSecret) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    const { searchParams } = new URL(req.url);
    const mode = (searchParams.get('mode') || 'both') as 'mutabaah' | 'muhasabah' | 'both';
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());

    const usersSql = `
      SELECT
        u.id,
        u.full_name,
        u.username,
        u.salutation,
        COALESCE(NULLIF(u.whatsapp, ''), NULLIF(u.phone, '')) AS phone_number,
        u.metadata,
        (
          SELECT COUNT(*)::int
          FROM public.mutabaah_logs ml
          WHERE ml.user_id = u.id
            AND ml.date = $1
            AND ml.completed = true
            AND ml.activity_id NOT LIKE 'm_%'
        ) AS mutabaah_completed_count,
        (
          SELECT COUNT(*)::int
          FROM public.mutabaah_logs ml
          WHERE ml.user_id = u.id
            AND ml.date = $1
            AND ml.completed = true
            AND ml.activity_id LIKE 'm_%'
        ) AS muhasabah_completed_count
      FROM public.users u
      WHERE COALESCE(u.wa_opt_out, false) = false
        AND u.wa_blocked_at IS NULL
        AND COALESCE(NULLIF(u.whatsapp, ''), NULLIF(u.phone, '')) IS NOT NULL
        AND COALESCE((u.metadata->'wa_reminders'->>'global')::boolean, true) = true
        AND (
          u.metadata ? 'mutabaah_target'
          OR u.metadata ? 'muhasabah_target'
        )
    `;

    const { rows: users } = await pool.query(usersSql, [todayStr]);

    const results: Array<{
      user_id: string;
      program: string;
      phone: string;
      status: 'sent' | 'skipped' | 'failed';
      reason?: string;
    }> = [];

    for (const user of users) {
      const meta = user.metadata || {};
      const waReminders = meta.wa_reminders || {};
      const salutation = user.salutation?.trim() || TIKRAR_WA_SALUTATION;
      const displayName = user.full_name || user.username || 'Sahabat Quran';
      const callName = `${salutation} ${String(displayName).trim().split(/\s+/)[0]}`;
      const phone = normalizePhoneNumber(user.phone_number || '');
      if (!phone) continue;

      // 1. Mutaba'ah Reminder
      if (
        (mode === 'both' || mode === 'mutabaah') &&
        meta.mutabaah_target &&
        waReminders.mutabaah !== false
      ) {
        const targetCount = Number(meta.mutabaah_target.daily_target_count) || 18;
        const completedCount = Number(user.mutabaah_completed_count) || 0;

        if (completedCount < targetCount) {
          const remaining = targetCount - completedCount;
          const message =
            `Assalamu'alaikum warahmatullah wabarakatuh, ${salutation} ${displayName} 🌸\n\n` +
            `🌿 *Pengingat Harian Hi Mutaba'ah*\n` +
            `Hari ini tercatat *${completedCount} dari target ${targetCount} amalan yaumiyah* (${meta.mutabaah_target.preset_label || 'Target Harian'}).\n` +
            `Yuk sempurnakan *${remaining} amalan lagi* hari ini dan catat di ceklis Mutaba'ah!\n\n` +
            `🔗 https://hiaqli.pro/mutabaah\n\n` +
            `_Untuk menonaktifkan pengingat ini, buka tab Target & Pengingat di halaman Hi Mutaba'ah._` +
            NO_REPLY_FOOTER;

          const sendRes = await whatsappService.sendTextMessage(phone, message);
          await pool
            .query(
              `INSERT INTO public.whatsapp_logs (id, user_id, recipient, message, status, type, metadata, created_at)
               VALUES ($1, $2, $3, $4, $5, 'mutabaah_daily_reminder', $6, now())`,
              [
                crypto.randomUUID(),
                user.id,
                phone,
                message,
                sendRes.success ? 'sent' : 'failed',
                JSON.stringify({
                  completedCount,
                  targetCount,
                  provider: sendRes.provider,
                  messageId: sendRes.messageId,
                  error: sendRes.error,
                }),
              ]
            )
            .catch(() => {});

          results.push({
            user_id: user.id,
            program: 'mutabaah',
            phone,
            status: sendRes.success ? 'sent' : 'failed',
          });
        } else {
          results.push({
            user_id: user.id,
            program: 'mutabaah',
            phone,
            status: 'skipped',
            reason: 'Target harian sudah tercapai',
          });
        }
      }

      // 2. Muhasabah Reminder
      if (
        (mode === 'both' || mode === 'muhasabah') &&
        meta.muhasabah_target &&
        waReminders.muhasabah !== false
      ) {
        const targetPoints = Number(meta.muhasabah_target.daily_target_points) || 11;
        const completedPoints = Number(user.muhasabah_completed_count) || 0;

        if (completedPoints < targetPoints) {
          const message =
            `Assalamu'alaikum warahmatullah wabarakatuh, ${salutation} ${displayName} 🌸\n\n` +
            `🪞 *Pengingat Evaluasi Malam Hi Muhasabah*\n` +
            `Sebelum beristirahat malam ini, yuk luangkan waktu sejenak untuk bermuhasabah, ${callName}.\n\n` +
            `• Target Evaluasi: *${targetPoints}/14 Poin (${meta.muhasabah_target.preset_label || 'Penjagaan Diri'})*\n` +
            `• Fokus Penjagaan: *${meta.muhasabah_target.personal_guard_focus || 'Menjaga lisan & hati'}*\n` +
            `• Tercatat Hari Ini: *${completedPoints}/14 Poin*\n\n` +
            `🔗 https://hiaqli.pro/muhasabah\n\n` +
            `_Untuk menonaktifkan pengingat ini, buka tab Target & Pengingat di halaman Hi Muhasabah._` +
            NO_REPLY_FOOTER;

          const sendRes = await whatsappService.sendTextMessage(phone, message);
          await pool
            .query(
              `INSERT INTO public.whatsapp_logs (id, user_id, recipient, message, status, type, metadata, created_at)
               VALUES ($1, $2, $3, $4, $5, 'muhasabah_daily_reminder', $6, now())`,
              [
                crypto.randomUUID(),
                user.id,
                phone,
                message,
                sendRes.success ? 'sent' : 'failed',
                JSON.stringify({
                  completedPoints,
                  targetPoints,
                  provider: sendRes.provider,
                  messageId: sendRes.messageId,
                  error: sendRes.error,
                }),
              ]
            )
            .catch(() => {});

          results.push({
            user_id: user.id,
            program: 'muhasabah',
            phone,
            status: sendRes.success ? 'sent' : 'failed',
          });
        } else {
          results.push({
            user_id: user.id,
            program: 'muhasabah',
            phone,
            status: 'skipped',
            reason: 'Target muhasabah harian sudah tercapai',
          });
        }
      }
    }

    return NextResponse.json({
      ok: true,
      date: todayStr,
      mode,
      processed: results.length,
      sent: results.filter((r) => r.status === 'sent').length,
      skipped: results.filter((r) => r.status === 'skipped').length,
      failed: results.filter((r) => r.status === 'failed').length,
      details: results,
    });
  } catch (error: any) {
    console.error('[YAUMIYAH REMINDER CRON ERROR]:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  return GET(req);
}
