import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getAuthContext } from '@/lib/auth-server';
import { addCalendarDays, toDateKeyWIB } from '@/lib/tikrar-schedule-generator';
import { computeTargetStreak, type HeatmapLevel } from '@/lib/tikrar-steps';
import {
  DEFAULT_MURAJAAH_SETTINGS,
  ensureTikrarMurajaahTables,
  normalizeMurajaahPagesArray,
} from '@/lib/tikrar-murajaah-server';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatMemberInitials(fullName: string): string {
  const cleaned = String(fullName || '').trim();
  if (!cleaned) return 'T. H.';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  const initials = parts
    .slice(0, 3)
    .map((p) => {
      const ch = p.replace(/[^A-Za-z0-9\u00C0-\u024F]/g, '').charAt(0).toUpperCase();
      return ch ? `${ch}.` : '';
    })
    .filter(Boolean);
  return initials.length > 0 ? initials.join(' ') : 'T. H.';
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
    await ensureTikrarMurajaahTables();

    const canSeeFullName = Boolean(ctx.isAdmin || ctx.isSuperAdmin || ctx.isMusyrifah);

    const searchParams = new URL(req.url).searchParams;
    const halaqah = searchParams.get('halaqah') || 'all';
    const halaqahId = UUID_RE.test(halaqah) ? halaqah : null;
    const todayKey = toDateKeyWIB();
    const currentMonth = todayKey.slice(0, 7);
    const rawMonth = searchParams.get('month') || '';
    const month =
      /^\d{4}-(0[1-9]|1[0-2])$/.test(rawMonth) && rawMonth <= currentMonth
        ? rawMonth
        : currentMonth;
    const fromKey = `${month}-01`;
    const [mYear, mMonth] = month.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(mYear, mMonth, 0)).getUTCDate();
    const streakFromKey = addCalendarDays(todayKey, -400);

    // Anggota grup Tikrar (Ziyadah & Murajaah dalam satu halaqah + diri sendiri)
    const { rows: members } = await pool.query(
      `SELECT u.id, COALESCE(NULLIF(u.full_name, ''), u.username, 'Thalibah HI AQLI') AS name,
              u.points, u.tikrar_halaqah_id,
              COALESCE(ms.active_days_per_week, t.active_days_per_week, u.tikrar_active_days_per_week, 5) AS active_days,
              COALESCE(ms.daily_page_target, $3) AS daily_page_target,
              COALESCE(ms.default_target_reps, $4) AS default_target_reps
       FROM public.users u
       LEFT JOIN public.tikrar_murajaah_settings ms ON ms.user_id = u.id
       LEFT JOIN public.tikrar_targets t ON t.user_id = u.id AND t.is_active
       WHERE (u.id = $1
              OR ms.user_id IS NOT NULL
              OR EXISTS (SELECT 1 FROM public.tikrar_murajaah_progress mp WHERE mp.user_id = u.id)
              OR EXISTS (SELECT 1 FROM public.tikrar_murajaah_daily_logs ml WHERE ml.user_id = u.id)
              OR t.id IS NOT NULL
              OR u.tikrar_halaqah_id IS NOT NULL)
         AND ($2::uuid IS NULL OR u.tikrar_halaqah_id = $2::uuid OR u.id = $1)
       LIMIT 200`,
      [
        ctx.userId,
        halaqahId,
        DEFAULT_MURAJAAH_SETTINGS.dailyPageTarget,
        DEFAULT_MURAJAAH_SETTINGS.defaultTargetReps,
      ]
    );
    const ids = members.map((m) => m.id);

    const [{ rows: dailyLogRows }, { rows: progSummaryRows }, { rows: legacyCycleRows }] =
      ids.length > 0
        ? await Promise.all([
            pool.query(
              `SELECT user_id, to_char(log_date, 'YYYY-MM-DD') AS d, reps_count, cycles_completed, pages_completed
               FROM public.tikrar_murajaah_daily_logs
               WHERE user_id = ANY($1::uuid[]) AND log_date >= $2::date`,
              [ids, streakFromKey]
            ),
            pool.query(
              `SELECT user_id, COALESCE(SUM(cycle_count), 0)::int AS total_cycles,
                      COALESCE(SUM(total_reps), 0)::int AS total_reps
               FROM public.tikrar_murajaah_progress
               WHERE user_id = ANY($1::uuid[])
               GROUP BY user_id`,
              [ids]
            ),
            pool.query(
              `SELECT user_id, to_char(last_cycle_date, 'YYYY-MM-DD') AS d,
                      array_agg(page_number ORDER BY page_number) AS pages
               FROM public.tikrar_murajaah_progress
               WHERE user_id = ANY($1::uuid[]) AND last_cycle_date IS NOT NULL AND last_cycle_date >= $2::date
               GROUP BY user_id, last_cycle_date`,
              [ids, streakFromKey]
            ),
          ])
        : [{ rows: [] }, { rows: [] }, { rows: [] }];

    const totalsByUser = new Map<string, { totalCycles: number; totalReps: number }>();
    for (const r of progSummaryRows) {
      totalsByUser.set(r.user_id, {
        totalCycles: Number(r.total_cycles) || 0,
        totalReps: Number(r.total_reps) || 0,
      });
    }

    type DayAgg = { reps: number; cycles: number; pages: number[] };
    const logByUser = new Map<string, Map<string, DayAgg>>();
    const ensureDay = (uid: string, d: string): DayAgg => {
      if (!logByUser.has(uid)) logByUser.set(uid, new Map());
      const m = logByUser.get(uid)!;
      if (!m.has(d)) m.set(d, { reps: 0, cycles: 0, pages: [] });
      return m.get(d)!;
    };

    for (const r of dailyLogRows) {
      const agg = ensureDay(r.user_id, r.d);
      agg.reps = Math.max(agg.reps, Number(r.reps_count) || 0);
      agg.cycles = Math.max(agg.cycles, Number(r.cycles_completed) || 0);
      agg.pages = normalizeMurajaahPagesArray(r.pages_completed);
    }

    for (const r of legacyCycleRows) {
      const agg = ensureDay(r.user_id, r.d);
      const merged = new Set<number>([...agg.pages, ...normalizeMurajaahPagesArray(r.pages)]);
      agg.pages = Array.from(merged).sort((a, b) => a - b);
      if (agg.cycles < agg.pages.length) agg.cycles = agg.pages.length;
    }

    const dateKeys: string[] = [];
    for (let i = 0; i < daysInMonth; i++) dateKeys.push(addCalendarDays(fromKey, i));

    const dow = new Date(`${todayKey}T12:00:00Z`).getUTCDay();
    const weekStart = addCalendarDays(todayKey, dow === 0 ? -6 : 1 - dow);

    const rows = members
      .map((m) => {
        const dailyTarget = Math.max(1, Number(m.daily_page_target) || 3);
        const defaultReps = Math.max(1, Number(m.default_target_reps) || 5);
        const activeDays = Math.max(1, Number(m.active_days) || 5);
        const userLogs = logByUser.get(m.id) || new Map<string, DayAgg>();
        const totals = totalsByUser.get(m.id) || { totalCycles: 0, totalReps: 0 };

        const isMet = (agg?: DayAgg) =>
          Boolean(agg && (agg.pages.length >= dailyTarget || agg.cycles >= dailyTarget));

        const metDates = Array.from(userLogs.entries())
          .filter(([, v]) => isMet(v))
          .map(([d]) => d);

        let weeklyMet = 0;
        for (let i = 0; i < 7; i++) {
          if (isMet(userLogs.get(addCalendarDays(weekStart, i)))) weeklyMet += 1;
        }

        const days = dateKeys.map((d) => {
          const agg = userLogs.get(d);
          const pagesCount = agg?.pages.length || 0;
          const cyclesCount = Math.max(agg?.cycles || 0, pagesCount);
          const repsCount = agg?.reps || 0;
          const superMet =
            pagesCount >= dailyTarget * 2 || (pagesCount >= 5 && pagesCount >= dailyTarget);
          const level: HeatmapLevel = superMet
            ? 'tasmi'
            : isMet(agg)
            ? 'met'
            : repsCount > 0 || cyclesCount > 0
            ? 'active'
            : 'none';
          return {
            date: d,
            level,
            clicks: repsCount,
            steps: pagesCount,
            tasmi: agg && agg.pages.length > 0 ? agg.pages.map((p) => `Hal. ${p}`) : null,
          };
        });

        const todayAgg = userLogs.get(todayKey);
        const todayPages = todayAgg?.pages.length || 0;
        const todayReps = todayAgg?.reps || 0;

        return {
          id: m.id,
          isMe: m.id === ctx.userId,
          name: canSeeFullName ? m.name : formatMemberInitials(m.name),
          halaqahId: m.tikrar_halaqah_id || null,
          points: totals.totalCycles,
          totalCycles: totals.totalCycles,
          totalReps: totals.totalReps,
          targetDays: activeDays,
          weeklyMet,
          streak: computeTargetStreak(metDates, activeDays, todayKey),
          today: {
            hasTarget: true,
            clicks: todayReps,
            stepsToday: todayPages,
            dailyQuota: dailyTarget,
            clicksTarget: dailyTarget * defaultReps,
            met: isMet(todayAgg),
          },
          days,
        };
      })
      .sort((a, b) => {
        if (a.isMe !== b.isMe) return a.isMe ? -1 : 1;
        if (b.weeklyMet !== a.weeklyMet) return b.weeklyMet - a.weeklyMet;
        if (b.streak !== a.streak) return b.streak - a.streak;
        return b.totalCycles - a.totalCycles;
      });

    return NextResponse.json({
      data: {
        todayKey,
        month,
        currentMonth,
        fromKey,
        toKey: `${month}-${String(daysInMonth).padStart(2, '0')}`,
        dateKeys,
        isAdminView: canSeeFullName,
        members: rows,
      },
      error: null,
    });
  } catch (err: any) {
    console.error('[TIKRAR_MURAJAAH_GROUP_ACTIVITY_ERROR]:', err);
    return NextResponse.json(
      { error: { message: err?.message || 'Gagal memuat keaktifan grup Murajaah.' } },
      { status: 500 }
    );
  }
}
