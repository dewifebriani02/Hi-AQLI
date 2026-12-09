import type { DoaKategori } from './types';

/**
 * Kategori Hi Doa. Seed pengembangan: butir masih berstatus draft sehingga
 * hanya terlihat oleh admin sampai dikurasi dan direview.
 */
export const DOA_KATEGORI: DoaKategori[] = [
  {
    id: 'tidur-bangun',
    judul: 'Tidur & Bangun',
    ikon: 'Moon',
    itemIds: ['surah-al-ikhlas', 'surah-al-falaq', 'surah-an-nas'],
  },
  {
    id: 'doa-quran',
    judul: "Doa dari Al-Qur'an",
    ikon: 'BookOpen',
    itemIds: ['doa-kebaikan-dunia-akhirat', 'doa-keteguhan-hati'],
  },
];
