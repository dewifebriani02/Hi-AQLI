import type { DoaKategori } from './types';

/**
 * Kategori Hi Doa. Seluruh butir masih berstatus draft sehingga hanya terlihat
 * oleh admin/superadmin sampai dikurasi dan direview (T6).
 */
export const DOA_KATEGORI: DoaKategori[] = [
  {
    id: 'tidur-bangun',
    judul: 'Tidur & Bangun',
    ikon: 'Moon',
    itemIds: [
      'doa-tidur-bismikallahumma',
      'doa-tidur-wadhatu-janbi',
      'doa-tidur-khalaqta-nafsi',
      'doa-tidur-qini-adzabak',
      'doa-tidur-rabbas-samawati',
      'doa-tidur-ath-amana-wa-saqana',
      'doa-tidur-aslamtu-nafsi',
      'doa-bangun-tidur',
      'dzikir-terbangun-malam',
      'surah-al-ikhlas',
      'surah-al-falaq',
      'surah-an-nas',
    ],
  },
  {
    id: 'doa-quran',
    judul: "Doa dari Al-Qur'an",
    ikon: 'BookOpen',
    itemIds: ['doa-kebaikan-dunia-akhirat', 'doa-keteguhan-hati', 'akhir-al-baqarah'],
  },
];
