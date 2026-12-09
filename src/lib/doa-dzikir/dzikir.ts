import type { DzikirSesi } from './types';

/**
 * Sesi Hi Dzikir. Seed pengembangan: butir masih berstatus draft sehingga
 * hanya terlihat oleh admin sampai dikurasi dan direview.
 *
 * Sesi Pagi dan Petang memakai daftar butir yang sama; sesi Petang memakai
 * `penggalanPetang` bila butir memilikinya.
 */
const AL_MUAWWIDZAT = ['surah-al-ikhlas', 'surah-al-falaq', 'surah-an-nas'];

export const DZIKIR_SESI: DzikirSesi[] = [
  {
    id: 'pagi',
    judul: 'Dzikir Pagi',
    waktu: 'Setelah Subuh hingga matahari meninggi',
    itemIds: AL_MUAWWIDZAT,
    ulang: { 'surah-al-ikhlas': 3, 'surah-al-falaq': 3, 'surah-an-nas': 3 },
    varian: 'pagi',
    mutabaahActivityId: 'dzikir_pagi',
  },
  {
    id: 'petang',
    judul: 'Dzikir Petang',
    waktu: 'Setelah Ashar hingga Maghrib',
    itemIds: AL_MUAWWIDZAT,
    ulang: { 'surah-al-ikhlas': 3, 'surah-al-falaq': 3, 'surah-an-nas': 3 },
    varian: 'petang',
    mutabaahActivityId: 'dzikir_petang',
  },
  {
    id: 'setelah-shalat',
    judul: 'Dzikir Setelah Shalat Fardhu',
    waktu: 'Setelah salam shalat fardhu',
    itemIds: AL_MUAWWIDZAT,
  },
];
