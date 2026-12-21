import type { DzikirSesi } from './types';

/**
 * Sesi Hi Dzikir (6 sesi lengkap sesuai spesifikasi T6).
 * Seluruh butir masih berstatus `draft` sehingga hanya terlihat oleh
 * admin/superadmin sampai dikurasi dan ditandatangani pemeriksa (T6).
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
    itemIds: [
      'istighfar-setelah-shalat',
      'dzikir-antas-salam',
      'dzikir-la-mania-lima-athayta',
      'dzikir-la-nabudu-illa-iyyah',
      'dzikir-tasbih',
      'dzikir-tahmid',
      'dzikir-takbir',
      'tahlil-wahdahu-la-syarikalah',
      'doa-ainni-ala-dzikrika',
      'ayat-kursi',
      ...AL_MUAWWIDZAT,
    ],
    ulang: {
      'tahlil-wahdahu-la-syarikalah': 1,
    },
  },
  {
    id: 'sebelum-tidur',
    judul: 'Dzikir Sebelum Tidur',
    waktu: 'Ketika berbaring hendak tidur malam',
    itemIds: [
      'ayat-kursi',
      'akhir-al-baqarah',
      'surah-al-kafirun',
      ...AL_MUAWWIDZAT,
      'dzikir-tasbih',
      'dzikir-tahmid',
      'dzikir-takbir',
      'doa-tidur-wadhatu-janbi',
      'doa-tidur-khalaqta-nafsi',
      'doa-tidur-qini-adzabak',
      'doa-tidur-rabbas-samawati',
      'doa-tidur-ath-amana-wa-saqana',
      'doa-alimal-ghaybi',
      'doa-tidur-bismikallahumma',
      'doa-tidur-aslamtu-nafsi',
    ],
    ulang: {
      ...ULANG_MUAWWIDZAT_3X,
      'dzikir-takbir': 34,
    },
    mutabaahActivityId: 'doa_tidur',
  },
  {
    id: 'bangun-tidur',
    judul: 'Dzikir Bangun Tidur',
    waktu: 'Saat terjaga dari tidur atau terbangun malam',
    itemIds: ['doa-bangun-tidur', 'dzikir-terbangun-malam'],
    mutabaahActivityId: 'bangun',
  },
  {
    id: 'mutlak',
    judul: 'Dzikir Mutlak',
    waktu: 'Dapat dibaca kapan saja sepanjang hari',
    itemIds: [
      'tasbih-wa-bihamdih-100',
      'dzikir-tasbih',
      'kalimatani-khafifatani',
      'empat-kalimat-dicintai-allah',
      'tasbih-azhim-wa-bihamdih',
      'hauqalah-kanzul-jannah',
      'tahlil-wahdahu-la-syarikalah',
      'dzikir-kalimat-mulia-arabiy',
      'istighfar-wa-atubu-ilaih-100',
      'istighfar-al-hayyul-qayyum',
      'shalawat-ibrahimiyah',
    ],
    ulang: {
      'dzikir-tasbih': 100,
      'tahlil-wahdahu-la-syarikalah': 100,
    },
  },
];
