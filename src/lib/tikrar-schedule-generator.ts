/**
 * Core schedule generator, consistency metrics & setoran gatekeeper for HI Tikrar (Fase 2–5).
 *
 * Implements `generateTikrarSchedule` from the `alur-sistem-tikrar` specification:
 * - Maps 15-line Madani Mushaf page range for Juz 1..30
 * - Splits each page into 4 logical blocks (1=A, 2=B, 3=C, 4=D)
 * - Allocates blocks strictly onto active weekdays (default 5 days/week: Mon-Fri),
 *   leaving weekends for murajaah, tolerance catch-up, and Live Zoom tasmi'
 */

export const JUZ_PAGES: readonly number[] = [
  1, 22, 42, 62, 82, 102, 122, 142, 162, 182, 202, 222, 242, 262, 282,
  302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582,
];

export const BLOCK_LETTERS: Record<number, 'A' | 'B' | 'C' | 'D'> = {
  1: 'A',
  2: 'B',
  3: 'C',
  4: 'D',
};

export const BLOCK_TM_LABELS: Record<number, string> = {
  1: 'TM 1 (A)',
  2: 'TM 2 (B)',
  3: 'TM 3 (C)',
  4: 'TM 4 (D)',
};

/** Semua peserta Hi Tikrar perempuan: sapaan & doa baku untuk pesan WhatsApp otomatis */
export const TIKRAR_WA_SALUTATION = 'Kak';
export const TIKRAR_WA_DOA_BARAKAH = 'Barakallahu fiiki';
export const TIKRAR_WA_DOA_JAZAK = 'Jazakillahu khairan';

export const TIKRAR_GRADE_LABELS: Record<string, string> = {
  mumtaz: 'Mumtaz',
  jayyid_jiddan: 'Jayyid Jiddan',
  perlu_perbaikan: 'Perlu Perbaikan Tajwid/Kelancaran',
};

/**
 * Pilihan akad Tikrar berpatokan HALAMAN:
 * - mode `week`: 1 halaman dibagi habis dalam N pekan (hari aktif pekan itu), halaman berikutnya selalu mulai Senin.
 * - mode `day`: porsi tetap per hari aktif (1, 1/2, 1/4, 1/8 halaman); halaman berikutnya mulai di hari aktif berikutnya.
 * Satu hari tidak pernah berisi dua halaman berbeda.
 */
export type TikrarPaceCode = 'w1' | 'w2' | 'w3' | 'w4' | 'd1' | 'd2' | 'd4' | 'd8';
export type TikrarPaceMode = 'week' | 'day';

export interface TikrarPaceOption {
  code: TikrarPaceCode;
  mode: TikrarPaceMode;
  /** mode week: jumlah pekan per halaman • mode day: jumlah hari aktif per halaman */
  unitsPerPage: number;
  /** Judul pilihan, mis. "1 Halaman / 2 Pekan" atau "1/4 Halaman / Hari" */
  label: string;
  /** Porsi harian ringkas, mis. "1/4 halaman per hari aktif" */
  portionLabel: string;
  badge: string;
  description: string;
  estimatedTimePerDay: string;
  /** Perkiraan bulan per 1 juz (20 hal, 5 hari aktif) — disimpan ke kolom lama `duration_months` */
  durationMonths: number;
  tikrarLevel: number;
  isRecommended?: boolean;
}

export const TIKRAR_PACE_OPTIONS: readonly TikrarPaceOption[] = [
  {
    code: 'w1',
    mode: 'week',
    unitsPerPage: 1,
    label: '1 Halaman / Pekan',
    portionLabel: '1 halaman dibagi habis dalam 1 pekan',
    badge: 'Per Pekan',
    description: 'Satu halaman dicicil sepanjang hari aktif satu pekan. Halaman berikutnya mulai Senin.',
    estimatedTimePerDay: '~15–25 mnt/hari',
    durationMonths: 5,
    tikrarLevel: 5,
  },
  {
    code: 'w2',
    mode: 'week',
    unitsPerPage: 2,
    label: '1 Halaman / 2 Pekan',
    portionLabel: '1 halaman dibagi habis dalam 2 pekan',
    badge: 'Per 2 Pekan',
    description: 'Satu halaman dicicil selama dua pekan. Halaman berikutnya mulai Senin pekan ketiga.',
    estimatedTimePerDay: '~8–12 mnt/hari',
    durationMonths: 9,
    tikrarLevel: 10,
  },
  {
    code: 'w3',
    mode: 'week',
    unitsPerPage: 3,
    label: '1 Halaman / 3 Pekan',
    portionLabel: '1 halaman dibagi habis dalam 3 pekan',
    badge: 'Per 3 Pekan',
    description: 'Porsi ringan: satu halaman dicicil selama tiga pekan.',
    estimatedTimePerDay: '~5–8 mnt/hari',
    durationMonths: 14,
    tikrarLevel: 15,
  },
  {
    code: 'w4',
    mode: 'week',
    unitsPerPage: 4,
    label: '1 Halaman / 4 Pekan',
    portionLabel: '1 halaman dibagi habis dalam 4 pekan',
    badge: 'Per 4 Pekan',
    description: 'Porsi paling ringan: satu halaman per bulan (4 pekan).',
    estimatedTimePerDay: '~3–5 mnt/hari',
    durationMonths: 18,
    tikrarLevel: 23,
  },
  {
    code: 'd1',
    mode: 'day',
    unitsPerPage: 1,
    label: '1 Halaman / Hari',
    portionLabel: '1 halaman per hari aktif',
    badge: 'Intensif',
    description: 'Satu halaman penuh (23 langkah) tuntas setiap hari aktif.',
    estimatedTimePerDay: '~1,5–2,5 jam/hari',
    durationMonths: 1,
    tikrarLevel: 1,
  },
  {
    code: 'd2',
    mode: 'day',
    unitsPerPage: 2,
    label: '1/2 Halaman / Hari',
    portionLabel: '1/2 halaman per hari aktif',
    badge: '⭐ Rekomendasi',
    description: 'Paling seimbang: satu halaman tuntas dalam 2 hari aktif.',
    estimatedTimePerDay: '~45–60 mnt/hari',
    durationMonths: 2,
    tikrarLevel: 2,
    isRecommended: true,
  },
  {
    code: 'd4',
    mode: 'day',
    unitsPerPage: 4,
    label: '1/4 Halaman / Hari',
    portionLabel: '1/4 halaman per hari aktif',
    badge: 'Santai',
    description: 'Satu halaman tuntas dalam 4 hari aktif.',
    estimatedTimePerDay: '~20–30 mnt/hari',
    durationMonths: 4,
    tikrarLevel: 4,
  },
  {
    code: 'd8',
    mode: 'day',
    unitsPerPage: 8,
    label: '1/8 Halaman / Hari',
    portionLabel: '1/8 halaman per hari aktif',
    badge: 'Ringan',
    description: 'Satu halaman tuntas dalam 8 hari aktif.',
    estimatedTimePerDay: '~10–15 mnt/hari',
    durationMonths: 7,
    tikrarLevel: 8,
  },
];

export const DEFAULT_TIKRAR_PACE_CODE: TikrarPaceCode = 'd2';

const AVG_DAYS_PER_MONTH = 30.44;

export function isTikrarPaceCode(value: unknown): value is TikrarPaceCode {
  return typeof value === 'string' && TIKRAR_PACE_OPTIONS.some((p) => p.code === value);
}

export function getTikrarPaceOption(code: TikrarPaceCode | string | null | undefined): TikrarPaceOption {
  return (
    TIKRAR_PACE_OPTIONS.find((p) => p.code === code) ||
    TIKRAR_PACE_OPTIONS.find((p) => p.code === DEFAULT_TIKRAR_PACE_CODE)!
  );
}

/** Jumlah hari aktif yang dipakai untuk menuntaskan 1 halaman */
export function getDaysPerPage(code: TikrarPaceCode, activeDaysPerWeek: number): number {
  const opt = getTikrarPaceOption(code);
  const adw = Math.max(1, Math.min(7, Math.floor(activeDaysPerWeek || 5)));
  return opt.mode === 'week' ? opt.unitsPerPage * adw : opt.unitsPerPage;
}

/** Estimasi pekan & bulan untuk sejumlah halaman */
export function estimatePaceDuration(
  code: TikrarPaceCode,
  pages: number,
  activeDaysPerWeek: number
): { weeks: number; months: number; activeDays: number } {
  const opt = getTikrarPaceOption(code);
  const adw = Math.max(1, Math.min(7, Math.floor(activeDaysPerWeek || 5)));
  const n = Math.max(1, Math.floor(pages || 1));
  const weeks = opt.mode === 'week' ? n * opt.unitsPerPage : (n * opt.unitsPerPage) / adw;
  return { weeks, months: (weeks * 7) / AVG_DAYS_PER_MONTH, activeDays: n * getDaysPerPage(code, adw) };
}

/**
 * Akad lama (1 Juz per N bulan) dipetakan ke pilihan baru dengan estimasi bulan per juz terdekat
 * (1 juz = 20 halaman, 5 hari aktif per pekan).
 */
export function mapLegacyDurationToPaceCode(durationMonths: number): TikrarPaceCode {
  const m = Number(durationMonths);
  if (!Number.isFinite(m) || m <= 0) return DEFAULT_TIKRAR_PACE_CODE;
  let best = TIKRAR_PACE_OPTIONS[0];
  let bestDiff = Infinity;
  for (const opt of TIKRAR_PACE_OPTIONS) {
    const diff = Math.abs(estimatePaceDuration(opt.code, 20, 5).months - m);
    if (diff < bestDiff) {
      best = opt;
      bestDiff = diff;
    }
  }
  return best.code;
}

export function resolveTikrarPaceCode(paceCode: unknown, durationMonths?: number | null): TikrarPaceCode {
  if (isTikrarPaceCode(paceCode)) return paceCode;
  return mapLegacyDurationToPaceCode(Number(durationMonths));
}

/** Bagi `total` langkah ke `parts` hari; hari awal mendapat sisa lebih dulu (mis. 23/5 → 5,5,5,4,4) */
export function splitStepsAcrossDays(total: number, parts: number): number[] {
  const n = Math.max(1, Math.floor(parts));
  const base = Math.floor(total / n);
  const extra = total % n;
  return Array.from({ length: n }, (_, i) => base + (i < extra ? 1 : 0));
}

export function formatMonthsID(months: number): string {
  return months.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

/** Teks estimasi waktu per halaman, mis. "1 Pekan (5 Hari Aktif) / Halaman" */
export function formatPacePerPage(code: TikrarPaceCode, activeDaysPerWeek: number): string {
  const opt = getTikrarPaceOption(code);
  const days = getDaysPerPage(code, activeDaysPerWeek);
  if (opt.mode === 'week') return `${opt.unitsPerPage} Pekan (${days} Hari Aktif) / Halaman`;
  return days === 1 ? '1 Hari Aktif / Halaman' : `${days} Hari Aktif / Halaman`;
}

export function getJuzPageRange(juzInput: number): {
  juz: number;
  startPage: number;
  endPage: number;
  totalPages: number;
} {
  const juz = Math.max(1, Math.min(30, Math.floor(Number(juzInput) || 30)));
  const startPage = JUZ_PAGES[juz - 1] || 582;
  const endPage = juz < 30 ? (JUZ_PAGES[juz] || 605) - 1 : 604;
  return {
    juz,
    startPage,
    endPage,
    totalPages: endPage - startPage + 1,
  };
}

export function getJuzForPage(pageInput: number): number {
  const p = Math.max(1, Math.min(604, Math.floor(Number(pageInput) || 1)));
  let juz = 1;
  for (let i = 0; i < JUZ_PAGES.length; i++) {
    if (JUZ_PAGES[i] <= p) juz = i + 1;
    else break;
  }
  return juz;
}

/** Format Date to YYYY-MM-DD in Asia/Jakarta (WIB) or local calendar safely */
export function toDateKeyWIB(input: Date | string = new Date()): string {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim();
  }
  const d = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);
  const y = parts.find((p) => p.type === 'year')?.value || '2026';
  const m = parts.find((p) => p.type === 'month')?.value || '01';
  const day = parts.find((p) => p.type === 'day')?.value || '01';
  return `${y}-${m}-${day}`;
}

/** Current hour (0..23) in Asia/Jakarta (WIB) */
export function getHourWIB(input: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(input);
  const h = parseInt(parts.find((p) => p.type === 'hour')?.value || '6', 10);
  return Number.isNaN(h) ? 6 : h % 24;
}

export function parseDateKeyUTC(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0));
}

export function formatDateKeyUTC(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addCalendarDays(dateKey: string, deltaDays: number): string {
  const d = parseDateKeyUTC(dateKey);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return formatDateKeyUTC(d);
}

export const DAY_NAMES_ID = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;

export function formatDateID(
  dateKey: string,
  opts?: { withDay?: boolean; withYear?: boolean; shortYear?: boolean }
): string {
  const d = parseDateKeyUTC(dateKey);
  const withDay = opts?.withDay ?? true;
  const withYear = opts?.withYear ?? true;
  const shortYear = opts?.shortYear ?? true;

  const dateFormatted = d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: shortYear ? "2-digit" : "numeric" } : {}),
    timeZone: "UTC",
  });

  if (withDay) {
    const dayName = DAY_NAMES_ID[d.getUTCDay()];
    return `${dayName}, ${dateFormatted}`;
  }
  return dateFormatted;
}

/** 0 = Sunday, 1 = Monday, ..., 6 = Saturday */
export function getDayOfWeekFromKey(dateKey: string): number {
  return parseDateKeyUTC(dateKey).getUTCDay();
}

export function isActiveStudyDay(dateKey: string, activeDaysPerWeek = 5): boolean {
  const dow = getDayOfWeekFromKey(dateKey); // 0=Sun..6=Sat
  const clamped = Math.max(1, Math.min(7, Math.floor(activeDaysPerWeek || 5)));
  if (clamped >= 7) return true;
  if (clamped === 6) return dow >= 1 && dow <= 6; // Mon-Sat
  // For 1..5 active days/week, map to Monday (1) .. Friday (clamped)
  return dow >= 1 && dow <= clamped;
}

export interface GeneratedScheduleBlock {
  juz: number;
  page_number: number;
  block_number: 1 | 2 | 3 | 4;
  block_letter: 'A' | 'B' | 'C' | 'D';
  scheduled_date: string; // YYYY-MM-DD
  active_day_index: number; // 1-based active study day
  week_number: number; // 1-based study week
}

export interface GeneratedScheduleResult {
  juz: number;
  startPage: number;
  endPage: number;
  totalPages: number;
  totalBlocks: number;
  durationMonths: number;
  activeDaysPerWeek: number;
  startDate: string;
  estimatedEndDate: string;
  totalActiveDays: number;
  items: GeneratedScheduleBlock[];
}

function getBlocksForDaySlot(durationMonths: number, slotInWeek: number): number {
  const m = Math.max(1, Math.min(24, Math.floor(durationMonths || 2)));
  if (m === 1) return 4; // 1 halaman (4 blok) / hari
  if (m === 2) return 2; // 1/2 halaman (2 blok) / hari
  if (m === 3) {
    // 7 blok per 5 hari aktif (~3 bulan untuk 80 blok): Senin 2, Selasa 1, Rabu 2, Kamis 1, Jumat 1
    const pattern = [2, 1, 2, 1, 1, 1, 1];
    return pattern[slotInWeek % pattern.length];
  }
  return 1; // >=4 bulan: minimal 1 blok per slot jadwal blok
}

export function generateTikrarSchedule(params: {
  juz: number;
  durationMonths?: number;
  activeDaysPerWeek?: number;
  startDate?: Date | string;
  startFromPage?: number;
}): GeneratedScheduleResult {
  const { juz, startPage, endPage } = getJuzPageRange(params.juz);
  const durationMonths = Math.max(1, Math.min(24, Math.floor(Number(params.durationMonths) || 2)));
  const activeDaysPerWeek = Math.max(1, Math.min(7, Math.floor(Number(params.activeDaysPerWeek) || 5)));
  const startDateKey = toDateKeyWIB(params.startDate || new Date());

  const effectiveStartPage =
    params.startFromPage && params.startFromPage >= startPage && params.startFromPage <= endPage
      ? Math.floor(params.startFromPage)
      : startPage;

  // Build ordered queue of all blocks in this Juz starting from effectiveStartPage
  const queue: { page_number: number; block_number: 1 | 2 | 3 | 4 }[] = [];
  for (let p = effectiveStartPage; p <= endPage; p++) {
    for (const b of [1, 2, 3, 4] as const) {
      queue.push({ page_number: p, block_number: b });
    }
  }

  const items: GeneratedScheduleBlock[] = [];
  let cursorDate = startDateKey;
  let queueIdx = 0;
  let activeDayIndex = 0;
  let slotInWeek = 0;

  while (queueIdx < queue.length) {
    if (isActiveStudyDay(cursorDate, activeDaysPerWeek)) {
      activeDayIndex += 1;
      const weekNumber = Math.ceil(activeDayIndex / activeDaysPerWeek);
      const quotaToday = getBlocksForDaySlot(durationMonths, slotInWeek);

      for (let k = 0; k < quotaToday && queueIdx < queue.length; k++) {
        const nextBlock = queue[queueIdx++];
        items.push({
          juz,
          page_number: nextBlock.page_number,
          block_number: nextBlock.block_number,
          block_letter: BLOCK_LETTERS[nextBlock.block_number],
          scheduled_date: cursorDate,
          active_day_index: activeDayIndex,
          week_number: weekNumber,
        });
      }

      slotInWeek = (slotInWeek + 1) % activeDaysPerWeek;
    }

    if (queueIdx < queue.length) {
      cursorDate = addCalendarDays(cursorDate, 1);
    }
  }

  return {
    juz,
    startPage: effectiveStartPage,
    endPage,
    totalPages: endPage - effectiveStartPage + 1,
    totalBlocks: queue.length,
    durationMonths,
    activeDaysPerWeek,
    startDate: items[0]?.scheduled_date || startDateKey,
    estimatedEndDate: items[items.length - 1]?.scheduled_date || startDateKey,
    totalActiveDays: activeDayIndex,
    items,
  };
}

/** Compute Monday..Sunday week range and active streak (weekend-tolerant for Sab/Ahd) */
export function computeTikrarStreakAndWeekly(
  completedDateKeys: Iterable<string>,
  referenceDateKey: string = toDateKeyWIB()
): {
  weeklyActiveDays: number;
  streak: number;
  weekStartKey: string;
  weekEndKey: string;
  last30DateKeys: string[];
} {
  const normalizedSet = new Set<string>();
  for (const raw of completedDateKeys) {
    if (!raw) continue;
    normalizedSet.add(toDateKeyWIB(raw));
  }

  // Monday of current week
  const dow = getDayOfWeekFromKey(referenceDateKey); // 0=Sun..6=Sat
  const offsetToMonday = dow === 0 ? -6 : 1 - dow;
  const weekStartKey = addCalendarDays(referenceDateKey, offsetToMonday);
  const weekEndKey = addCalendarDays(weekStartKey, 6);

  let weeklyActiveDays = 0;
  for (let i = 0; i < 7; i++) {
    const dk = addCalendarDays(weekStartKey, i);
    if (normalizedSet.has(dk)) weeklyActiveDays += 1;
  }

  // Active streak: walk backwards from referenceDateKey.
  // - If today is not yet logged, allow starting from yesterday (or Friday if today is Sun/Mon) without zeroing an ongoing streak.
  // - Saturdays (6) & Sundays (0) without logs do not break weekday streaks; if logged on weekend, they count as bonus streak days!
  let streak = 0;
  let cursor = referenceDateKey;
  let graceUsed = false;

  for (let guard = 0; guard < 400; guard++) {
    const hasLog = normalizedSet.has(cursor);
    const cDow = getDayOfWeekFromKey(cursor);
    const isWeekend = cDow === 0 || cDow === 6;

    if (hasLog) {
      streak += 1;
      graceUsed = true;
    } else if (isWeekend) {
      // Weekend tolerance: skip without breaking streak
    } else if (!graceUsed && cursor === referenceDateKey) {
      // Today hasn't been submitted yet; check yesterday/previous active day
      graceUsed = true;
    } else {
      break;
    }
    cursor = addCalendarDays(cursor, -1);
  }

  const last30DateKeys: string[] = [];
  for (let i = 29; i >= 0; i--) {
    last30DateKeys.push(addCalendarDays(referenceDateKey, -i));
  }

  return {
    weeklyActiveDays,
    streak,
    weekStartKey,
    weekEndKey,
    last30DateKeys,
  };
}

export interface SubmissionGateRecord {
  page_number: number | string;
  blocks_range?: string | null;
  status?: string | null;
}

/**
 * Fase 5 Gatekeeper: Check whether a Mushaf page has passed Live Zoom tasmi'
 * (`blok_1_4` passed, OR both `blok_1_2` and `blok_3_4` passed, OR legacy `page_exams.passed`).
 */
export function isPageSubmissionCleared(
  pageNumber: number,
  submissions: SubmissionGateRecord[] = [],
  passedExamPages?: Set<number>
): boolean {
  if (passedExamPages?.has(pageNumber)) return true;

  let passedFirstHalf = false;
  let passedSecondHalf = false;

  for (const s of submissions) {
    if (Number(s?.page_number) !== pageNumber) continue;
    if (s?.status !== 'passed') continue;
    const range = s?.blocks_range || 'blok_1_2';
    if (range === 'blok_1_4') return true;
    if (range === 'blok_1_2') passedFirstHalf = true;
    if (range === 'blok_3_4') passedSecondHalf = true;
  }

  return passedFirstHalf && passedSecondHalf;
}

/**
 * Fase 5 Gatekeeper: Determine the maximum unlocked page inside `juz` (`startPage .. endPage`).
 * A learner cannot jump to page `P + 1` until page `P` has passed Live Zoom tasmi'.
 */
export function computeMaxUnlockedPageInJuz(
  juzInput: number,
  submissions: SubmissionGateRecord[] = [],
  passedExamPages?: Set<number>,
  startFromPage?: number
): number {
  const { startPage, endPage } = getJuzPageRange(juzInput);
  const baseStart =
    startFromPage && startFromPage >= startPage && startFromPage <= endPage
      ? startFromPage
      : startPage;
  for (let p = baseStart; p <= endPage; p++) {
    if (!isPageSubmissionCleared(p, submissions, passedExamPages)) {
      return p;
    }
  }
  return endPage;
}
