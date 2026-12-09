import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getAuthContext } from '@/lib/auth-server';
import { addCalendarDays, toDateKeyWIB } from '@/lib/tikrar-schedule-generator';
import { computeTargetStreak } from '@/lib/tikrar-steps';
import {
  ensureTikrarMurajaahTables,
  mapMurajaahRow,
  mapMurajaahSettingsRow,
  normalizeMurajaahBlockCounts,
  normalizeMurajaahPagesArray,
  type MurajaahDailyLogRow,
  type MurajaahPageRecord,
} from '@/lib/tikrar-murajaah-server';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

export async function GET(req: NextRequest) {
  try {
    const ctx = await getAuthContext(req);
    if (!ctx.userId) {
      return NextResponse.json(
        { error: { message: 'Silakan login terlebih dahulu.' } },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    await ensureTikrarMurajaahTables();
    const todayKey = toDateKeyWIB();
    const historyFromKey = addCalendarDays(todayKey, -365);

    const [{ rows }, { rows: settingsRows }, { rows: logRows }] = await Promise.all([
      pool.query(
        `SELECT page_number, target_reps, current_count, cycle_count, total_reps, block_counts,
                to_char(last_cycle_date, 'YYYY-MM-DD') AS last_cycle_date, updated_at
         FROM public.tikrar_murajaah_progress
         WHERE user_id = $1
         ORDER BY updated_at DESC, page_number ASC`,
        [ctx.userId]
      ),
      pool.query(
        `SELECT default_target_reps, daily_page_target, qaribah_quota, baidah_quota,
                active_days_per_week, focus_juz, focus_start_page, focus_end_page, updated_at
         FROM public.tikrar_murajaah_settings
         WHERE user_id = $1`,
        [ctx.userId]
      ),
      pool.query(
        `SELECT to_char(log_date, 'YYYY-MM-DD') AS log_date, reps_count, cycles_completed, pages_completed
         FROM public.tikrar_murajaah_daily_logs
         WHERE user_id = $1 AND log_date >= $2::date
         ORDER BY log_date DESC`,
        [ctx.userId, historyFromKey]
      ),
    ]);

    const settings = mapMurajaahSettingsRow(settingsRows[0]);
    const items: Record<number, MurajaahPageRecord> = {};
    let pagesCompletedToday = 0;
    let totalCycles = 0;
    let totalReps = 0;

    for (const r of rows) {
      const mapped = mapMurajaahRow(r);
      items[mapped.pageNumber] = mapped;
      totalCycles += mapped.cycleCount;
      totalReps += mapped.totalReps;
      if (mapped.lastCycleDate === todayKey) {
        pagesCompletedToday += 1;
      }
    }

    const dailyLogs: MurajaahDailyLogRow[] = logRows.map((lr: any) => ({
      date: lr.log_date,
      repsCount: Math.max(0, Number(lr.reps_count) || 0),
      cyclesCompleted: Math.max(0, Number(lr.cycles_completed) || 0),
      pagesCompleted: normalizeMurajaahPagesArray(lr.pages_completed),
    }));

    const todayLog = dailyLogs.find((l) => l.date === todayKey);
    const effectiveTodayPages = Math.max(pagesCompletedToday, todayLog?.pagesCompleted.length || 0);

    const metDates = dailyLogs
      .filter(
        (l) =>
          l.pagesCompleted.length >= settings.dailyPageTarget ||
          l.cyclesCompleted >= settings.dailyPageTarget
      )
      .map((l) => l.date);
    if (effectiveTodayPages >= settings.dailyPageTarget && !metDates.includes(todayKey)) {
      metDates.push(todayKey);
    }
    const streak = computeTargetStreak(metDates, settings.activeDaysPerWeek, todayKey);

    return NextResponse.json(
      {
        data: {
          todayKey,
          items,
          settings,
          dailyLogs: dailyLogs.slice(0, 60),
          stats: {
            pagesCompletedToday: effectiveTodayPages,
            totalCycles,
            totalReps,
            todayReps: todayLog?.repsCount || 0,
            todayCycles: todayLog?.cyclesCompleted || 0,
            streak,
          },
        },
        error: null,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err: any) {
    console.error('[TIKRAR_MURAJAAH_GET_ERROR]:', err);
    return NextResponse.json(
      { error: { message: err?.message || 'Gagal memuat progres Murajaah.' } },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getAuthContext(req);
    if (!ctx.userId) {
      return NextResponse.json(
        { error: { message: 'Silakan login terlebih dahulu.' } },
        { status: 401 }
      );
    }

    await ensureTikrarMurajaahTables();
    const body = await req.json();
    const todayKey = toDateKeyWIB();

    // Mode 1: Simpan Target & Jadwal Murajaah
    if (body?.action === 'save_settings') {
      const defaultTargetReps = Math.max(1, Math.min(100, Math.floor(Number(body.default_target_reps) || 5)));
      const dailyPageTarget = Math.max(1, Math.min(30, Math.floor(Number(body.daily_page_target) || 3)));
      const qaribahQuota = Math.max(1, Math.min(20, Math.floor(Number(body.qaribah_quota) || 5)));
      const baidahQuota = Math.max(0, Math.min(20, Math.floor(Number(body.baidah_quota ?? 3))));
      const activeDaysPerWeek = Math.max(1, Math.min(7, Math.floor(Number(body.active_days_per_week) || 5)));
      const focusJuzRaw =
        body.focus_juz !== null && body.focus_juz !== undefined && body.focus_juz !== ''
          ? Math.max(1, Math.min(30, Math.floor(Number(body.focus_juz))))
          : null;
      const focusStartRaw =
        body.focus_start_page !== null &&
        body.focus_start_page !== undefined &&
        body.focus_start_page !== ''
          ? Math.max(1, Math.min(604, Math.floor(Number(body.focus_start_page))))
          : null;
      const focusEndRaw =
        body.focus_end_page !== null &&
        body.focus_end_page !== undefined &&
        body.focus_end_page !== ''
          ? Math.max(1, Math.min(604, Math.floor(Number(body.focus_end_page))))
          : null;

      const focusStartPage =
        focusStartRaw && focusEndRaw ? Math.min(focusStartRaw, focusEndRaw) : focusStartRaw;
      const focusEndPage =
        focusStartRaw && focusEndRaw ? Math.max(focusStartRaw, focusEndRaw) : focusEndRaw;

      const { rows: sRows } = await pool.query(
        `INSERT INTO public.tikrar_murajaah_settings (
           user_id, default_target_reps, daily_page_target, qaribah_quota, baidah_quota,
           active_days_per_week, focus_juz, focus_start_page, focus_end_page, updated_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, now())
         ON CONFLICT (user_id)
         DO UPDATE SET
           default_target_reps = EXCLUDED.default_target_reps,
           daily_page_target = EXCLUDED.daily_page_target,
           qaribah_quota = EXCLUDED.qaribah_quota,
           baidah_quota = EXCLUDED.baidah_quota,
           active_days_per_week = EXCLUDED.active_days_per_week,
           focus_juz = EXCLUDED.focus_juz,
           focus_start_page = EXCLUDED.focus_start_page,
           focus_end_page = EXCLUDED.focus_end_page,
           updated_at = now()
         RETURNING default_target_reps, daily_page_target, qaribah_quota, baidah_quota,
                   active_days_per_week, focus_juz, focus_start_page, focus_end_page, updated_at`,
        [
          ctx.userId,
          defaultTargetReps,
          dailyPageTarget,
          qaribahQuota,
          baidahQuota,
          activeDaysPerWeek,
          focusJuzRaw,
          focusStartPage,
          focusEndPage,
        ]
      );

      return NextResponse.json({
        data: {
          todayKey,
          settings: mapMurajaahSettingsRow(sRows[0]),
        },
        error: null,
      });
    }

    // Mode 2: Simpan Progres Counter Halaman + Log Aktivitas Harian Murajaah
    const pageNumber = Math.max(1, Math.min(604, Math.floor(Number(body.page_number) || 582)));
    const targetReps = Math.max(1, Math.min(100, Math.floor(Number(body.target_reps) || 5)));
    const currentCount = Math.max(0, Math.min(100, Math.floor(Number(body.current_count) || 0)));
    const cycleCount = Math.max(0, Math.floor(Number(body.cycle_count) || 0));
    const totalReps = Math.max(0, Math.floor(Number(body.total_reps) || 0));
    const blockCounts = normalizeMurajaahBlockCounts(body.block_counts);
    const markCycleToday = Boolean(body.mark_cycle_today);

    const { rows: prevRows } = await pool.query(
      `SELECT total_reps, cycle_count FROM public.tikrar_murajaah_progress WHERE user_id = $1 AND page_number = $2`,
      [ctx.userId, pageNumber]
    );
    const prevTotalReps = prevRows[0] ? Number(prevRows[0].total_reps) || 0 : 0;
    const prevCycleCount = prevRows[0] ? Number(prevRows[0].cycle_count) || 0 : 0;
    const repsDelta = totalReps - prevTotalReps;
    const cyclesDelta = Math.max(0, cycleCount - prevCycleCount);

    const { rows } = await pool.query(
      `INSERT INTO public.tikrar_murajaah_progress (
         user_id, page_number, target_reps, current_count, cycle_count,
         total_reps, block_counts, last_cycle_date, updated_at
       )
       VALUES (
         $1, $2, $3, $4, $5,
         $6, $7::jsonb, CASE WHEN $8::boolean THEN $9::date ELSE NULL END, now()
       )
       ON CONFLICT (user_id, page_number)
       DO UPDATE SET
         target_reps = EXCLUDED.target_reps,
         current_count = EXCLUDED.current_count,
         cycle_count = EXCLUDED.cycle_count,
         total_reps = EXCLUDED.total_reps,
         block_counts = EXCLUDED.block_counts,
         last_cycle_date = CASE
           WHEN $8::boolean THEN $9::date
           ELSE public.tikrar_murajaah_progress.last_cycle_date
         END,
         updated_at = now()
       RETURNING page_number, target_reps, current_count, cycle_count, total_reps, block_counts,
                 to_char(last_cycle_date, 'YYYY-MM-DD') AS last_cycle_date, updated_at`,
      [
        ctx.userId,
        pageNumber,
        targetReps,
        currentCount,
        cycleCount,
        totalReps,
        JSON.stringify(blockCounts),
        markCycleToday,
        todayKey,
      ]
    );

    if (repsDelta !== 0 || cyclesDelta > 0 || markCycleToday) {
      const { rows: existingLogRows } = await pool.query(
        `SELECT reps_count, cycles_completed, pages_completed
         FROM public.tikrar_murajaah_daily_logs
         WHERE user_id = $1 AND log_date = $2::date`,
        [ctx.userId, todayKey]
      );
      const curLog = existingLogRows[0];
      const nextReps = Math.max(0, (Number(curLog?.reps_count) || 0) + repsDelta);
      const nextCycles = Math.max(
        0,
        (Number(curLog?.cycles_completed) || 0) +
          (cyclesDelta > 0 ? cyclesDelta : markCycleToday ? 1 : 0)
      );
      const pagesSet = new Set<number>(normalizeMurajaahPagesArray(curLog?.pages_completed));
      if (markCycleToday || cyclesDelta > 0) {
        pagesSet.add(pageNumber);
      }
      const nextPages = Array.from(pagesSet).sort((a, b) => a - b);

      await pool.query(
        `INSERT INTO public.tikrar_murajaah_daily_logs (
           user_id, log_date, reps_count, cycles_completed, pages_completed, updated_at
         )
         VALUES ($1, $2::date, $3, $4, $5::jsonb, now())
         ON CONFLICT (user_id, log_date)
         DO UPDATE SET
           reps_count = EXCLUDED.reps_count,
           cycles_completed = EXCLUDED.cycles_completed,
           pages_completed = EXCLUDED.pages_completed,
           updated_at = now()`,
        [ctx.userId, todayKey, nextReps, nextCycles, JSON.stringify(nextPages)]
      );
    }

    return NextResponse.json({
      data: {
        todayKey,
        record: mapMurajaahRow(rows[0]),
      },
      error: null,
    });
  } catch (err: any) {
    console.error('[TIKRAR_MURAJAAH_POST_ERROR]:', err);
    return NextResponse.json(
      { error: { message: err?.message || 'Gagal menyimpan progres Murajaah.' } },
      { status: 500 }
    );
  }
}
