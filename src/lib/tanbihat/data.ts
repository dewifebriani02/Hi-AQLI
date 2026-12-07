import { PERTEMUAN_1_PART_1 } from './pertemuan-1-part1';
import { PERTEMUAN_1_PART_2 } from './pertemuan-1-part2';
import type { TanbihatSegment, TanbihatUpcomingMeeting } from './types';

export interface TanbihatMeeting {
  number: number;
  title: string;
  speaker: string;
  summary: string;
  segments: TanbihatSegment[];
}

export const TANBIHAT_MEETINGS: TanbihatMeeting[] = [
  {
    number: 1,
    title: 'Pengantar Husnul Ada’ & Tujuh Poin Latihan',
    speaker: 'Ustadz Miftahul Khair',
    summary:
      'Pengantar makna ada’ tilawah, peran tadabbur, perbedaan tahqiq dan nabr (wazan), larangan menekan tanwin, kejelasan batas antarkata, kadar sukun & tasydid, serta praktik alladzina vs alladzi.',
    segments: [...PERTEMUAN_1_PART_1, ...PERTEMUAN_1_PART_2],
  },
];

export const TANBIHAT_UPCOMING_MEETINGS: TanbihatUpcomingMeeting[] = [
  {
    meeting_number: 2,
    title: 'Pertemuan 2 • Lanjutan Poin-Poin Ringkasan Tanbihat fil Ada’',
    summary: 'Modul pertemuan kedua akan dibuka dengan format materi singkat dan soal bergantian setelah transkrip pertemuan tersedia.',
  },
  {
    meeting_number: 3,
    title: 'Pertemuan 3 & Seterusnya • Modul Bertahap per Pertemuan',
    summary: 'Setiap pertemuan daurah disusun menjadi satu modul mandiri agar peserta belajar sedikit demi sedikit lalu langsung menguji pemahaman.',
  },
];
