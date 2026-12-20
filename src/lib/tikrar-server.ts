import type { PoolClient } from 'pg';
import { pool } from '@/lib/db';
import {
  addCalendarDays,
  getJuzForPage,
  getJuzPageRange,
  toDateKeyWIB,
  type TikrarPaceCode,
} from '@/lib/tikrar-schedule-generator';
import {
  buildClearedPageSet,
  computeTargetStreak,
  computeUnlockedPage,
  countCompletedSteps,
  generateTikrarStepSchedule,
  getQuotaForDate,
  MEMORIZED_STEP_COUNT,
  normalizeStepDoneDates,
  updateStepDoneDates,
  QUIZ_QUESTION_COUNT,
  STEPS_PER_PAGE,
  TIKRAR_POINTS,
  TIKRAR_STEPS,
  type TikrarStepSchedule,
} from '@/lib/tikrar-steps';

type Db = PoolClient | typeof pool;

let paceColumnEnsured = false;
let stepDatesColumnEnsured = false;

/** Kolom `step_done_dates` (tanggal tuntas sebenarnya per langkah) pada tikrar_user_progress */
export async function ensureTikrarStepDatesColumn(db: Db): Promise<void> {
  if (stepDatesColumnEnsured) return;
  await db.query(
    `ALTER TABLE public.tikrar_user_progress ADD COLUMN IF NOT EXISTS step_done_dates JSONB NOT NULL DEFAULT '{}'::jsonb`
  );
  stepDatesColumnEnsured = true;
}

/** Hapus tanggal tuntas langkah yang sudah tidak tuntas lagi (setelah reset counter) */
export async function pruneStepDoneDates(db: Db, userId: string): Promise<void> {
  await ensureTikrarStepDatesColumn(db);
  const { rows } = await db.query(
    `SELECT page_number, prep_listen_count, blocks, meta_counts, step_done_dates
     FROM public.tikrar_user_progress WHERE user_id = $1 AND step_done_dates <> '{}'::jsonb`,
    [userId]
  );
  for (const r of rows) {
    const before = normalizeStepDoneDates(r.step_done_dates);
    const after = updateStepDoneDates(before, r, r, toDateKeyWIB());
    if (Object.keys(after).length !== Object.keys(before).length) {
      await db.query(
        `UPDATE public.tikrar_user_progress SET step_done_dates = $3::jsonb WHERE user_id = $1 AND page_number = $2`,
        [userId, r.page_number, JSON.stringify(after)]
      );
    }
  }
}

/** Kolom `pace_code` (pilihan akad per halaman). Akad lama bernilai NULL dan dipetakan dari duration_months. */
export async function ensureTikrarPaceColumn(db: Db): Promise<void> {
  if (paceColumnEnsured) return;
  await db.query(`ALTER TABLE public.tikrar_targets ADD COLUMN IF NOT EXISTS pace_code TEXT`);
  paceColumnEnsured = true;
}

function parseQuizBreakdown(questionTypes: any) {
  if (!questionTypes || typeof questionTypes !== 'object') {
    return {
      part1Correct: null as number | null,
      part1Total: null as number | null,
      part2Correct: null as number | null,
      part2Total: null as number | null,
      mufradatMode: null as string | null,
    };
  }
  const p1c = Number(questionTypes.part1_correct);
  const p1t = Number(questionTypes.part1_total);
  const p2c = Number(questionTypes.part2_correct);
  const p2t = Number(questionTypes.part2_total);
  return {
    part1Correct: questionTypes.part1_correct !== undefined && Number.isFinite(p1c) ? p1c : null,
    part1Total: Number.isFinite(p1t) && p1t > 0 ? p1t : null,
    part2Correct: questionTypes.part2_correct !== undefined && Number.isFinite(p2c) ? p2c : null,
    part2Total: Number.isFinite(p2t) && p2t > 0 ? p2t : null,
    mufradatMode: typeof questionTypes.mufradat_mode === 'string' ? questionTypes.mufradat_mode : null,
  };
}

export interface ActiveTikrarTarget {
  id: string;
  juz: number;
  startPage: number;
  endPage: number;
  startDate: string;
  durationMonths: number;
  paceCode: TikrarPaceCode;
  activeDaysPerWeek: number;
  halaqahId: string | null;
  createdAt: string;
  isLegacy: boolean;
  schedule: TikrarStepSchedule;
}

export interface HistoricalTikrarTarget {
  id: string;
  juz: number;
  startPage: number;
  endPage: number;
  startDate: string;
  endDate: string;
  durationMonths: number;
  paceCode: TikrarPaceCode;
  activeDaysPerWeek: number;
  halaqahId: string | null;
  createdAt: string;
  endedAt: string | null;
  isLegacy: boolean;
  totalSteps: number;
  completedSteps: number;
  clearedPagesCount: number;
}

export interface SavedBlockScheduleItem {
  pageNumber: number;
  blockNumber: number;
  scheduledDate: string;
  status: string;
}

export interface SavedBlockScheduleGroup {
  juz: number;
  startPage: number;
  endPage: number;
  firstDate: string;
  lastDate: string;
  totalBlocks: number;
  completedBlocks: number;
  items: SavedBlockScheduleItem[];
}

export async function loadActiveTarget(db: Db, userId: string): Promise<ActiveTikrarTarget | null> {
  await ensureTikrarPaceColumn(db);
  const { rows } = await db.query(
    `SELECT id, juz, start_page, end_page, to_char(start_date, 'YYYY-MM-DD') AS start_date,
            duration_months, pace_code, active_days_per_week, halaqah_id, created_at, is_legacy
     FROM public.tikrar_targets
     WHERE user_id = $1
     ORDER BY is_active DESC, created_at DESC
     LIMIT 1`,
    [userId]
  );
  const r = rows[0];
  if (r) {
    const params = {
      juz: Number(r.juz),
      startPage: Number(r.start_page),
      endPage: Number(r.end_page),
      startDate: r.start_date,
      durationMonths: Number(r.duration_months),
      paceCode: r.pace_code as string | null,
      activeDaysPerWeek: Number(r.active_days_per_week),
    };
    const schedule = generateTikrarStepSchedule(params);
    return {
      id: r.id,
      ...params,
      paceCode: schedule.paceCode,
      halaqahId: r.halaqah_id || null,
      createdAt: new Date(r.created_at).toISOString(),
      isLegacy: Boolean(r.is_legacy),
      schedule,
    };
  }

  // Fallback untuk jadwal lama yang hanya tersimpan di tikrar_user_schedules tanpa baris tikrar_targets
  const { rows: legacyRows } = await db.query(
    `SELECT s.juz,
            MIN(s.page_number)::int AS start_page,
            MAX(s.page_number)::int AS end_page,
            MIN(to_char(s.scheduled_date, 'YYYY-MM-DD')) AS start_date,
            MAX(s.halaqah_id::text) AS halaqah_id,
            MIN(s.created_at) AS created_at,
            COALESCE(MAX(u.tikrar_target_duration_months), 3)::int AS duration_months,
            COALESCE(MAX(u.tikrar_active_days_per_week), 5)::int AS active_days_per_week
     FROM public.tikrar_user_schedules s
     LEFT JOIN public.users u ON u.id = s.user_id
     WHERE s.user_id = $1
     GROUP BY s.juz
     ORDER BY MAX(s.scheduled_date) DESC
     LIMIT 1`,
    [userId]
  );
  const leg = legacyRows[0];
  if (!leg) return null;

  const juzNum = Number(leg.juz) || 30;
  const juzRange = getJuzPageRange(juzNum);
  const params = {
    juz: juzNum,
    startPage: Number(leg.start_page) || juzRange.startPage,
    endPage: Number(leg.end_page) || juzRange.endPage,
    startDate: leg.start_date || toDateKeyWIB(),
    durationMonths: Math.max(1, Number(leg.duration_months) || 3),
    paceCode: null as string | null,
    activeDaysPerWeek: Math.max(1, Math.min(7, Number(leg.active_days_per_week) || 5)),
  };
  const schedule = generateTikrarStepSchedule(params);
  return {
    id: `legacy-sched-${juzNum}`,
    ...params,
    paceCode: schedule.paceCode,
    halaqahId: leg.halaqah_id || null,
    createdAt: leg.created_at ? new Date(leg.created_at).toISOString() : new Date().toISOString(),
    isLegacy: true,
    schedule,
  };
}

/**
 * Selaraskan tanggal blok (tikrar_user_schedules) dari jadwal per langkah: satu baris per blok,
 * bertanggal hari langkah "Gabung TM n" blok itu.
 * PENTING: Jadwal yang sudah ada di database (baik status 'completed' maupun jadwal Juz/halaman sebelumnya)
 * TIDAK dihapus agar seluruh riwayat jadwal tetap utuh.
 */
export async function replacePendingBlockSchedules(
  client: PoolClient,
  userId: string,
  halaqahId: string | null,
  juz: number,
  schedule: TikrarStepSchedule
): Promise<number> {
  let written = 0;
  for (const day of schedule.days) {
    for (const item of day.items) {
      const block = TIKRAR_STEPS[item.stepIndex].completesBlock;
      if (!block) continue;
      await client.query(
        `INSERT INTO public.tikrar_user_schedules (user_id, halaqah_id, juz, page_number, block_number, scheduled_date, status, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6::date, 'pending', now())
         ON CONFLICT (user_id, juz, page_number, block_number) DO UPDATE SET
           scheduled_date = CASE WHEN public.tikrar_user_schedules.status = 'completed'
                                 THEN public.tikrar_user_schedules.scheduled_date ELSE EXCLUDED.scheduled_date END,
           halaqah_id = COALESCE(EXCLUDED.halaqah_id, public.tikrar_user_schedules.halaqah_id),
           updated_at = now()`,
        [userId, halaqahId, juz, item.page, block, day.date]
      );
      written += 1;
    }
  }
  return written;
}

/** Halaman yang lulus ujian 60 soal, ditambah halaman lama yang sudah lulus tasmi'/ujian lisan */
export async function loadClearedPages(db: Db, userId: string): Promise<{
  cleared: Set<number>;
  quizPassed: Set<number>;
  tasmiPassed: Set<number>;
}> {
  // Berurutan: `db` bisa berupa satu PoolClient di dalam transaksi
  const { rows: quizRows } = await db.query(
    `SELECT DISTINCT page_number FROM public.tikrar_page_quizzes
     WHERE user_id = $1 AND passed AND COALESCE(question_types->>'source', '') <> 'prior_hafalan'`,
    [userId]
  );
  const { rows: subRows } = await db.query(
    `SELECT page_number, blocks_range, status FROM public.tikrar_submissions WHERE user_id = $1 AND status = 'passed'`,
    [userId]
  );
  const { rows: examRows } = await db.query(
    `SELECT DISTINCT page_number FROM public.page_exams WHERE user_id = $1 AND passed = true`,
    [userId]
  );
  const quizPassed = new Set<number>(quizRows.map((r) => Number(r.page_number)));
  const examSet = new Set<number>(examRows.map((r) => Number(r.page_number)));
  const tasmiPassed = buildClearedPageSet([], subRows, examSet);
  const cleared = new Set<number>([...quizPassed, ...tasmiPassed]);
  return { cleared, quizPassed, tasmiPassed };
}

/** Total langkah tuntas pada halaman yang masuk target aktif (atau semua halaman bila target tidak diberikan) */
export async function computeTotalCompletedSteps(
  db: Db,
  userId: string,
  cleared: Set<number>,
  override?: { page: number; row: any },
  target?: ActiveTikrarTarget | null
): Promise<number> {
  const { rows } = target
    ? await db.query(
        `SELECT page_number, prep_listen_count, prep_translation_done, blocks, meta_counts
         FROM public.tikrar_user_progress
         WHERE user_id = $1 AND page_number >= $2 AND page_number <= $3`,
        [userId, target.startPage, target.endPage]
      )
    : await db.query(
        `SELECT page_number, prep_listen_count, prep_translation_done, blocks, meta_counts
         FROM public.tikrar_user_progress WHERE user_id = $1`,
        [userId]
      );
  let total = 0;
  const seen = new Set<number>();
  for (const r of rows) {
    const p = Number(r.page_number);
    seen.add(p);
    const row = override && override.page === p ? override.row : r;
    total += countCompletedSteps(row, cleared.has(p));
  }
  if (
    override &&
    !seen.has(override.page) &&
    (!target || (override.page >= target.startPage && override.page <= target.endPage))
  ) {
    total += countCompletedSteps(override.row, cleared.has(override.page));
  }
  return total;
}

export function computeUnlockedPageForTarget(target: ActiveTikrarTarget | null, cleared: Set<number>): number | null {
  if (!target) return null;
  return computeUnlockedPage(target.startPage, target.endPage, cleared);
}

/**
 * Halaman boleh dilatih:
 * - Di luar rentang target (pindah juz / murajaah halaman lama / coba juz baru): selalu boleh, `inTarget: false`
 * - Di dalam rentang target: boleh jika sudah lulus (`cleared`) atau <= `unlockedPage`, `inTarget: true`
 */
export function isPagePracticeAllowed(
  page: number,
  target: ActiveTikrarTarget | null,
  cleared: Set<number>
): { allowed: boolean; reason?: string; unlockedPage?: number; inTarget: boolean } {
  if (!target) {
    return { allowed: false, reason: 'Isi Target & Jadwal terlebih dahulu sebelum mulai berlatih.', inTarget: false };
  }
  const unlockedPage = computeUnlockedPage(target.startPage, target.endPage, cleared);
  const inTarget = page >= target.startPage && page <= target.endPage;
  if (!inTarget) {
    return { allowed: true, unlockedPage, inTarget: false };
  }
  if (cleared.has(page)) return { allowed: true, unlockedPage, inTarget: true };
  if (page > unlockedPage) {
    return {
      allowed: false,
      reason: `Halaman ${page} masih terkunci. Luluskan ujian ${QUIZ_QUESTION_COUNT} soal Halaman ${unlockedPage} terlebih dahulu.`,
      unlockedPage,
      inTarget: true,
    };
  }
  return { allowed: true, unlockedPage, inTarget: true };
}

async function loadMetDates(db: Db, userId: string): Promise<string[]> {
  const { rows } = await db.query(
    `SELECT to_char(activity_date, 'YYYY-MM-DD') AS d FROM public.tikrar_daily_activity
     WHERE user_id = $1 AND target_met AND activity_date >= CURRENT_DATE - INTERVAL '400 days'`,
    [userId]
  );
  return rows.map((r) => r.d);
}

export async function computeUserStreak(db: Db, userId: string, activeDaysPerWeek: number, todayKey = toDateKeyWIB()) {
  return computeTargetStreak(await loadMetDates(db, userId), activeDaysPerWeek, todayKey);
}

/**
 * Catat aktivitas hari ini (klik & langkah tuntas), tentukan hijau muda / hijau pekat, dan beri poin idempoten:
 *   +5 aktif pertama kali hari ini, +15 lagi saat target harian tercapai (total 20),
 *   +50 bonus setiap streak kelipatan 7.
 * Harus dipanggil di dalam transaksi `client`.
 */
export async function recordTikrarActivity(
  client: PoolClient,
  userId: string,
  input: { clicksDelta: number; stepsBefore: number; stepsAfter: number; target: ActiveTikrarTarget | null }
): Promise<{
  pointsAwarded: number;
  targetMet: boolean;
  justMetTarget: boolean;
  streak: number;
  stepsToday: number;
  dailyQuota: number;
  clicks: number;
}> {
  const todayKey = toDateKeyWIB();
  const dailyQuota = input.target ? getQuotaForDate(input.target.schedule, todayKey) : 1;
  const clicksDelta = Math.max(0, Math.floor(input.clicksDelta));
  const stepsDelta = Math.max(0, input.stepsAfter - input.stepsBefore);
  const stepsAdvanced = stepsDelta > 0;

  const { rows: exRows } = await client.query(
    `SELECT clicks, steps_start, steps_now, target_met, points_awarded
     FROM public.tikrar_daily_activity WHERE user_id = $1 AND activity_date = $2::date FOR UPDATE`,
    [userId, todayKey]
  );
  const ex = exRows[0];

  if (!ex && clicksDelta === 0 && !stepsAdvanced) {
    return { pointsAwarded: 0, targetMet: false, justMetTarget: false, streak: 0, stepsToday: 0, dailyQuota, clicks: 0 };
  }

  const clicks = (Number(ex?.clicks) || 0) + clicksDelta;
  const stepsStart = ex ? Number(ex.steps_start) : input.stepsBefore;
  const stepsNow = ex
    ? stepsStart <= input.stepsBefore
      ? Math.max(Number(ex.steps_now) || 0, input.stepsAfter)
      : (Number(ex.steps_now) || stepsStart) + stepsDelta
    : input.stepsAfter;
  const stepsToday = Math.max(0, stepsNow - stepsStart);
  const wasMet = Boolean(ex?.target_met);
  const targetMet = wasMet || (clicks > 0 && stepsToday >= dailyQuota);
  const justMetTarget = targetMet && !wasMet;

  let pointsAwarded = 0;
  const prevPoints = Number(ex?.points_awarded) || 0;
  if (!ex || prevPoints === 0) pointsAwarded += TIKRAR_POINTS.active;

  let streak = 0;
  if (justMetTarget) {
    pointsAwarded += TIKRAR_POINTS.targetMet - TIKRAR_POINTS.active;
  }

  await client.query(
    `INSERT INTO public.tikrar_daily_activity (user_id, activity_date, clicks, steps_start, steps_now, daily_quota, target_met, points_awarded, updated_at)
     VALUES ($1, $2::date, $3, $4, $5, $6, $7, $8, now())
     ON CONFLICT (user_id, activity_date) DO UPDATE SET
       clicks = EXCLUDED.clicks,
       steps_now = EXCLUDED.steps_now,
       daily_quota = EXCLUDED.daily_quota,
       target_met = EXCLUDED.target_met,
       points_awarded = public.tikrar_daily_activity.points_awarded + $9,
       updated_at = now()`,
    [userId, todayKey, clicks, stepsStart, stepsNow, dailyQuota, targetMet, prevPoints + pointsAwarded, pointsAwarded]
  );

  if (justMetTarget) {
    streak = await computeUserStreak(client, userId, input.target?.activeDaysPerWeek || 5, todayKey);
    if (streak > 0 && streak % TIKRAR_POINTS.streakBonusEvery === 0) {
      pointsAwarded += TIKRAR_POINTS.streakBonus;
      await client.query(
        `UPDATE public.tikrar_daily_activity SET points_awarded = points_awarded + $3
         WHERE user_id = $1 AND activity_date = $2::date`,
        [userId, todayKey, TIKRAR_POINTS.streakBonus]
      );
    }
  }

  if (pointsAwarded > 0) {
    await client.query(`UPDATE public.users SET points = COALESCE(points, 0) + $1, updated_at = now() WHERE id = $2`, [
      pointsAwarded,
      userId,
    ]);
  }

  return { pointsAwarded, targetMet, justMetTarget, streak, stepsToday, dailyQuota, clicks };
}

/** Ringkasan Tikrar untuk satu thalibah: target, jadwal, hari ini, streak, halaman terbuka, langkah per halaman */
export async function buildTikrarSummary(userId: string) {
  const todayKey = toDateKeyWIB();
  const target = await loadActiveTarget(pool, userId);
  const { cleared, quizPassed, tasmiPassed } = await loadClearedPages(pool, userId);

  const [
    { rows: progressRows },
    { rows: activityRows },
    { rows: userRows },
    { rows: quizRows },
    { rows: targetHistory },
    { rows: priorRows },
    { rows: pastTargetRows },
    { rows: scheduleRows },
  ] = await Promise.all([
    pool.query(
      `SELECT page_number, juz, prep_listen_count, prep_translation_done, blocks, meta_counts, updated_at
       FROM public.tikrar_user_progress WHERE user_id = $1 ORDER BY updated_at DESC`,
      [userId]
    ),
    pool.query(
      `SELECT to_char(activity_date, 'YYYY-MM-DD') AS date, clicks, steps_start, steps_now, daily_quota, target_met, points_awarded
       FROM public.tikrar_daily_activity
       WHERE user_id = $1 AND activity_date >= $2::date
       ORDER BY activity_date DESC`,
      [userId, addCalendarDays(todayKey, -400)]
    ),
    pool.query(`SELECT points FROM public.users WHERE id = $1`, [userId]),
    pool.query(
      `SELECT page_number, juz, score, correct_answers, total_questions, passed, question_types, created_at
       FROM public.tikrar_page_quizzes
       WHERE user_id = $1 AND COALESCE(question_types->>'source', '') <> 'prior_hafalan'
       ORDER BY created_at DESC LIMIT 200`,
      [userId]
    ),
    pool.query(
      `SELECT COUNT(*)::int AS n,
              COUNT(*) FILTER (WHERE created_at >= now() - INTERVAL '30 days' AND NOT is_legacy)::int AS recent
       FROM public.tikrar_targets WHERE user_id = $1`,
      [userId]
    ),
    pool.query(
      `SELECT page_number, status, tested_by
       FROM public.tikrar_prior_hafalan WHERE user_id = $1 ORDER BY page_number ASC`,
      [userId]
    ),
    pool.query(
      `SELECT id, juz, start_page, end_page, to_char(start_date, 'YYYY-MM-DD') AS start_date,
              duration_months, pace_code, active_days_per_week, halaqah_id, is_active, is_legacy,
              created_at, ended_at
       FROM public.tikrar_targets
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 30`,
      [userId]
    ),
    pool.query(
      `SELECT juz,
              page_number::int AS page_number,
              block_number::int AS block_number,
              to_char(scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
              status
       FROM public.tikrar_user_schedules
       WHERE user_id = $1
       ORDER BY juz ASC, page_number ASC, block_number ASC`,
      [userId]
    ),
  ]);

  const stepsByPage: Record<number, number> = {};
  for (const r of progressRows) {
    const p = Number(r.page_number);
    stepsByPage[p] = countCompletedSteps(r, cleared.has(p));
  }
  cleared.forEach((p) => {
    if (stepsByPage[p] === undefined) stepsByPage[p] = STEPS_PER_PAGE;
  });

  const metDates = activityRows.filter((a) => a.target_met).map((a) => a.date);
  const activeDays = target?.activeDaysPerWeek || 5;
  const streak = computeTargetStreak(metDates, activeDays, todayKey);
  const today = activityRows.find((a) => a.date === todayKey) || null;
  const todayQuota = target ? getQuotaForDate(target.schedule, todayKey) : 1;

  let targetInfo = null;
  if (target) {
    let completedInTarget = 0;
    for (let p = target.startPage; p <= target.endPage; p++) completedInTarget += stepsByPage[p] || 0;
    const unlockedPage = computeUnlockedPage(target.startPage, target.endPage, cleared);
    const clearedInTarget = [];
    for (let p = target.startPage; p <= target.endPage; p++) if (cleared.has(p)) clearedInTarget.push(p);
    const todaySchedule = target.schedule.days.find((d) => d.date === todayKey) || null;
    const nextSchedule = target.schedule.days.find((d) => d.date >= todayKey) || null;
    let expected = 0;
    for (const d of target.schedule.days) {
      if (d.date > todayKey) break;
      expected = d.toStep;
    }
    targetInfo = {
      id: target.id,
      juz: target.juz,
      startPage: target.startPage,
      endPage: target.endPage,
      startDate: target.startDate,
      endDate: target.schedule.endDate,
      durationMonths: target.durationMonths,
      paceCode: target.paceCode,
      activeDaysPerWeek: target.activeDaysPerWeek,
      halaqahId: target.halaqahId,
      createdAt: target.createdAt,
      dailyQuota: target.schedule.dailyQuota,
      dailyQuotaMin: target.schedule.dailyQuotaMin,
      daysPerPage: target.schedule.daysPerPage,
      quotaToday: getQuotaForDate(target.schedule, todayKey),
      totalSteps: target.schedule.totalSteps,
      completedSteps: completedInTarget,
      expectedStepsToday: expected,
      unlockedPage,
      clearedPagesInTarget: clearedInTarget,
      todaySchedule,
      nextSchedule,
      // Target selalu boleh diubah; UI mengingatkan istiqomah bila sering berganti
      canChangeTarget: true,
      // Sudah lulus >=1 halaman pada target ini sejak target dibuat
      hasPassedPageInTarget: quizRows.some(
        (q) =>
          q.passed &&
          Number(q.page_number) >= target.startPage &&
          Number(q.page_number) <= target.endPage &&
          new Date(q.created_at).getTime() >= new Date(target.createdAt).getTime()
      ),
    };
  }

  const previousTargets: HistoricalTikrarTarget[] = pastTargetRows
    .filter((r) => r.id !== target?.id)
    .map((r) => {
      const sPage = Number(r.start_page);
      const ePage = Number(r.end_page);
      const sched = generateTikrarStepSchedule({
        juz: Number(r.juz),
        startPage: sPage,
        endPage: ePage,
        startDate: r.start_date,
        durationMonths: Number(r.duration_months),
        paceCode: r.pace_code as string | null,
        activeDaysPerWeek: Number(r.active_days_per_week),
      });
      let compSteps = 0;
      let clrCount = 0;
      for (let p = sPage; p <= ePage; p++) {
        compSteps += stepsByPage[p] || 0;
        if (cleared.has(p)) clrCount += 1;
      }
      return {
        id: r.id,
        juz: Number(r.juz),
        startPage: sPage,
        endPage: ePage,
        startDate: r.start_date,
        endDate: sched.endDate,
        durationMonths: Number(r.duration_months),
        paceCode: sched.paceCode,
        activeDaysPerWeek: Number(r.active_days_per_week),
        halaqahId: r.halaqah_id || null,
        createdAt: new Date(r.created_at).toISOString(),
        endedAt: r.ended_at ? new Date(r.ended_at).toISOString() : null,
        isLegacy: Boolean(r.is_legacy),
        totalSteps: sched.totalSteps,
        completedSteps: compSteps,
        clearedPagesCount: clrCount,
      };
    });

  const groupMap = new Map<number, SavedBlockScheduleGroup>();
  for (const r of scheduleRows) {
    const j = Number(r.juz);
    const p = Number(r.page_number);
    const b = Number(r.block_number);
    const d = String(r.scheduled_date || '');
    const st = String(r.status || 'pending');
    let grp = groupMap.get(j);
    if (!grp) {
      grp = {
        juz: j,
        startPage: p,
        endPage: p,
        firstDate: d,
        lastDate: d,
        totalBlocks: 0,
        completedBlocks: 0,
        items: [],
      };
      groupMap.set(j, grp);
    }
    if (p < grp.startPage) grp.startPage = p;
    if (p > grp.endPage) grp.endPage = p;
    if (d && (!grp.firstDate || d < grp.firstDate)) grp.firstDate = d;
    if (d && (!grp.lastDate || d > grp.lastDate)) grp.lastDate = d;
    grp.totalBlocks += 1;
    if (st === 'completed') grp.completedBlocks += 1;
    grp.items.push({
      pageNumber: p,
      blockNumber: b,
      scheduledDate: d,
      status: st,
    });
  }
  const savedBlockScheduleGroups: SavedBlockScheduleGroup[] = Array.from(groupMap.values()).sort(
    (a, b) => (b.lastDate || '').localeCompare(a.lastDate || '') || b.juz - a.juz
  );

  const priorByPage = new Map<number, { status: string; testedBy: string | null }>();
  for (const r of priorRows) {
    priorByPage.set(Number(r.page_number), {
      status: r.status,
      testedBy: r.tested_by || null,
    });
  }

  const latestQuizByPage = new Map<number, { score: number; correct: number; total: number; passed: boolean; createdAt: string }>();
  const attemptsByPage = new Map<number, number>();
  for (const q of quizRows) {
    const p = Number(q.page_number);
    attemptsByPage.set(p, (attemptsByPage.get(p) || 0) + 1);
    if (!latestQuizByPage.has(p)) {
      latestQuizByPage.set(p, {
        score: Number(q.score),
        correct: Number(q.correct_answers),
        total: Number(q.total_questions),
        passed: Boolean(q.passed),
        createdAt: new Date(q.created_at).toISOString(),
      });
    }
  }

  const memorizedForQuizSet = new Set<number>();
  for (const r of priorRows) memorizedForQuizSet.add(Number(r.page_number));
  for (const r of progressRows) {
    if (countCompletedSteps(r, false) >= MEMORIZED_STEP_COUNT) {
      memorizedForQuizSet.add(Number(r.page_number));
    }
  }

  const pendingQuizPages = Array.from(memorizedForQuizSet)
    .filter((p) => !quizPassed.has(p))
    .sort((a, b) => a - b)
    .map((p) => {
      const prior = priorByPage.get(p);
      const last = latestQuizByPage.get(p);
      return {
        page: p,
        juz: getJuzForPage(p),
        source: (prior ? 'prior' : 'progress') as 'prior' | 'progress',
        priorStatus: prior?.status || null,
        lastScore: last?.score ?? null,
        lastCorrect: last?.correct ?? null,
        lastTotal: last?.total ?? null,
        attempts: attemptsByPage.get(p) || 0,
      };
    });

  return {
    todayKey,
    target: targetInfo,
    previousTargets,
    savedBlockScheduleGroups,
    hasEverHadTarget: (targetHistory[0]?.n || 0) > 0 || savedBlockScheduleGroups.length > 0,
    // Jumlah target yang dibuat thalibah dalam 30 hari terakhir (untuk pengingat istiqomah)
    targetChangesLast30Days: Number(targetHistory[0]?.recent) || 0,
    points: Number(userRows[0]?.points) || 0,
    streak,
    today: today
      ? {
          clicks: Number(today.clicks) || 0,
          stepsToday: Math.max(0, Number(today.steps_now) - Number(today.steps_start)),
          dailyQuota: Number.isFinite(Number(today.daily_quota)) ? Number(today.daily_quota) : todayQuota,
          targetMet: Boolean(today.target_met),
        }
      : { clicks: 0, stepsToday: 0, dailyQuota: todayQuota, targetMet: false },
    activity: activityRows.slice(0, 60).map((a) => ({
      date: a.date,
      clicks: Number(a.clicks) || 0,
      targetMet: Boolean(a.target_met),
      stepsToday: Math.max(0, Number(a.steps_now) - Number(a.steps_start)),
    })),
    stepsByPage,
    quizPassedPages: Array.from(quizPassed).sort((a, b) => a - b),
    tasmiPassedPages: Array.from(tasmiPassed).sort((a, b) => a - b),
    priorMemorizedPages: Array.from(priorByPage.keys()).sort((a, b) => a - b),
    pendingQuizPages,
    recentQuizzes: quizRows.slice(0, 100).map((q) => ({
      page: Number(q.page_number),
      juz: Number(q.juz) || getJuzForPage(Number(q.page_number)),
      score: Number(q.score),
      correct: Number(q.correct_answers),
      total: Number(q.total_questions),
      passed: Boolean(q.passed),
      ...parseQuizBreakdown(q.question_types),
      createdAt: new Date(q.created_at).toISOString(),
    })),
    lastPracticedPage: progressRows[0] ? Number(progressRows[0].page_number) : null,
    // Progres halaman aktif target: bahan perkiraan klik target hari ini yang sama dengan heatmap grup
    unlockedPageProgress: targetInfo
      ? (() => {
          const r = progressRows.find((row) => Number(row.page_number) === targetInfo!.unlockedPage);
          return r
            ? {
                prep_listen_count: r.prep_listen_count,
                prep_translation_done: r.prep_translation_done,
                blocks: r.blocks,
                meta_counts: r.meta_counts,
              }
            : null;
        })()
      : null,
    lastPracticedJuz: progressRows[0] ? Number(progressRows[0].juz) || getJuzForPage(Number(progressRows[0].page_number)) : null,
  };
}

export type TikrarSummary = Awaited<ReturnType<typeof buildTikrarSummary>>;
