import { PERTEMUAN_1_PART_1 } from './pertemuan-1-part1';
import { PERTEMUAN_1_PART_2 } from './pertemuan-1-part2';
import type { TanbihatSegment, TanbihatUpcomingMeeting } from './types';

export interface TanbihatMeeting {
  number: number;
  title: string;
  arabicTitle: string;
  author: string;
  summary: string;
  chapters: string[];
  segments: TanbihatSegment[];
}

export const TANBIHAT_MEETINGS: TanbihatMeeting[] = [
  {
    number: 1,
    title: 'Fondasi Husnul Adā’, Tadabbur & Tujuh Kaidah Penempatan Wazan',
    arabicTitle: 'تَنْبِيهَاتٌ فِي الْأَدَاءِ — الْوَحْدَةُ الْأُولَىٰ',
    author: 'Manhaj Syaikh Ibrahim Al-Akhdar & Syaikh Abdullah bin Jarallah',
    summary:
      'Membahas hakikat husnul adā’ dan kemurnian lahjah Arabiyyah, keselarasan tadabbur dengan uslūb ayat, perbedaan tahqīq dan nabr (wazan), dua bentuk ikhtilās, larangan menekan tanwin, kejelasan batas antarkata, kadar sukun & tasydid, serta perbandingan الَّذِينَ dan الَّذِي.',
    chapters: [
      'Bab 1 • Hakikat Husnul Adā’ & Fondasi Tilawah',
      'Bab 2 • Tadabbur, Makna Ayat & Uslūb Kalimat',
      'Bab 3 • Pilar Manhaj Adā’, Tahqīq & Nabr',
      'Bab 4 • Ikhtilās, Kata Berakhir Sukun & Tanwin',
      'Bab 5 • Kejelasan Batas Antarkata & Kadar Sukun',
      'Bab 6 • Kadar Tasydid & Perbandingan الَّذِينَ vs الَّذِي',
    ],
    segments: [...PERTEMUAN_1_PART_1, ...PERTEMUAN_1_PART_2],
  },
];

export const TANBIHAT_UPCOMING_MEETINGS: TanbihatUpcomingMeeting[] = [
  {
    meeting_number: 2,
    title: 'Modul 2 • Lanjutan Kaidah Wazan & Kesempurnaan Adā’ Kalimat',
    summary:
      'Pembahasan lanjutan kaidah-kaidah penyempurnaan pelafalan kata dan keselarasan timbangan harakat dalam Al-Qur’an dengan format belajar-soal bergantian.',
  },
  {
    meeting_number: 3,
    title: 'Modul 3 & Seterusnya • Rangkaian Seratus Kaidah Tanbīhāt fil Adā’',
    summary:
      'Setiap bagian kitab disusun bertahap menjadi satu modul mandiri berisi lembaran syarah singkat dan latihan soal pemahaman tanpa melihat materi.',
  },
];
