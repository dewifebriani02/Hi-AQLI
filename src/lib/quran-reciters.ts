export type ReciterProvider = "mp3quran" | "everyayah" | "quran_api";

export type ReciterCategory =
  | "nabawi"
  | "haram"
  | "saudi"
  | "yaman_teluk"
  | "kuwait"
  | "syam"
  | "mesir";

export interface Reciter {
  id: number;
  name: string;
  /** Tanda utama huruf kapital untuk SEMUA Qari (mis. IMAM MASJID NABAWI, IMAM MASJIDIL HARAM, QARI SAUDI, QARI MESIR, dll.) */
  originTag: string;
  /** Tanda ringkas untuk tombol/dropdown aktif (mis. Imam Masjid Nabawi • Syathibiyyah) */
  shortTag: string;
  /** Detail posisi Imam / Masjid / Kota untuk SEMUA Qari */
  imamLabel: string;
  /** Tanda Riwayat & Thariq / Jalur Qira'ah untuk SEMUA Qari */
  qiraahPath: string;
  /** Keterangan gaya & tempo bacaan (Murattal, Tahqiq, Tadwir, Hadr, Muallim, Mujawwad) untuk SEMUA Qari */
  adaNote: string;
  /** Ringkasan lengkap satu baris untuk kompatibilitas seluruh komponen */
  style: string;
  /** Kategori untuk pewarnaan badge visual */
  category: ReciterCategory;
  /** Penanda Qari Mesir */
  isEgyptian?: boolean;
  /** Penanda Qari rekomendasi jalur/sanad Syaikhul Qurra' Masjid Nabawi (Syaikh Ibrahim Al-Akhdar & murid-murid beliau) */
  isRecommendedNabawiLineage?: boolean;
  /** Penanda tempo lambat Mujawwad */
  isSlowMujawwad?: boolean;
  provider?: ReciterProvider;
  everyAyahFolder?: string;
  mp3QuranServer?: string;
  mp3QuranTimingReadId?: number;
  tikrarFeatured?: boolean;
  tikrarDescription?: string;
}

/**
 * Default Qari utama (murni Jalur Syathibiyyah) sekaligus Fallback utama seluruh aplikasi Hi Aqli:
 * Syaikh Ibrahim Al-Akhdar (Syaikhul Qurra' & Imam Masjid Nabawi — Mushaf Murattal Madinah,
 * Riwayat Hafs 'an 'Ashim min Thariq Asy-Syathibiyyah).
 */
export const DEFAULT_RECITER_ID = 21001;
export const FALLBACK_RECITER_ID = 21001;
export const FALLBACK_EVERYAYAH_FOLDER = "Ibrahim_Akhdar_32kbps";
export const FALLBACK_MP3QURAN_SERVER = "https://cdn.mp3quran.net/audio/ibrahim-akhdar/r1/";

/**
 * Kunci migrasi versi default qari agar perangkat yang masih menyimpan default lama
 * berpindah satu kali ke Syaikh Ibrahim Al-Akhdar (Jalur Syathibiyyah - 21001),
 * tanpa menimpa pilihan manual pengguna setelahnya.
 */
const RECITER_DEFAULT_VERSION_KEY = "aqli_reciter_default_v";
const CURRENT_RECITER_DEFAULT_VERSION = "ibrahim_akhdar_21001_v1";

export const RECITERS: Reciter[] = [
  // =========================================================================
  // 1. IMAM MASJID NABAWI & MASJID QUBA MADINAH (11 QARI)
  // =========================================================================
  {
    id: 21001,
    name: "Syaikh Ibrahim Al-Akhdar ★",
    originTag: "IMAM MASJID NABAWI",
    shortTag: "Imam Masjid Nabawi • Syathibiyyah",
    imamLabel: "Syaikhul Qurra' Masjid Nabawi, Madinah",
    isRecommendedNabawiLineage: true,
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tahqiq • Mushaf Madinah (Default & Fallback)",
    category: "nabawi",
    style: "[Imam Masjid Nabawi] Syaikhul Qurra' • Hafs Jalur Syathibiyyah • Murattal Tahqiq",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/ibrahim-akhdar/r1/",
    mp3QuranTimingReadId: 1,
    everyAyahFolder: "Ibrahim_Akhdar_32kbps",
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjid Nabawi] Syaikhul Qurra' • Hafs Jalur Syathibiyyah • Murattal Tahqiq",
  },
  {
    id: 21002,
    name: "Syaikh Ali bin Abdurrahman Al-Hudhaify",
    originTag: "IMAM MASJID NABAWI",
    shortTag: "Imam Masjid Nabawi • Syathibiyyah",
    imamLabel: "Ketua Lajnah Mushaf Madinah • Masjid Nabawi",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tahqiq • Mushaf Madinah (Tempo Tenang & Jelas)",
    category: "nabawi",
    style: "[Imam Masjid Nabawi] Ketua Lajnah Mushaf Madinah • Hafs Jalur Syathibiyyah • Murattal Tahqiq",
    provider: "everyayah",
    everyAyahFolder: "Hudhaify_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/",
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjid Nabawi] Ketua Lajnah Mushaf Madinah • Hafs Jalur Syathibiyyah • Murattal Tahqiq",
  },
  {
    id: 21003,
    name: "Syaikh Muhammad Ayyub",
    originTag: "IMAM MASJID NABAWI",
    shortTag: "Imam Masjid Nabawi • Syathibiyyah",
    imamLabel: "Imam Masjid Nabawi & Masjid Quba, Madinah",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Mushaf Madinah (Tempo Sedang)",
    category: "nabawi",
    style: "[Imam Masjid Nabawi] Mushaf Murattal Madinah • Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Muhammad_Ayyoub_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/muhammad-ayyub/r1/",
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjid Nabawi] Mushaf Murattal Madinah • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 21004,
    name: "Syaikh Abdul Muhsin Al-Qasim ★",
    originTag: "IMAM MASJID NABAWI",
    shortTag: "Imam Masjid Nabawi • Syathibiyyah",
    imamLabel: "Imam & Khathib Masjid Nabawi • Murid Syaikh Ibrahim Al-Akhdar",
    isRecommendedNabawiLineage: true,
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir–Hadr • Tempo Sedang-Cepat & Lugas",
    category: "nabawi",
    style: "[Imam Masjid Nabawi] Imam & Khathib • Hafs Jalur Syathibiyyah • Murattal Tadwir–Hadr",
    provider: "everyayah",
    everyAyahFolder: "Muhsin_Al_Qasim_192kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/abdulmohsen-qasim/r1/",
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjid Nabawi] Imam & Khathib • Hafs Jalur Syathibiyyah • Murattal Tadwir–Hadr",
  },
  {
    id: 21009,
    name: "Syaikh Muhammad Khalil Al-Qari",
    originTag: "IMAM MASJID NABAWI",
    shortTag: "Imam Masjid Nabawi • Syathibiyyah",
    imamLabel: "Imam Masjid Nabawi & Masjid Quba, Madinah",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Tempo Sedang & Tartil",
    category: "nabawi",
    style: "[Imam Masjid Nabawi & Quba] Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/muhammad-khalil/r1/",
    mp3QuranTimingReadId: 229,
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjid Nabawi & Quba] Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 21010,
    name: "Syaikh Imad Zuhair Hafidz",
    originTag: "IMAM MASJID QUBA",
    shortTag: "Imam Masjid Quba • Syathibiyyah",
    imamLabel: "Imam Masjid Quba, Madinah",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Mushaf Madinah (Tempo Tenang)",
    category: "nabawi",
    style: "[Imam Masjid Quba Madinah] Muqri' Mushaf Madinah • Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/imad-hafez/r1/",
    mp3QuranTimingReadId: 78,
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjid Quba Madinah] Muqri' Mushaf Madinah • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 21181,
    name: "Syaikh Muhammad Barhaji ★",
    originTag: "IMAM MASJID NABAWI",
    shortTag: "Imam Masjid Nabawi • Thayyibah",
    imamLabel: "Imam Masjid Nabawi • Murid Utama Syaikh Ibrahim Al-Akhdar",
    isRecommendedNabawiLineage: true,
    qiraahPath: "Hafs • Jalur Thayyibah (Qashr 2 Harakat)",
    adaNote: "Murattal Tadwir • Qashr Munfashil (Tempo Tenang)",
    category: "nabawi",
    style: "[Imam Masjid Nabawi] Hafs Jalur Thayyibah (Qashr Munfashil) • Murattal Tadwir",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/muhammad-burhaji/r1/",
    mp3QuranTimingReadId: 340,
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjid Nabawi] Hafs Jalur Thayyibah (Qashr 2 Harakat) • Murattal Tadwir",
  },
  {
    id: 21005,
    name: "Syaikh Salah Al-Budair",
    originTag: "IMAM MASJID NABAWI",
    shortTag: "Imam Masjid Nabawi • Thayyibah",
    imamLabel: "Imam & Khathib Masjid Nabawi, Madinah",
    qiraahPath: "Hafs • Jalur Thayyibah (Qashr 2 Harakat)",
    adaNote: "Murattal Tadwir • Artikulasi Tegas & Jelas",
    category: "nabawi",
    style: "[Imam Masjid Nabawi] Imam & Khathib • Hafs Jalur Thayyibah • Murattal Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Salah_Al_Budair_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/salah-budair/r1/",
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjid Nabawi] Imam & Khathib • Hafs Jalur Thayyibah (Qashr 2 Harakat) • Murattal Tadwir",
  },
  {
    id: 21006,
    name: "Syaikh Abdul Bari Ath-Thubaity",
    originTag: "IMAM MASJID NABAWI",
    shortTag: "Imam Masjid Nabawi • Thayyibah",
    imamLabel: "Imam & Khathib Masjid Nabawi (Mantan Imam Haram)",
    qiraahPath: "Hafs • Jalur Thayyibah (Qashr 2 Harakat)",
    adaNote: "Murattal Tadwir–Hadr • Tempo Mengalir & Ringan",
    category: "nabawi",
    style: "[Imam Masjid Nabawi] Hafs Jalur Thayyibah (Qashr Munfashil) • Murattal Tadwir–Hadr",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/abdulbari-thubaiti/r1/",
    mp3QuranTimingReadId: 49,
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjid Nabawi] Hafs Jalur Thayyibah (Qashr 2 Harakat) • Murattal Tadwir–Hadr",
  },
  {
    id: 21007,
    name: "Syaikh Abdullah Al-Bu'aijan",
    originTag: "IMAM MASJID NABAWI",
    shortTag: "Imam Masjid Nabawi • Syathibiyyah/Thayyibah",
    imamLabel: "Imam & Khathib Masjid Nabawi, Madinah",
    qiraahPath: "Hafs • Jalur Syathibiyyah / Thayyibah",
    adaNote: "Murattal Tadwir • Tempo Sedang & Khusyu'",
    category: "nabawi",
    style: "[Imam Masjid Nabawi] Hafs (Syathibiyyah / Thayyibah) • Murattal Tadwir",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/abdullah-buaijan/r1/",
    mp3QuranTimingReadId: 58,
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjid Nabawi] Hafs (Syathibiyyah / Thayyibah) • Murattal Tadwir",
  },
  {
    id: 21008,
    name: "Syaikh Khalid Al-Muhanna",
    originTag: "IMAM MASJID NABAWI",
    shortTag: "Imam Masjid Nabawi • Syathibiyyah/Thayyibah",
    imamLabel: "Imam Masjid Nabawi, Madinah",
    qiraahPath: "Hafs • Jalur Syathibiyyah / Thayyibah",
    adaNote: "Murattal Tadwir • Tempo Tenang & Terukur",
    category: "nabawi",
    style: "[Imam Masjid Nabawi] Hafs (Syathibiyyah / Thayyibah) • Murattal Tadwir",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/khalid-mohanna/r1/",
    mp3QuranTimingReadId: 159,
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjid Nabawi] Hafs (Syathibiyyah / Thayyibah) • Murattal Tadwir",
  },

  // =========================================================================
  // 2. IMAM MASJIDIL HARAM MAKKAH (8 QARI)
  // =========================================================================
  {
    id: 21011,
    name: "Syaikh Bandar Baleelah",
    originTag: "IMAM MASJIDIL HARAM",
    shortTag: "Imam Masjidil Haram • Syathibiyyah",
    imamLabel: "Imam & Khathib Masjidil Haram, Makkah",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Artikulasi Jernih & Stabil",
    category: "haram",
    style: "[Imam Masjidil Haram] Imam & Khathib • Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/bandar-baleela/r1/",
    mp3QuranTimingReadId: 217,
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjidil Haram] Imam & Khathib • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 21012,
    name: "Syaikh Abdullah Khayyat",
    originTag: "IMAM MASJIDIL HARAM",
    shortTag: "Imam Masjidil Haram • Syathibiyyah",
    imamLabel: "Imam Masjidil Haram, Makkah",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Tartil Klasik Lugas",
    category: "haram",
    style: "[Imam Masjidil Haram] Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/abdullah-khayyat/r1/",
    mp3QuranTimingReadId: 61,
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjidil Haram] Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 13,
    name: "Syaikh Ali Jaber",
    originTag: "IMAM MASJIDIL HARAM",
    shortTag: "Imam Masjidil Haram • Syathibiyyah",
    imamLabel: "Imam Masjidil Haram, Makkah",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Tempo Tenang & Tartil",
    category: "haram",
    style: "[Imam Masjidil Haram] Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Ali_Jaber_64kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/ali-jaber/r1/",
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjidil Haram] Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 172,
    name: "Syaikh Maher Al-Muaiqly",
    originTag: "IMAM MASJIDIL HARAM",
    shortTag: "Imam Masjidil Haram • Syathibiyyah",
    imamLabel: "Imam & Khathib Masjidil Haram (Mantan Imam Nabawi)",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir–Hadr • Tempo Mengalir & Stabil",
    category: "haram",
    style: "[Imam Masjidil Haram] Imam & Khathib • Hafs Jalur Syathibiyyah • Murattal Tadwir–Hadr",
    provider: "everyayah",
    everyAyahFolder: "MaherAlMuaiqly128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/maher-muaiqly/r3/",
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjidil Haram] Imam & Khathib • Hafs Jalur Syathibiyyah • Murattal Tadwir–Hadr",
  },
  {
    id: 130,
    name: "Syaikh Yasser Ad-Dussary ★",
    originTag: "IMAM MASJIDIL HARAM",
    shortTag: "Imam Masjidil Haram • Syathibiyyah",
    imamLabel: "Imam Masjidil Haram • Murid Syaikh Ibrahim Al-Akhdar",
    isRecommendedNabawiLineage: true,
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Artikulasi Tegas & Jelas",
    category: "haram",
    style: "[Imam Masjidil Haram] Imam & Khathib • Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Yasser_Ad-Dussary_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/yasser-dosari/r1/",
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjidil Haram] Imam & Khathib • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 175,
    name: "Syaikh Abdullah Al-Juhany ★",
    originTag: "IMAM MASJIDIL HARAM",
    shortTag: "Imam Masjidil Haram • Syathibiyyah",
    imamLabel: "Imam Masjidil Haram & Mantan Imam Nabawi • Murid Syaikh Ibrahim Al-Akhdar",
    isRecommendedNabawiLineage: true,
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir–Hadr • Tempo Mengalir & Jelas",
    category: "haram",
    style: "[Imam Masjidil Haram] Imam & Khathib • Hafs Jalur Syathibiyyah • Murattal Tadwir–Hadr",
    provider: "everyayah",
    everyAyahFolder: "Abdullaah_3awwaad_Al-Juhaynee_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/abdullah-juhani/r1/",
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjidil Haram] Imam & Khathib • Hafs Jalur Syathibiyyah • Murattal Tadwir–Hadr",
  },
  {
    id: 3,
    name: "Syaikh Abdur-Rahman As-Sudais",
    originTag: "IMAM MASJIDIL HARAM",
    shortTag: "Imam Masjidil Haram • Thayyibah",
    imamLabel: "Ketua Urusan Haramain • Imam Masjidil Haram",
    qiraahPath: "Hafs • Jalur Thayyibah (Qashr 2 Harakat)",
    adaNote: "Murattal Hadr • Tempo Cepat & Tegas",
    category: "haram",
    style: "[Imam Masjidil Haram] Hafs Jalur Thayyibah (Qashr Munfashil) • Murattal Hadr",
    provider: "everyayah",
    everyAyahFolder: "Abdurrahmaan_As-Sudais_192kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/",
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjidil Haram] Hafs Jalur Thayyibah (Qashr 2 Harakat) • Murattal Hadr",
  },
  {
    id: 10,
    name: "Syaikh Sa'ud Ash-Shuraim",
    originTag: "IMAM MASJIDIL HARAM",
    shortTag: "Imam Masjidil Haram • Thayyibah",
    imamLabel: "Imam & Khathib Masjidil Haram, Makkah",
    qiraahPath: "Hafs • Jalur Thayyibah (Qashr 2 Harakat)",
    adaNote: "Murattal Hadr • Tempo Cepat & Lugas",
    category: "haram",
    style: "[Imam Masjidil Haram] Hafs Jalur Thayyibah (Qashr Munfashil) • Murattal Hadr",
    provider: "everyayah",
    everyAyahFolder: "Saood_ash-Shuraym_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/saud-shuraim/r1/",
    tikrarFeatured: true,
    tikrarDescription: "[Imam Masjidil Haram] Hafs Jalur Thayyibah (Qashr 2 Harakat) • Murattal Hadr",
  },

  // =========================================================================
  // 3. IMAM & MUQRI' SAUDI ARABIA (15 QARI)
  // =========================================================================
  {
    id: 21178,
    name: "Prof. Syaikh Ibrahim bin Sa'id Ad-Dossari ★",
    originTag: "MUQRI' SAUDI",
    shortTag: "Muqri' Saudi • Syathibiyyah",
    imamLabel: "Guru Besar Qira'at Riyadh • Murid Syaikh Ibrahim Al-Akhdar",
    isRecommendedNabawiLineage: true,
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tahqiq–Tadwir • Tempo Tenang & Tajwid Presisi",
    category: "saudi",
    style: "[Muqri' Saudi] Guru Besar Qira'at • Murid Syaikh Ibrahim Al-Akhdar • Hafs Syathibiyyah",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/ibrahim-dosari/r2/",
    mp3QuranTimingReadId: 232,
    tikrarFeatured: true,
    tikrarDescription: "[Muqri' Saudi] Murid Syaikh Ibrahim Al-Akhdar • Hafs Jalur Syathibiyyah • Murattal Tahqiq",
  },
  {
    id: 21013,
    name: "Syaikh Sa'ad Al-Ghamidi",
    originTag: "MANTAN IMAM NABAWI • SAUDI",
    shortTag: "Mantan Imam Nabawi • Syathibiyyah",
    imamLabel: "Mantan Imam Masjid Nabawi • Dammam, Saudi",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Tempo Sedang & Artikulasi Jernih",
    category: "saudi",
    style: "[Mantan Imam Nabawi • Saudi] Dammam • Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Ghamadi_40kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/saad-ghamdi/r1/",
    tikrarFeatured: true,
    tikrarDescription: "[Mantan Imam Nabawi • Saudi] Dammam • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 21019,
    name: "Syaikh Abdul Wadood Haneef",
    originTag: "MANTAN IMAM NABAWI • SAUDI",
    shortTag: "Mantan Imam Nabawi • Syathibiyyah",
    imamLabel: "Mantan Imam Masjid Nabawi • Imam Masjid Al-Amirah Makkah",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Tempo Sedang & Stabil",
    category: "saudi",
    style: "[Mantan Imam Nabawi • Saudi] Makkah • Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/abdulwadood-haneef/r1/",
    mp3QuranTimingReadId: 71,
    tikrarFeatured: true,
    tikrarDescription: "[Mantan Imam Nabawi • Saudi] Makkah • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 21014,
    name: "Syaikh Abdullah Basfar",
    originTag: "IMAM & QARI SAUDI",
    shortTag: "Qari Saudi • Syathibiyyah",
    imamLabel: "Imam Masjid Mansour Asy-Syu'aibi Jeddah, Saudi",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tahqiq–Tadwir • Makhraj & Tajwid Tegas",
    category: "saudi",
    style: "[Imam & Qari Saudi] Jeddah • Hafs Jalur Syathibiyyah • Murattal Tahqiq–Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Abdullah_Basfar_192kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/abdullah-basfar/r1/",
    tikrarFeatured: true,
    tikrarDescription: "[Imam & Qari Saudi] Jeddah • Hafs Jalur Syathibiyyah • Murattal Tahqiq–Tadwir",
  },
  {
    id: 4,
    name: "Syaikh Abu Bakr Ash-Shatri",
    originTag: "IMAM & QARI SAUDI",
    shortTag: "Qari Saudi • Syathibiyyah",
    imamLabel: "Imam Masjid Al-Furqan Jeddah, Saudi",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Tempo Tenang & Stabil",
    category: "saudi",
    style: "[Imam & Qari Saudi] Jeddah • Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Abu_Bakr_Ash-Shaatree_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/abubakr-shatri/r1/",
    tikrarDescription: "[Imam & Qari Saudi] Jeddah • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 21018,
    name: "Syaikh Sahl Yassin",
    originTag: "IMAM & QARI SAUDI",
    shortTag: "Qari Saudi • Syathibiyyah",
    imamLabel: "Imam Masjid Pangeran Sultan Jeddah, Saudi",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Tempo Tenang & Jernih",
    category: "saudi",
    style: "[Imam & Qari Saudi] Jeddah • Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Sahl_Yassin_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/sahl-yassin/r1/",
    tikrarDescription: "[Imam & Qari Saudi] Jeddah • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 21024,
    name: "Syaikh Dr. Muhammad Abdul Kareem",
    originTag: "IMAM & QARI SAUDI",
    shortTag: "Muqri' Makkah/Jeddah • Syathibiyyah",
    imamLabel: "Imam Masjid Al-Kauthar Jeddah • Muqri' Qira'at Makkah",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir–Hadr • Ringan & Terukur",
    category: "saudi",
    style: "[Imam & Muqri' Saudi] Jeddah/Makkah • Hafs Jalur Syathibiyyah • Murattal Tadwir–Hadr",
    provider: "everyayah",
    everyAyahFolder: "Muhammad_AbdulKareem_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/muhammad-abdulkareem/r1/",
    tikrarDescription: "[Imam & Muqri' Saudi] Jeddah/Makkah • Hafs Jalur Syathibiyyah • Murattal Tadwir–Hadr",
  },
  {
    id: 171,
    name: "Syaikh Nasser Al-Qatami",
    originTag: "IMAM & QARI SAUDI",
    shortTag: "Qari Saudi • Syathibiyyah",
    imamLabel: "Imam Masjid Abdullah bin Nasser Al-Muhaini Riyadh, Saudi",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Tempo Sedang & Khusyu'",
    category: "saudi",
    style: "[Imam & Qari Saudi] Riyadh • Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Nasser_Alqatami_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/nasser-qatami/r1/",
    tikrarDescription: "[Imam & Qari Saudi] Riyadh • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 21015,
    name: "Syaikh Abdullah Al-Matroud",
    originTag: "IMAM & QARI SAUDI",
    shortTag: "Qari Saudi • Syathibiyyah/Thayyibah",
    imamLabel: "Imam Masjid Pangeran Bandar Riyadh, Saudi",
    qiraahPath: "Hafs • Jalur Syathibiyyah / Thayyibah",
    adaNote: "Murattal Tadwir • Tempo Tenang & Lembut",
    category: "saudi",
    style: "[Imam & Qari Saudi] Riyadh • Hafs (Syathibiyyah / Thayyibah) • Murattal Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Abdullah_Matroud_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/abdullah-matrood/r1/",
    tikrarDescription: "[Imam & Qari Saudi] Riyadh • Hafs (Syathibiyyah / Thayyibah) • Murattal Tadwir",
  },
  {
    id: 21016,
    name: "Syaikh Khalid Al-Jalil",
    originTag: "IMAM & QARI SAUDI",
    shortTag: "Qari Saudi • Thayyibah",
    imamLabel: "Imam Masjid Malik Khalid Riyadh, Saudi",
    qiraahPath: "Hafs • Jalur Thayyibah (Qashr 2 Harakat)",
    adaNote: "Murattal Tadwir • Qashr Munfashil & Khusyu'",
    category: "saudi",
    style: "[Imam & Qari Saudi] Riyadh • Hafs Jalur Thayyibah • Murattal Tadwir",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/khalid-jalil/r1/",
    mp3QuranTimingReadId: 20,
    tikrarDescription: "[Imam & Qari Saudi] Riyadh • Hafs Jalur Thayyibah (Qashr 2 Harakat) • Murattal Tadwir",
  },
  {
    id: 21017,
    name: "Syaikh Khalid Al-Qahtani",
    originTag: "IMAM & QARI SAUDI",
    shortTag: "Qari Saudi • Syathibiyyah",
    imamLabel: "Imam Masjid Abdurrazzaq Qanbar Dammam, Saudi",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Tilawah Shalat Khusyu'",
    category: "saudi",
    style: "[Imam & Qari Saudi] Dammam • Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Khaalid_Abdullaah_al-Qahtaanee_192kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/khalid-qahtani/r1/",
    tikrarDescription: "[Imam & Qari Saudi] Dammam • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 173,
    name: "Syaikh Ahmed Al-Ajmi",
    originTag: "IMAM & QARI SAUDI",
    shortTag: "Qari Saudi • Syathibiyyah",
    imamLabel: "Imam Masjid di Khobar, Saudi Arabia",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Hadr • Tempo Cepat & Mengalir",
    category: "saudi",
    style: "[Imam & Qari Saudi] Khobar • Hafs Jalur Syathibiyyah • Murattal Hadr",
    provider: "everyayah",
    everyAyahFolder: "ahmed_ibn_ali_al_ajamy_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/",
    tikrarDescription: "[Imam & Qari Saudi] Khobar • Hafs Jalur Syathibiyyah • Murattal Hadr",
  },
  {
    id: 21020,
    name: "Syaikh Abdul Aziz Al-Ahmad",
    originTag: "IMAM & QARI SAUDI",
    shortTag: "Qari Saudi • Syathibiyyah",
    imamLabel: "Imam Masjid Ar-Rajihi Buraidah (Qassim), Saudi",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Tempo Tenang & Tartil",
    category: "saudi",
    style: "[Imam & Qari Saudi] Qassim • Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/abdulaziz-ahmad/r1/",
    mp3QuranTimingReadId: 55,
    tikrarDescription: "[Imam & Qari Saudi] Qassim • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 21023,
    name: "Syaikh Ahmad Diban",
    originTag: "MUQRI' SAUDI",
    shortTag: "Muqri' Saudi • Thayyibah",
    imamLabel: "Muqri' Qira'at 'Asyr • Saudi Arabia",
    qiraahPath: "Hafs • Jalur Thayyibah (Qashr 2 Harakat)",
    adaNote: "Murattal Tahqiq–Tadwir • Qashr Munfashil Presisi",
    category: "saudi",
    style: "[Muqri' Saudi] Pakar Qira'at 'Asyr • Hafs Jalur Thayyibah • Murattal Tahqiq–Tadwir",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/ahmad-deeban/r1/",
    mp3QuranTimingReadId: 265,
    tikrarDescription: "[Muqri' Saudi] Pakar Qira'at 'Asyr • Hafs Jalur Thayyibah • Murattal Tahqiq–Tadwir",
  },
  {
    id: 5,
    name: "Syaikh Hani Ar-Rifai",
    originTag: "IMAM & QARI SAUDI",
    shortTag: "Qari Saudi • Syathibiyyah",
    imamLabel: "Imam Masjid Anani Jeddah, Saudi",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Rekaman Shalat Khusyu'",
    category: "saudi",
    style: "[Imam & Qari Saudi] Masjid Anani Jeddah • Hafs Syathibiyyah • Murattal Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Hani_Rifai_192kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/hani-rifai/r1/",
    tikrarDescription: "[Imam & Qari Saudi] Masjid Anani Jeddah • Hafs Syathibiyyah • Murattal Tadwir",
  },

  // =========================================================================
  // 4. QARI YAMAN & TELUK / UEA (3 QARI)
  // =========================================================================
  {
    id: 176,
    name: "Syaikh Fares Abbad",
    originTag: "QARI YAMAN • SAUDI",
    shortTag: "Qari Yaman/Saudi • Syathibiyyah",
    imamLabel: "Mantan Imam Masjid Ali bin Abi Thalib Dammam, Saudi",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir–Hadr • Artikulasi Jelas & Mengalir",
    category: "yaman_teluk",
    style: "[Qari Yaman • Saudi] Imam Dammam • Hafs Jalur Syathibiyyah • Murattal Tadwir–Hadr",
    provider: "everyayah",
    everyAyahFolder: "Fares_Abbad_64kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/fares-abbad/r1/",
    tikrarDescription: "[Qari Yaman • Saudi] Hafs Jalur Syathibiyyah • Murattal Tadwir–Hadr",
  },
  {
    id: 21021,
    name: "Syaikh Khalifah Ath-Thunaiji",
    originTag: "MUQRI' UEA • TELUK",
    shortTag: "Muqri' UEA • Syathibiyyah",
    imamLabel: "Muqri' Mushaf Tahqiq Sharjah, UEA",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tahqiq • Tempo Perlahan & Tajwid Jelas",
    category: "yaman_teluk",
    style: "[Muqri' UEA • Teluk] Sharjah • Hafs Jalur Syathibiyyah • Murattal Tahqiq",
    provider: "everyayah",
    everyAyahFolder: "khalefa_al_tunaiji_64kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/khalifa-tunaiji/r1/",
    tikrarDescription: "[Muqri' UEA • Teluk] Mushaf Tahqiq • Hafs Jalur Syathibiyyah • Murattal Tahqiq",
  },
  {
    id: 21022,
    name: "Syaikh Salah Bukhatir",
    originTag: "IMAM UEA • TELUK",
    shortTag: "Imam UEA • Syathibiyyah",
    imamLabel: "Imam Masjid Syaikh Sa'ud Al-Qasimi Sharjah, UEA",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Tempo Sedang & Tenang",
    category: "yaman_teluk",
    style: "[Imam UEA • Teluk] Masjid Syaikh Sa'ud Sharjah • Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Salaah_AbdulRahman_Bukhatir_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/salah-bukhatir/r1/",
    tikrarDescription: "[Imam UEA • Teluk] Sharjah • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },

  // =========================================================================
  // 5. QARI KUWAIT & MUQRI' SYAM (3 QARI)
  // =========================================================================
  {
    id: 7,
    name: "Syaikh Mishary Rashid Alafasy ★",
    originTag: "IMAM KUWAIT",
    shortTag: "Imam Kuwait • Syathibiyyah",
    imamLabel: "Imam Masjid Al-Kabir Kuwait • Murid Syaikh Ibrahim Al-Akhdar (Madinah)",
    isRecommendedNabawiLineage: true,
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Artikulasi Jernih & Tempo Stabil",
    category: "kuwait",
    style: "[Imam Kuwait] Masjid Al-Kabir Kuwait • Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Alafasy_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/mishary-alafasy/r1/",
    tikrarFeatured: true,
    tikrarDescription: "[Imam Kuwait] Masjid Al-Kabir • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 21259,
    name: "Syaikh Ahmad An-Nafees ★",
    originTag: "IMAM KUWAIT",
    shortTag: "Imam Kuwait • Syathibiyyah",
    imamLabel: "Imam Masjid Al-Kabir Kuwait • Murid Syaikh Ibrahim Al-Akhdar (Madinah)",
    isRecommendedNabawiLineage: true,
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Tempo Tenang & Khusyu'",
    category: "kuwait",
    style: "[Imam Kuwait] Masjid Al-Kabir Kuwait • Murid Syaikh Ibrahim Al-Akhdar • Hafs Syathibiyyah",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/",
    mp3QuranTimingReadId: 259,
    tikrarFeatured: true,
    tikrarDescription: "[Imam Kuwait] Murid Syaikh Ibrahim Al-Akhdar • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 21203,
    name: "Dr. Syaikh Ayman Rusydi Suwaid",
    originTag: "MUQRI' SYAM",
    shortTag: "Muqri' Syam • Syathibiyyah",
    imamLabel: "Muqri' Qira'at 'Asyr Damaskus (Syam) / Jeddah",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tahqiq • Fokus Makhraj & Sifatul Huruf",
    category: "syam",
    style: "[Muqri' Syam] Damaskus/Jeddah • Hafs Jalur Syathibiyyah • Murattal Tahqiq",
    provider: "everyayah",
    everyAyahFolder: "Ayman_Sowaid_64kbps",
    tikrarFeatured: true,
    tikrarDescription: "[Muqri' Syam] Hafs Jalur Syathibiyyah • Murattal Tahqiq",
  },

  // =========================================================================
  // 6. QARI MESIR (7 QARI)
  // =========================================================================
  {
    id: 6,
    name: "Syaikh Mahmoud Khalil Al-Husary",
    originTag: "QARI MESIR",
    shortTag: "Qari Mesir • Syathibiyyah",
    imamLabel: "Syaikhul Maqari' Mesir, Kairo",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tahqiq • Tempo Perlahan & Standar Talaqqi",
    category: "mesir",
    isEgyptian: true,
    style: "[Qari Mesir] Syaikhul Maqari' Mesir • Hafs Jalur Syathibiyyah • Murattal Tahqiq",
    provider: "everyayah",
    everyAyahFolder: "Husary_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/mahmoud-husary/r1/",
    tikrarFeatured: true,
    tikrarDescription: "[Qari Mesir] Syaikhul Maqari' • Hafs Jalur Syathibiyyah • Murattal Tahqiq",
  },
  {
    id: 12,
    name: "Syaikh Mahmoud Khalil Al-Husary (Muallim)",
    originTag: "QARI MESIR",
    shortTag: "Qari Mesir • Muallim Syathibiyyah",
    imamLabel: "Syaikhul Maqari' Mesir • Mushaf Muallim",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Mushaf Muallim • Tahqiq dengan Jeda Talaqqi",
    category: "mesir",
    isEgyptian: true,
    style: "[Qari Mesir] Mushaf Muallim • Hafs Jalur Syathibiyyah • Tahqiq Talaqqi",
    provider: "everyayah",
    everyAyahFolder: "Husary_Muallim_128kbps",
    tikrarFeatured: true,
    tikrarDescription: "[Qari Mesir] Mushaf Muallim • Hafs Jalur Syathibiyyah • Tahqiq Talaqqi",
  },
  {
    id: 9,
    name: "Syaikh Muhammad Siddiq Al-Minshawi",
    originTag: "QARI MESIR",
    shortTag: "Qari Mesir • Murattal Syathibiyyah",
    imamLabel: "Qari Radio Al-Qur'an Kairo, Mesir",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Tempo Tenang & Tartil Klasik",
    category: "mesir",
    isEgyptian: true,
    style: "[Qari Mesir] Kairo • Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Minshawy_Murattal_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/",
    tikrarFeatured: true,
    tikrarDescription: "[Qari Mesir] Kairo • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 2,
    name: "Syaikh AbdulBaset AbdulSamad",
    originTag: "QARI MESIR",
    shortTag: "Qari Mesir • Murattal Syathibiyyah",
    imamLabel: "Qari Masjid Imam Asy-Syafi'i & Al-Husain Kairo, Mesir",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal Tadwir • Tempo Tenang & Artikulasi Tegas",
    category: "mesir",
    isEgyptian: true,
    style: "[Qari Mesir] Kairo • Hafs Jalur Syathibiyyah • Murattal Tadwir",
    provider: "everyayah",
    everyAyahFolder: "Abdul_Basit_Murattal_192kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r1/",
    tikrarDescription: "[Qari Mesir] Kairo • Hafs Jalur Syathibiyyah • Murattal Tadwir",
  },
  {
    id: 8,
    name: "Syaikh Muhammad Siddiq Al-Minshawi (Mujawwad)",
    originTag: "QARI MESIR • MUJAWWAD",
    shortTag: "Qari Mesir • Mujawwad",
    imamLabel: "Qari Majelis Tilawah Kairo, Mesir",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Mujawwad • Tempo Lambat & Mad Panjang",
    isSlowMujawwad: true,
    category: "mesir",
    isEgyptian: true,
    style: "[Qari Mesir • Mujawwad] Kairo • Hafs Jalur Syathibiyyah • Mujawwad Tempo Lambat",
    provider: "everyayah",
    everyAyahFolder: "Minshawy_Mujawwad_192kbps",
    tikrarDescription: "[Qari Mesir • Mujawwad] Hafs Jalur Syathibiyyah • Mujawwad Tempo Lambat",
  },
  {
    id: 1,
    name: "Syaikh AbdulBaset AbdulSamad (Mujawwad)",
    originTag: "QARI MESIR • MUJAWWAD",
    shortTag: "Qari Mesir • Mujawwad",
    imamLabel: "Qari Majelis Tilawah Kairo, Mesir",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Mujawwad • Tempo Lambat & Mad Panjang",
    isSlowMujawwad: true,
    category: "mesir",
    isEgyptian: true,
    style: "[Qari Mesir • Mujawwad] Kairo • Hafs Jalur Syathibiyyah • Mujawwad Tempo Lambat",
    provider: "everyayah",
    everyAyahFolder: "Abdul_Basit_Mujawwad_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/",
    tikrarDescription: "[Qari Mesir • Mujawwad] Hafs Jalur Syathibiyyah • Mujawwad Tempo Lambat",
  },
  {
    id: 11,
    name: "Syaikh Mohamed Al-Tablawi",
    originTag: "QARI MESIR • MUJAWWAD",
    shortTag: "Qari Mesir • Murattal-Mujawwad",
    imamLabel: "Naqibul Qurra' Mesir, Kairo",
    qiraahPath: "Hafs • Jalur Syathibiyyah (4–5 Harakat)",
    adaNote: "Murattal–Mujawwad • Tempo Lambat Klasik",
    isSlowMujawwad: true,
    category: "mesir",
    isEgyptian: true,
    style: "[Qari Mesir • Mujawwad] Kairo • Hafs Jalur Syathibiyyah • Murattal–Mujawwad",
    provider: "everyayah",
    everyAyahFolder: "Mohammad_al_Tablaway_128kbps",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/muhammad-tablawi/r1/",
    tikrarDescription: "[Qari Mesir • Mujawwad] Hafs Jalur Syathibiyyah • Murattal–Mujawwad",
  },
];

const EVERYAYAH_FOLDER_BY_ID: Record<number, string> = {
  21001: "Ibrahim_Akhdar_32kbps",
  21002: "Hudhaify_128kbps",
  21003: "Muhammad_Ayyoub_128kbps",
  21004: "Muhsin_Al_Qasim_192kbps",
  21005: "Salah_Al_Budair_128kbps",
  21013: "Ghamadi_40kbps",
  21014: "Abdullah_Basfar_192kbps",
  21015: "Abdullah_Matroud_128kbps",
  21017: "Khaalid_Abdullaah_al-Qahtaanee_192kbps",
  21018: "Sahl_Yassin_128kbps",
  21021: "khalefa_al_tunaiji_64kbps",
  21022: "Salaah_AbdulRahman_Bukhatir_128kbps",
  21024: "Muhammad_AbdulKareem_128kbps",
  7: "Alafasy_128kbps",
  119: "Alafasy_128kbps",
  21203: "Ayman_Sowaid_64kbps",
  128: "Ayman_Sowaid_64kbps",
  6: "Husary_128kbps",
  54: "Husary_128kbps",
  12: "Husary_Muallim_128kbps",
  3: "Abdurrahmaan_As-Sudais_192kbps",
  10: "Saood_ash-Shuraym_128kbps",
  9: "Minshawy_Murattal_128kbps",
  8: "Minshawy_Mujawwad_192kbps",
  2: "Abdul_Basit_Murattal_192kbps",
  1: "Abdul_Basit_Mujawwad_128kbps",
  4: "Abu_Bakr_Ash-Shaatree_128kbps",
  5: "Hani_Rifai_192kbps",
  172: "MaherAlMuaiqly128kbps",
  130: "Yasser_Ad-Dussary_128kbps",
  171: "Nasser_Alqatami_128kbps",
  173: "ahmed_ibn_ali_al_ajamy_128kbps",
  175: "Abdullaah_3awwaad_Al-Juhaynee_128kbps",
  176: "Fares_Abbad_64kbps",
  13: "Ali_Jaber_64kbps",
  11: "Mohammad_al_Tablaway_128kbps",
};

/**
 * Pencarian fleksibel Qari berdasarkan nama, tanda utama (originTag), posisi Imam,
 * asal (Nabawi / Haram / Saudi / Yaman / UEA / Kuwait / Syam / Mesir),
 * jalur qira'ah (Syathibiyyah / Thayyibah / Qashr), maupun gaya & tempo bacaan (Murattal, Tahqiq, Tadwir, Hadr, Muallim, Mujawwad).
 */
export function matchesReciterSearch(reciter: Reciter, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    reciter.name,
    reciter.originTag,
    reciter.shortTag,
    reciter.style,
    reciter.imamLabel,
    reciter.qiraahPath,
    reciter.adaNote,
    reciter.isRecommendedNabawiLineage ? "rekomendasi bintang murid sanad ibrahim al-akhdar nabawi ★" : "",
    reciter.tikrarDescription || "",
  ]
    .join(" ")
    .toLowerCase();
  return q.split(/\s+/).every((token) => haystack.includes(token));
}

export function getReciterById(reciterId: number | null | undefined): Reciter {
  if (reciterId) {
    const found = RECITERS.find((r) => r.id === reciterId);
    if (found) return found;
  }
  return RECITERS.find((r) => r.id === DEFAULT_RECITER_ID) || RECITERS[0];
}

/**
 * Membaca pilihan qari tersimpan dari localStorage sekaligus melakukan migrasi
 * satu kali ke default utama Jalur Syathibiyyah (Syaikh Ibrahim Al-Akhdar - 21001).
 */
export function getStoredReciterId(): number {
  if (typeof window === "undefined") return DEFAULT_RECITER_ID;
  try {
    const migratedVersion = localStorage.getItem(RECITER_DEFAULT_VERSION_KEY);
    if (migratedVersion !== CURRENT_RECITER_DEFAULT_VERSION) {
      localStorage.setItem(RECITER_DEFAULT_VERSION_KEY, CURRENT_RECITER_DEFAULT_VERSION);
      localStorage.setItem("aqli_reciter_id", String(DEFAULT_RECITER_ID));
      return DEFAULT_RECITER_ID;
    }

    const raw = localStorage.getItem("aqli_reciter_id");
    const parsed = parseInt(raw || "", 10);
    if (!isNaN(parsed) && RECITERS.some((r) => r.id === parsed)) {
      return parsed;
    }
    localStorage.setItem("aqli_reciter_id", String(DEFAULT_RECITER_ID));
  } catch {
    // Abaikan error akses storage (mis. private mode)
  }
  return DEFAULT_RECITER_ID;
}

export function setStoredReciterId(reciterId: number): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(RECITER_DEFAULT_VERSION_KEY, CURRENT_RECITER_DEFAULT_VERSION);
    localStorage.setItem("aqli_reciter_id", String(reciterId));
  } catch {
    // Abaikan error akses storage
  }
}

export interface Mp3QuranAyahTiming {
  ayah: number;
  startSec: number;
  endSec: number;
}

const mp3QuranTimingCache = new Map<string, Map<number, Mp3QuranAyahTiming>>();
const mp3QuranTimingInflight = new Map<string, Promise<Map<number, Mp3QuranAyahTiming>>>();

/**
 * Mengambil dan menyimpan cache timestamp per ayat (detik) dari MP3Quran API v3.
 */
export async function fetchMp3QuranSurahTimings(
  timingReadId: number,
  surahId: number
): Promise<Map<number, Mp3QuranAyahTiming>> {
  const cacheKey = `${timingReadId}:${surahId}`;
  const cached = mp3QuranTimingCache.get(cacheKey);
  if (cached) return cached;

  const inflight = mp3QuranTimingInflight.get(cacheKey);
  if (inflight) return inflight;

  const promise = (async () => {
    const map = new Map<number, Mp3QuranAyahTiming>();
    try {
      const res = await fetch(
        `https://www.mp3quran.net/api/v3/ayat_timing?surah=${surahId}&read=${timingReadId}`
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows)) {
          for (const row of rows) {
            const ayahNum = Number(row?.ayah);
            const startMs = Number(row?.start_time);
            const endMs = Number(row?.end_time);
            if (ayahNum >= 1 && !isNaN(startMs) && startMs >= 0) {
              const endSec =
                !isNaN(endMs) && endMs > startMs
                  ? endMs / 1000
                  : Number.POSITIVE_INFINITY;
              map.set(ayahNum, {
                ayah: ayahNum,
                startSec: Math.max(0, startMs / 1000),
                endSec,
              });
            }
          }
        }
      }
    } catch {
      // Biarkan kosong agar caller otomatis fallback ke Syaikh Ibrahim Al-Akhdar
    }
    if (map.size > 0) {
      mp3QuranTimingCache.set(cacheKey, map);
    }
    mp3QuranTimingInflight.delete(cacheKey);
    return map;
  })();

  mp3QuranTimingInflight.set(cacheKey, promise);
  return promise;
}

/**
 * Preload timestamp MP3Quran di latar belakang agar klik ayat berikutnya semakin instan.
 */
export function prefetchMp3QuranSurahTimings(
  reciterId: number | null | undefined,
  surahId: number
): void {
  const reciter = getReciterById(reciterId);
  if (reciter.provider === "mp3quran" && reciter.mp3QuranTimingReadId && surahId >= 1 && surahId <= 114) {
    void fetchMp3QuranSurahTimings(reciter.mp3QuranTimingReadId, surahId);
  }
}

export function getMp3QuranChapterUrl(
  reciter: Reciter,
  surahId: number
): string | null {
  if (!reciter.mp3QuranServer) return null;
  const base = reciter.mp3QuranServer.endsWith("/")
    ? reciter.mp3QuranServer
    : `${reciter.mp3QuranServer}/`;
  return `${base}${String(surahId).padStart(3, "0")}.mp3`;
}

/**
 * URL MP3 satu ayat langsung dari CDN EveryAyah (fallback universal selalu ke Syaikh Ibrahim Al-Akhdar).
 */
export function getEveryAyahDirectUrl(
  folder: string | undefined,
  verseKey: string
): string {
  const [surahStr, ayahStr] = (verseKey || "1:1").split(":");
  const surahId = Math.max(1, parseInt(surahStr || "1", 10) || 1);
  const fileKey = `${String(surahId).padStart(3, "0")}${(ayahStr || "1").padStart(3, "0")}.mp3`;
  const targetFolder = folder || FALLBACK_EVERYAYAH_FOLDER;
  return `https://everyayah.com/data/${targetFolder}/${fileKey}`;
}

/**
 * URL fallback universal seluruh aplikasi: Syaikh Ibrahim Al-Akhdar (per ayat).
 */
export function getFallbackIbrahimAyahUrl(verseKey: string): string {
  return getEveryAyahDirectUrl(FALLBACK_EVERYAYAH_FOLDER, verseKey);
}

/**
 * Mengembalikan URL MP3 ayat secara sinkron.
 * - Untuk Qari MP3Quran, mengembalikan URL MP3 surah CDN.
 * - Untuk Qari EveryAyah, mengembalikan URL MP3 ayat langsung dari CDN EveryAyah.
 * - Seluruh fallback diarahkan ke Syaikh Ibrahim Al-Akhdar.
 */
export function getDirectAyahAudioUrl(
  reciterId: number | null | undefined,
  verseKey: string
): string {
  const [surahStr] = (verseKey || "1:1").split(":");
  const surahId = Math.max(1, parseInt(surahStr || "1", 10) || 1);
  const reciter = getReciterById(reciterId);

  if (reciter.provider === "mp3quran") {
    const chapterUrl = getMp3QuranChapterUrl(reciter, surahId);
    if (chapterUrl) return chapterUrl;
  }

  const folder =
    (reciterId && EVERYAYAH_FOLDER_BY_ID[reciterId]) ||
    reciter.everyAyahFolder ||
    FALLBACK_EVERYAYAH_FOLDER;
  return getEveryAyahDirectUrl(folder, verseKey);
}

export async function getAyahAudioUrl(
  reciterId: number,
  verseKey: string
): Promise<string | null> {
  const reciter = getReciterById(reciterId);
  if (reciter.provider === "mp3quran") {
    const [surahStr] = (verseKey || "1:1").split(":");
    const surahId = Math.max(1, parseInt(surahStr || "1", 10) || 1);
    return getMp3QuranChapterUrl(reciter, surahId) || getFallbackIbrahimAyahUrl(verseKey);
  }

  const folder = EVERYAYAH_FOLDER_BY_ID[reciterId] || reciter.everyAyahFolder;
  if (folder) {
    return getEveryAyahDirectUrl(folder, verseKey);
  }

  try {
    const res = await fetch(
      `https://api.quran.com/api/v4/recitations/${reciterId}/by_ayah/${verseKey}`
    );
    if (res.ok) {
      const data = await res.json();
      const audioUrl = data.audio_files?.[0]?.url;
      if (audioUrl) {
        return audioUrl.startsWith("//")
          ? `https:${audioUrl}`
          : audioUrl.startsWith("http")
          ? audioUrl
          : `https://audio.qurancdn.com/${audioUrl}`;
      }
    }
  } catch {
    // Fallback ke Syaikh Ibrahim Al-Akhdar di bawah
  }

  return getFallbackIbrahimAyahUrl(verseKey);
}

/**
 * Mengambil URL audio 1 surah penuh (untuk tombol Play di Daftar Surat).
 * Semua fallback diarahkan ke Syaikh Ibrahim Al-Akhdar.
 */
export async function getChapterAudioUrl(
  reciterId: number,
  surahId: number
): Promise<string | null> {
  const reciter = getReciterById(reciterId);
  if (reciter.mp3QuranServer) {
    const url = getMp3QuranChapterUrl(reciter, surahId);
    if (url) return url;
  }

  try {
    const res = await fetch(
      `https://api.quran.com/api/v4/recitations/${reciterId}/by_chapter/${surahId}`
    );
    if (res.ok) {
      const data = await res.json();
      const audioUrl = data?.audio_file?.audio_url || data?.audio_files?.[0]?.url;
      if (audioUrl) {
        return audioUrl.startsWith("//")
          ? `https:${audioUrl}`
          : audioUrl.startsWith("http")
          ? audioUrl
          : `https://audio.qurancdn.com/${audioUrl}`;
      }
    }
  } catch {
    // Fallback ke Syaikh Ibrahim Al-Akhdar di bawah
  }

  return `${FALLBACK_MP3QURAN_SERVER}${String(surahId).padStart(3, "0")}.mp3`;
}

export interface PlayAyahAudioOptions {
  reciterId: number | null | undefined;
  verseKey: string;
  audioElement?: HTMLAudioElement | null;
  onPlay?: () => void;
  onEnded?: () => void;
  onError?: () => void;
}

function resolveMp3QuranAyahTiming(
  timingsMap: Map<number, Mp3QuranAyahTiming> | undefined,
  ayahNum: number
): Mp3QuranAyahTiming | undefined {
  if (!timingsMap || timingsMap.size === 0) return undefined;
  const direct = timingsMap.get(ayahNum);
  if (direct) return direct;
  const prev = timingsMap.get(ayahNum - 1);
  if (prev && Number.isFinite(prev.endSec)) {
    const maxKey = Math.max(...Array.from(timingsMap.keys()));
    if (maxKey === ayahNum - 1) {
      return {
        ayah: ayahNum,
        startSec: prev.endSec,
        endSec: Number.POSITIVE_INFINITY,
      };
    }
  }
  return undefined;
}

/**
 * Helper universal pemutar audio 1 ayat yang sinkron pada gesture klik (aman di iOS Safari & Android Chrome)
 * dan mendukung penuh:
 * 1. Qari MP3Quran bertimestamp ayat dengan pemotongan presisi `startSec..endSec`
 *    serta reuse file surah yang sama tanpa re-download saat berpindah ayat berurutan.
 * 2. Qari EveryAyah per file ayat.
 * 3. Seluruh jalur fallback otomatis diarahkan ke Syaikh Ibrahim Al-Akhdar (Jalur Syathibiyyah).
 */
export function playAyahAudio({
  reciterId,
  verseKey,
  audioElement,
  onPlay,
  onEnded,
  onError,
}: PlayAyahAudioOptions): HTMLAudioElement {
  const [surahStr, ayahStr] = (verseKey || "1:1").split(":");
  const surahId = Math.max(1, parseInt(surahStr || "1", 10) || 1);
  const ayahNum = Math.max(1, parseInt(ayahStr || "1", 10) || 1);
  const reciter = getReciterById(reciterId);

  const audio = audioElement || new Audio();
  audio.preload = "auto";
  audio.onplay = null;
  audio.onended = null;
  audio.onerror = null;
  audio.ontimeupdate = null;

  let cancelled = false;
  let finished = false;
  let fallbackAttempted = false;

  const prevCancel = (audio as any).__aqliCancel as (() => void) | undefined;
  if (prevCancel) prevCancel();
  (audio as any).__aqliCancel = () => {
    cancelled = true;
    audio.ontimeupdate = null;
    audio.onended = null;
    audio.onerror = null;
    audio.onplay = null;
  };

  const fallbackUrl = getFallbackIbrahimAyahUrl(verseKey);

  const triggerFallback = () => {
    if (cancelled || fallbackAttempted) {
      if (!cancelled) onError?.();
      return;
    }
    fallbackAttempted = true;
    audio.ontimeupdate = null;
    audio.muted = false;
    audio.src = fallbackUrl;
    audio.onplay = () => {
      if (!cancelled) onPlay?.();
    };
    audio.onended = () => {
      if (!cancelled && !finished) {
        finished = true;
        onEnded?.();
      }
    };
    audio.onerror = () => {
      if (!cancelled) onError?.();
    };
    audio.play().catch(() => {
      if (!cancelled) onError?.();
    });
  };

  if (reciter.provider === "mp3quran" && reciter.mp3QuranServer && reciter.mp3QuranTimingReadId) {
    const chapterUrl = getMp3QuranChapterUrl(reciter, surahId)!;
    const readId = reciter.mp3QuranTimingReadId;
    const cachedMap = mp3QuranTimingCache.get(`${readId}:${surahId}`);
    const cachedTiming = resolveMp3QuranAyahTiming(cachedMap, ayahNum);

    const isSameSrc = audio.src === chapterUrl;
    if (!isSameSrc) {
      audio.src = chapterUrl;
    } else {
      audio.pause();
    }

    const seekTo = (sec: number) => {
      const apply = () => {
        if (cancelled) return;
        try {
          if (Math.abs(audio.currentTime - sec) > 0.08) {
            audio.currentTime = sec;
          }
        } catch {
          // ignore if metadata belum siap
        }
      };
      if (audio.readyState >= 1) {
        apply();
      } else {
        audio.addEventListener("loadedmetadata", apply, { once: true });
      }
    };

    const attachEndWatcher = (endSec: number) => {
      if (!Number.isFinite(endSec)) {
        audio.ontimeupdate = null;
        return;
      }
      audio.ontimeupdate = () => {
        if (cancelled || finished) return;
        if (audio.currentTime >= Math.max(0, endSec - 0.04)) {
          finished = true;
          audio.ontimeupdate = null;
          audio.pause();
          onEnded?.();
        }
      };
    };

    if (cachedTiming) {
      seekTo(cachedTiming.startSec);
      attachEndWatcher(cachedTiming.endSec);
    }

    audio.onplay = () => {
      if (!cancelled) onPlay?.();
    };
    audio.onended = () => {
      if (!cancelled && !finished) {
        finished = true;
        audio.ontimeupdate = null;
        onEnded?.();
      }
    };
    audio.onerror = () => {
      triggerFallback();
    };

    if (!cachedTiming) {
      let playNotified = false;
      audio.muted = true;
      audio.onplay = null;

      const playPromise = audio.play();
      void Promise.all([
        fetchMp3QuranSurahTimings(readId, surahId),
        playPromise.catch(() => null),
      ]).then(([timingsMap]) => {
        if (cancelled) return;
        const timing = resolveMp3QuranAyahTiming(timingsMap, ayahNum);
        if (!timing) {
          audio.muted = false;
          triggerFallback();
          return;
        }
        seekTo(timing.startSec);
        attachEndWatcher(timing.endSec);
        audio.muted = false;
        audio.onplay = () => {
          if (!cancelled && !playNotified) {
            playNotified = true;
            onPlay?.();
          }
        };
        if (audio.paused) {
          audio
            .play()
            .then(() => {
              if (!cancelled && !playNotified) {
                playNotified = true;
                onPlay?.();
              }
            })
            .catch(() => triggerFallback());
        } else if (!playNotified) {
          playNotified = true;
          onPlay?.();
        }
      });
    } else {
      audio.muted = false;
      audio.play().catch(() => {
        triggerFallback();
      });
    }

    return audio;
  }

  const primaryUrl = getDirectAyahAudioUrl(reciter.id, verseKey);
  fallbackAttempted = primaryUrl === fallbackUrl;

  audio.muted = false;
  audio.src = primaryUrl;
  audio.onplay = () => {
    if (!cancelled) onPlay?.();
  };
  audio.onended = () => {
    if (!cancelled && !finished) {
      finished = true;
      onEnded?.();
    }
  };
  audio.onerror = () => {
    triggerFallback();
  };
  audio.play().catch(() => {
    triggerFallback();
  });

  return audio;
}
