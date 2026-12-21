import type { DzikirSesi } from './types';

/**
 * Sesi Hi Dzikir. Seluruh butir masih berstatus `draft` sehingga hanya terlihat
 * oleh admin/superadmin sampai dikurasi dan ditandatangani pemeriksa (T6).
 *
 * Sesi Pagi dan Petang memuat butir bersama (dengan `penggalanPetang` otomatis
 * dipakai pada sesi Petang bila ada), ditambah butir khusus Pagi atau khusus Petang
 * sesuai dalil shahih menurut kriteria Syaikh Al-Albani.
 */
const AL_MUAWWIDZAT = ['surah-al-ikhlas', 'surah-al-falaq', 'surah-an-nas'];

const PAGI_PETANG_INTI = [
  'ayat-kursi',
  ...AL_MUAWWIDZAT,
  'dzikir-pagi-petang-mulk',
  'dzikir-bika-ashbahna',
  'sayyidul-istighfar',
  'doa-afiyah-pagi-petang',
  'doa-alimal-ghaybi',
  'dzikir-bismillahilladzi-la-yadhurru',
];

const ULANG_MUAWWIDZAT_3X = {
  'surah-al-ikhlas': 3,
  'surah-al-falaq': 3,
  'surah-an-nas': 3,
};

export const DZIKIR_SESI: DzikirSesi[] = [
  {
    id: 'pagi',
    judul: 'Dzikir Pagi',
    waktu: 'Setelah Subuh hingga matahari meninggi',
    itemIds: [
      ...PAGI_PETANG_INTI,
      'dzikir-fitrah-islam',
      'tasbih-wa-bihamdih-100',
      'tahlil-wahdahu-la-syarikalah',
      'tasbih-adada-khalqih',
      'doa-ilmu-rezeki-amal-pagi',
      'istighfar-wa-atubu-ilaih-100',
    ],
    ulang: ULANG_MUAWWIDZAT_3X,
    varian: 'pagi',
    mutabaahActivityId: 'dzikir_pagi',
  },
  {
    id: 'petang',
    judul: 'Dzikir Petang',
    waktu: 'Setelah Ashar hingga Maghrib',
    itemIds: [
      ...PAGI_PETANG_INTI,
      'tasbih-wa-bihamdih-100',
      'tahlil-wahdahu-la-syarikalah',
      'audzu-bikalimatillah-petang',
    ],
    ulang: ULANG_MUAWWIDZAT_3X,
    varian: 'petang',
    mutabaahActivityId: 'dzikir_petang',
  },
  {
    id: 'setelah-shalat',
    judul: 'Dzikir Setelah Shalat Fardhu',
    waktu: 'Setelah salam shalat fardhu',
    itemIds: ['ayat-kursi', ...AL_MUAWWIDZAT],
  },
];
