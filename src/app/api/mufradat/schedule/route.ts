import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getAuthContext } from '@/lib/auth-server';
import {
  formatDateID,
  TIKRAR_WA_DOA_BARAKAH,
  TIKRAR_WA_SALUTATION,
  toDateKeyWIB,
} from '@/lib/tikrar-schedule-generator';
import {
  generateMufradatSchedule,
  MUFRADAT_PACE_OPTIONS,
  normalizeMufradatRange,
} from '@/lib/mufradat-schedule-generator';
import { whatsappService, normalizePhoneNumber } from '@/lib/services/whatsapp';
import { ADMIN_WHATSAPP_LOCAL } from '@/lib/whatsapp';

let schemaMigrated = false;

async function ensureMufradatTargetsTable() {
  if (schemaMigrated) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public.mufradat_targets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id text NOT NULL,
      group_id text,
      juz integer NOT NULL DEFAULT 30,
      start_page integer NOT NULL DEFAULT 582,
      end_page integer NOT NULL DEFAULT 604,
      start_date date NOT NULL DEFAULT CURRENT_DATE,
      pages_per_week integer NOT NULL DEFAULT 2,
      active_days_per_week integer NOT NULL DEFAULT 5,
      is_active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      ended_at timestamptz
    );
    CREATE INDEX IF NOT EXISTS idx_mufradat_targets_user_active ON public.mufradat_targets (user_id, is_active);
  `).catch((err) => {
    console.warn('[MUFRADAT_TARGETS_MIGRATE_WARN]:', err?.message);
  });
  schemaMigrated = true;
}

export async function buildMufradatScheduleSummary(userId: string) {
  await ensureMufradatTargetsTable();

  const [targetRes, userRes, groupsRes, attemptsRes] = await Promise.all([
    pool.query(
      `SELECT id, user_id, group_id, juz, start_page, end_page, start_date::text as start_date,
              pages_per_week, active_days_per_week, is_active, created_at
       FROM public.mufradat_targets
       WHERE user_id = $1 AND is_active = true
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId]
    ),
    pool.query(
      `SELECT id, mufradat_group_id, mufradat_status, wa_opt_out, metadata
       FROM public.users
       WHERE id = $1
       LIMIT 1`,
      [userId]
    ),
    pool.query(
      `SELECT id, name, description, telegram_link as whatsapp_link, max_members,
              (SELECT COUNT(*)::int FROM public.users u WHERE u.mufradat_group_id = g.id::text) as member_count
       FROM public.mufradat_groups g
       ORDER BY created_at ASC`
    ).catch(() => ({ rows: [] as any[] })),
    pool.query(
      `SELECT quiz_id, page_id, surah_id, verse_id, score, total_questions, created_at
       FROM public.quiz_attempts
       WHERE user_id = $1`,
      [userId]
    ),
  ]);

  const userRow = userRes.rows[0] || {};
  const rawTarget = targetRes.rows[0] || null;
  const userMeta = userRow.metadata || {};
  const waReminderEnabled =
    !userRow.wa_opt_out &&
    userMeta.wa_reminders?.global !== false &&
    userMeta.wa_reminders?.mufradat !== false;
  const hasSavedAdminWa = Boolean(userMeta.has_saved_admin_wa);

  // Determine passed pages (score >= 80% on mufradat_page_{pageId})
  const passedPagesSet = new Set<number>();
  const practicedPagesSet = new Set<number>();

  for (const att of attemptsRes.rows) {
    const qid = String(att.quiz_id || '');
    const pid = Number(att.page_id);
    if (Number.isFinite(pid) && pid >= 1 && pid <= 604) {
      practicedPagesSet.add(pid);
    }
    if (qid.startsWith('mufradat_page_')) {
      const pageNum = Number(qid.replace('mufradat_page_', ''));
      if (Number.isFinite(pageNum) && pageNum >= 1 && pageNum <= 604) {
        practicedPagesSet.add(pageNum);
        const total = Number(att.total_questions) || 0;
        const score = Number(att.score) || 0;
        const pct = total > 0 ? (score / total) * 100 : score;
        if (pct >= 80) {
          passedPagesSet.add(pageNum);
        }
      }
    }
  }

  let targetSummary = null;
  let schedulePlan = null;

  if (rawTarget) {
    const normalized = normalizeMufradatRange(
      rawTarget.juz,
      rawTarget.start_page,
      rawTarget.end_page
    );
    const pagesPerWeek = Number(rawTarget.pages_per_week) || 2;
    const activeDaysPerWeek = Number(rawTarget.active_days_per_week) || 5;
    const startDate = toDateKeyWIB(rawTarget.start_date || new Date());

    schedulePlan = generateMufradatSchedule({
      juz: normalized.juz,
      startPage: normalized.startPage,
      endPage: normalized.endPage,
      startDate,
      pagesPerWeek,
      activeDaysPerWeek,
    });

    const passedInTarget: number[] = [];
    let firstUnpassedPage = normalized.startPage;
    let foundUnpassed = false;
    for (let p = normalized.startPage; p <= normalized.endPage; p++) {
      if (passedPagesSet.has(p)) {
        passedInTarget.push(p);
      } else if (!foundUnpassed) {
        firstUnpassedPage = p;
        foundUnpassed = true;
      }
    }
    if (!foundUnpassed) {
      firstUnpassedPage = normalized.endPage;
    }

    const todayKey = toDateKeyWIB(new Date());
    const expectedPagesToDate = new Set<number>();
    const todayPages = new Set<number>();

    for (const day of schedulePlan.days) {
      if (day.date <= todayKey) {
        for (const item of day.items) {
          expectedPagesToDate.add(item.pageNumber);
        }
      }
      if (day.date === todayKey) {
        for (const item of day.items) {
          todayPages.add(item.pageNumber);
        }
      }
    }

    const expectedCompletedCount = Array.from(expectedPagesToDate).filter((p) => {
      const pageDays = schedulePlan!.days.filter((d) =>
        d.items.some((it) => it.pageNumber === p)
      );
      const lastDay = pageDays[pageDays.length - 1];
      return lastDay && lastDay.date < todayKey;
    }).length;

    const deltaPages = passedInTarget.length - expectedCompletedCount;
    const status: 'ahead' | 'on_track' | 'behind' =
      deltaPages > 0 ? 'ahead' : deltaPages < 0 ? 'behind' : 'on_track';

    const progressPercent = Math.min(
      100,
      Math.round((passedInTarget.length / Math.max(1, schedulePlan.totalPages)) * 100)
    );

    const paceOption =
      MUFRADAT_PACE_OPTIONS.find((o) => o.pagesPerWeek === pagesPerWeek) ||
      MUFRADAT_PACE_OPTIONS[1];

    targetSummary = {
      id: rawTarget.id,
      juz: normalized.juz,
      startPage: normalized.startPage,
      endPage: normalized.endPage,
      totalPages: schedulePlan.totalPages,
      startDate,
      estimatedEndDate: schedulePlan.estimatedEndDate,
      pagesPerWeek,
      activeDaysPerWeek,
      paceTitle: paceOption.title,
      paceSubtitle: paceOption.subtitle,
      groupId: rawTarget.group_id || userRow.mufradat_group_id || null,
      passedPagesInTarget: passedInTarget,
      passedCount: passedInTarget.length,
      unlockedPage: firstUnpassedPage,
      progressPercent,
      expectedCompletedCount,
      deltaPages,
      status,
      todayPages: Array.from(todayPages),
    };
  }

  return {
    target: targetSummary,
    schedule: schedulePlan,
    passedPages: Array.from(passedPagesSet),
    practicedPages: Array.from(practicedPagesSet),
    groups: groupsRes.rows,
    userGroupId: userRow.mufradat_group_id || null,
    waReminderEnabled,
    hasSavedAdminWa,
  };
}

export async function GET(req: NextRequest) {
  try {
    const ctx = await getAuthContext(req);
    if (!ctx.userId) {
      return NextResponse.json(
        { error: { message: 'Silakan login terlebih dahulu.' } },
        { status: 401 }
      );
    }
    const summary = await buildMufradatScheduleSummary(ctx.userId);
    return NextResponse.json({ data: summary, error: null });
  } catch (err: any) {
    console.error('[MUFRADAT_SCHEDULE_GET_ERROR]:', err);
    return NextResponse.json(
      { error: { message: err?.message || 'Gagal memuat jadwal Hi Mufradat.' } },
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
        { error: { message: 'Silakan login terlebih dahulu untuk menyimpan target.' } },
        { status: 401 }
      );
    }

    await ensureMufradatTargetsTable();

    const body = await req.json();
    const { juz, startPage, endPage } = normalizeMufradatRange(
      Number(body.juz),
      Number(body.start_page ?? body.start_from_page),
      Number(body.end_page)
    );
    const pagesPerWeek = Math.max(1, Math.min(20, Math.floor(Number(body.pages_per_week) || 2)));
    const activeDaysPerWeek = Math.max(
      1,
      Math.min(7, Math.floor(Number(body.active_days_per_week) || 5))
    );
    const startDate = toDateKeyWIB(body.start_date || new Date());
    let groupId = typeof body.group_id === 'string' && body.group_id.trim() ? body.group_id.trim() : null;

    await client.query('BEGIN');

    // Auto-assign to a mufradat group if user doesn't have one yet
    const existingUser = await client.query(
      `SELECT id, full_name, username, salutation, whatsapp, phone, mufradat_group_id, wa_blocked_at, wa_opt_out, metadata
       FROM public.users WHERE id = $1 LIMIT 1`,
      [ctx.userId]
    );
    const userInfo = existingUser.rows[0] || {};
    const existingMeta = typeof userInfo.metadata === 'object' && userInfo.metadata !== null ? userInfo.metadata : {};
    const existingWaReminders = existingMeta.wa_reminders || {};

    const waReminderEnabled =
      typeof body.wa_reminder_enabled === 'boolean'
        ? body.wa_reminder_enabled
        : existingWaReminders.mufradat !== false;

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

    if (!groupId) {
      groupId = userInfo.mufradat_group_id || null;
      if (!groupId) {
        const defaultGroup = await client
          .query(`SELECT id::text as id FROM public.mufradat_groups ORDER BY created_at ASC LIMIT 1`)
          .catch(() => ({ rows: [] as any[] }));
        groupId = defaultGroup.rows[0]?.id || null;
      }
    }

    await client.query(
      `UPDATE public.mufradat_targets SET is_active = false, ended_at = now(), updated_at = now()
       WHERE user_id = $1 AND is_active = true`,
      [ctx.userId]
    );

    const { rows: insertedRows } = await client.query(
      `INSERT INTO public.mufradat_targets (
         user_id, group_id, juz, start_page, end_page, start_date, pages_per_week, active_days_per_week, is_active
       ) VALUES ($1, $2, $3, $4, $5, $6::date, $7, $8, true)
       RETURNING id`,
      [ctx.userId, groupId, juz, startPage, endPage, startDate, pagesPerWeek, activeDaysPerWeek]
    );

    const nextWaReminders = {
      ...existingWaReminders,
      mufradat: waReminderEnabled,
      ...(waReminderEnabled ? { global: true } : {}),
    };

    // Update user record metadata and mufradat_status
    await client.query(
      `UPDATE public.users
       SET mufradat_status = 'active',
           mufradat_group_id = COALESCE($1, mufradat_group_id),
           wa_opt_out = CASE WHEN $4::boolean = true THEN false ELSE COALESCE(wa_opt_out, false) END,
           metadata = COALESCE(metadata, '{}'::jsonb) || $2::jsonb,
           updated_at = now()
       WHERE id = $3`,
      [
        groupId,
        JSON.stringify({
          mufradat_target: {
            juz,
            start_page: startPage,
            end_page: endPage,
            start_date: startDate,
            pages_per_week: pagesPerWeek,
            active_days_per_week: activeDaysPerWeek,
          },
          wa_reminders: nextWaReminders,
          ...(body.saved_admin_wa === true
            ? {
                has_saved_admin_wa: true,
                saved_admin_wa_number: ADMIN_WHATSAPP_LOCAL,
                saved_admin_wa_at: new Date().toISOString(),
              }
            : {}),
        }),
        ctx.userId,
        waReminderEnabled,
      ]
    );

    await client.query('COMMIT');

    const summary = await buildMufradatScheduleSummary(ctx.userId);

    // Kirim notifikasi WhatsApp otomatis saat peserta menyimpan Target & Jadwal Hi Mufradat (bila pengingat aktif)
    let whatsappSent = false;
    try {
      const rawPhone = userInfo.whatsapp || userInfo.phone || '';
      const phone = normalizePhoneNumber(rawPhone);
      if (phone && !userInfo.wa_blocked_at && waReminderEnabled) {
        const salutation = userInfo.salutation?.trim() || TIKRAR_WA_SALUTATION;
        const displayName = userInfo.full_name || userInfo.username || 'Thalibah';
        const callName = `${salutation} ${String(displayName).trim().split(/\s+/)[0]}`;
        const paceOption =
          MUFRADAT_PACE_OPTIONS.find((o) => o.pagesPerWeek === pagesPerWeek) ||
          MUFRADAT_PACE_OPTIONS[1];
        const estEndDate = summary.target?.estimatedEndDate || startDate;
        const totalPages = summary.target?.totalPages || Math.max(1, endPage - startPage + 1);
        const activeGroup = (summary.groups || []).find(
          (g: any) => String(g.id) === String(groupId)
        );

        const waMessage =
          `Assalamu'alaikum warahmatullah wabarakatuh, ${salutation} ${displayName} 🌸\n\n` +
          `Alhamdulillah, ${TIKRAR_WA_DOA_BARAKAH}! Target & Jadwal *Hi Mufradat* ${callName} telah berhasil disimpan dan diaktifkan:\n\n` +
          `📖 *Target Juz:* Juz ${juz} (Hal. ${startPage}–${endPage} • ${totalPages} Halaman)\n` +
          `🎯 *Target Pekanan:* ${paceOption.title} (${paceOption.subtitle})\n` +
          `🗓️ *Hari Aktif:* ${activeDaysPerWeek} Hari / Pekan\n` +
          `⏳ *Periode:* ${formatDateID(startDate)} s.d. ${formatDateID(estEndDate)}\n` +
          (activeGroup?.name ? `👥 *Grup Monitoring:* ${activeGroup.name}\n` : '') +
          `\nMari mulai belajar kosakata per ayat dan selesaikan kuis halaman pertama (${startPage}) hari ini:\n` +
          `🔗 https://hiaqli.pro/mufradat/page/${startPage}\n\n` +
          `Semoga Allah senantiasa memudahkan langkah ${callName} dalam memahami dan menghafal kalam-Nya. Aamiin ya Rabbal 'alamin 🤲✨\n\n` +
          `_Pastikan nomor Admin Hi AQLI (${ADMIN_WHATSAPP_LOCAL}) tersimpan di kontak HP ${callName} agar pengingat jadwal berikutnya terkirim lancar._`;

        const sendRes = await whatsappService.sendTextMessage(phone, waMessage);
        whatsappSent = sendRes.success;

        await pool
          .query(
            `INSERT INTO public.whatsapp_logs (id, user_id, recipient, message, status, type, metadata, created_at)
             VALUES ($1, $2, $3, $4, $5, 'mufradat_schedule_saved', $6, now())`,
            [
              crypto.randomUUID(),
              ctx.userId,
              phone,
              waMessage,
              sendRes.success ? 'sent' : 'failed',
              JSON.stringify({
                targetId: insertedRows[0]?.id,
                juz,
                startPage,
                endPage,
                pagesPerWeek,
                activeDaysPerWeek,
                provider: sendRes.provider,
                messageId: sendRes.messageId,
                error: sendRes.error,
              }),
            ]
          )
          .catch(() => {});
      }
    } catch (waErr) {
      console.warn('[MUFRADAT_SCHEDULE_WA_NOTIFY_WARN]:', waErr);
    }

    return NextResponse.json({
      data: { targetId: insertedRows[0]?.id, summary, whatsappSent },
      error: null,
    });
  } catch (err: any) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[MUFRADAT_SCHEDULE_POST_ERROR]:', err);
    return NextResponse.json(
      { error: { message: err?.message || 'Gagal menyimpan target Hi Mufradat.' } },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
