import { getJuzPageRange, toDateKeyWIB } from '@/lib/tikrar-schedule-generator';

export interface MufradatPaceOption {
  id: string;
  pagesPerWeek: number;
  title: string;
  subtitle: string;
  badge: string;
  description: string;
  estMonthsPerJuz: string;
}

export const MUFRADAT_PACE_OPTIONS: MufradatPaceOption[] = [
  {
    id: '1-halaman',
    pagesPerWeek: 1,
    title: '1 Halaman / Pekan',
    subtitle: '4 Halaman / Bulan • 1 Juz ± 5 Bulan',
    badge: 'Min. Standar',
    description: 'Santai & konsisten (cukup ~2–3 ayat per hari aktif). Cocok untuk pemula atau yang padat aktivitas.',
    estMonthsPerJuz: '5 Bulan',
  },
  {
    id: '2-halaman',
    pagesPerWeek: 2,
    title: '2 Halaman / Pekan',
    subtitle: '8 Halaman / Bulan • 1 Juz ± 2,5 Bulan',
    badge: 'Rekomendasi',
    description: 'Ritme ideal & seimbang (~1 halaman setiap 2–3 hari aktif). Kosakata meresap kuat tanpa terburu-buru.',
    estMonthsPerJuz: '2,5 Bulan',
  },
  {
    id: '3-halaman',
    pagesPerWeek: 3,
    title: '3 Halaman / Pekan',
    subtitle: '12 Halaman / Bulan • 1 Juz ± 7 Pekan',
    badge: 'Menengah',
    description: 'Progres stabil (~1 halaman setiap 1–2 hari aktif). Cocok untuk thalibah yang sudah rutin tilawah harian.',
    estMonthsPerJuz: '1,5 Bulan',
  },
  {
    id: '5-halaman',
    pagesPerWeek: 5,
    title: '5 Halaman / Pekan (¼ Juz)',
    subtitle: '20 Halaman / Bulan • 1 Juz ± 1 Bulan',
    badge: '1 Bulan / Juz',
    description: 'Target 1 halaman per hari aktif (5 hari/pekan). Menyelesaikan 1 Juz penuh dalam 4 pekan.',
    estMonthsPerJuz: '1 Bulan',
  },
  {
    id: '10-halaman',
    pagesPerWeek: 10,
    title: '10 Halaman / Pekan (½ Juz)',
    subtitle: '40 Halaman / Bulan • 1 Juz ± 2 Pekan',
    badge: 'Akselerasi',
    description: 'Target intensif 2 halaman per hari aktif. Cocok untuk program akselerasi atau murajaah mufradat.',
    estMonthsPerJuz: '2 Pekan',
  },
];

export interface MufradatScheduleDayItem {
  pageNumber: number;
  juz: number;
  dayIndexInPage: number;
  totalDaysForPage: number;
  portionLabel: string;
}

export interface MufradatScheduleDay {
  date: string;
  dayNumber: number;
  weekNumber: number;
  items: MufradatScheduleDayItem[];
}

export interface MufradatSchedulePlan {
  juz: number;
  startPage: number;
  endPage: number;
  totalPages: number;
  pagesPerWeek: number;
  activeDaysPerWeek: number;
  startDate: string;
  estimatedEndDate: string;
  totalActiveDays: number;
  totalWeeks: number;
  days: MufradatScheduleDay[];
}

function addDaysToKey(dateKey: string, daysToAdd: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + daysToAdd));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function normalizeMufradatRange(rawJuz: number, rawStartPage?: number, rawEndPage?: number) {
  const juz = Math.max(1, Math.min(30, Math.floor(Number(rawJuz) || 30)));
  const range = getJuzPageRange(juz);
  const startPage = Math.max(
    range.startPage,
    Math.min(range.endPage, Math.floor(Number(rawStartPage) || range.startPage))
  );
  const endPage = Math.max(
    startPage,
    Math.min(range.endPage, Math.floor(Number(rawEndPage) || range.endPage))
  );
  return { juz, startPage, endPage, juzStartPage: range.startPage, juzEndPage: range.endPage };
}

export function generateMufradatSchedule(params: {
  juz: number;
  startPage?: number;
  endPage?: number;
  startDate: string | Date;
  pagesPerWeek: number;
  activeDaysPerWeek: number;
}): MufradatSchedulePlan {
  const { juz, startPage, endPage } = normalizeMufradatRange(
    params.juz,
    params.startPage,
    params.endPage
  );
  const totalPages = Math.max(1, endPage - startPage + 1);
  const pagesPerWeek = Math.max(1, Math.min(20, Math.floor(Number(params.pagesPerWeek) || 2)));
  const activeDaysPerWeek = Math.max(1, Math.min(7, Math.floor(Number(params.activeDaysPerWeek) || 5)));
  const startDate = toDateKeyWIB(params.startDate || new Date());

  // Build list of pages [startPage..endPage]
  const pages: number[] = [];
  for (let p = startPage; p <= endPage; p++) {
    pages.push(p);
  }

  // Group pages by week (each week has `pagesPerWeek` pages across `activeDaysPerWeek` active days)
  const totalWeeks = Math.max(1, Math.ceil(totalPages / pagesPerWeek));
  const days: MufradatScheduleDay[] = [];
  let globalActiveDay = 0;

  for (let w = 0; w < totalWeeks; w++) {
    const weekNumber = w + 1;
    const weekPages = pages.slice(w * pagesPerWeek, (w + 1) * pagesPerWeek);
    if (weekPages.length === 0) break;

    const weekDaysCount =
      weekPages.length < pagesPerWeek
        ? Math.max(1, Math.ceil((weekPages.length / pagesPerWeek) * activeDaysPerWeek))
        : activeDaysPerWeek;

    // Distribute weekPages across weekDaysCount active days
    const dayBuckets: MufradatScheduleDayItem[][] = Array.from({ length: weekDaysCount }, () => []);

    if (weekPages.length <= weekDaysCount) {
      // Each page spans 1 or more active days
      const pageDayCounts: number[] = new Array(weekPages.length).fill(1);
      let remainingDays = weekDaysCount - weekPages.length;
      let idx = 0;
      while (remainingDays > 0) {
        pageDayCounts[idx % weekPages.length]++;
        idx++;
        remainingDays--;
      }

      let cursorDay = 0;
      for (let pi = 0; pi < weekPages.length; pi++) {
        const pNum = weekPages[pi];
        const span = pageDayCounts[pi];
        for (let s = 0; s < span; s++) {
          const portionLabel =
            span === 1
              ? 'Hafalan Kosakata & Kuis Halaman'
              : s === 0
              ? `Bagian 1/${span} • Hafalan Kosakata Ayat`
              : s === span - 1
              ? `Bagian ${s + 1}/${span} • Murojaah & Ujian Halaman`
              : `Bagian ${s + 1}/${span} • Lanjutan Kosakata Ayat`;
          dayBuckets[cursorDay].push({
            pageNumber: pNum,
            juz,
            dayIndexInPage: s + 1,
            totalDaysForPage: span,
            portionLabel,
          });
          cursorDay++;
        }
      }
    } else {
      // Multiple pages per active day
      for (let pi = 0; pi < weekPages.length; pi++) {
        const dayIdx = Math.min(weekDaysCount - 1, Math.floor((pi * weekDaysCount) / weekPages.length));
        dayBuckets[dayIdx].push({
          pageNumber: weekPages[pi],
          juz,
          dayIndexInPage: 1,
          totalDaysForPage: 1,
          portionLabel: 'Hafalan Kosakata & Kuis Halaman',
        });
      }
    }

    // Assign actual calendar dates inside week w (each week spans 7 calendar days starting at w * 7)
    for (let d = 0; d < weekDaysCount; d++) {
      if (dayBuckets[d].length === 0) continue;
      globalActiveDay++;
      const calendarOffset = w * 7 + d;
      const date = addDaysToKey(startDate, calendarOffset);
      days.push({
        date,
        dayNumber: globalActiveDay,
        weekNumber,
        items: dayBuckets[d],
      });
    }
  }

  const estimatedEndDate = days.length > 0 ? days[days.length - 1].date : startDate;

  return {
    juz,
    startPage,
    endPage,
    totalPages,
    pagesPerWeek,
    activeDaysPerWeek,
    startDate,
    estimatedEndDate,
    totalActiveDays: days.length,
    totalWeeks,
    days,
  };
}
