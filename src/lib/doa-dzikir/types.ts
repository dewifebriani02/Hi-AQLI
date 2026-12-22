/**
 * Tipe data Hi Doa & Hi Dzikir.
 *
 * Standar derajat: hanya ayat Al-Qur'an dan hadits yang shahih menurut
 * Syaikh Al-Albani (atau terdapat dalam Shahih Al-Bukhari / Shahih Muslim).
 * Hadits yang hanya dinilai hasan, dha'if, atau maudhu' tidak dimasukkan.
 */

export type Derajat = 'quran' | 'shahih';

/** Hukum Al-Albani yang diterima. */
export type HukumAlbani = 'shahih' | 'shahih lighairihi' | 'hasan shahih';

export type StatusReview = 'draft' | 'reviewed';

/** Satu kata Arab beserta artinya dalam konteks lafaz. */
export interface Kata {
  ar: string;
  arti: string;
}

/**
 * Potongan lafaz. Dipakai sebagai satuan baca sekaligus "blok" Tikrar
 * pada mode Hafalan.
 */
export interface Penggalan {
  arab: string;
  latin: string;
  terjemah: string;
  /** Wajib untuk butir hadits berstatus reviewed. Untuk ayat boleh kosong (diambil dari API). */
  kata?: Kata[];
}

export interface SumberQuran {
  jenis: 'quran';
  surah: number;
  namaSurah: string;
  ayatAwal: number;
  ayatAkhir: number;
}

export interface SumberHadits {
  jenis: 'hadits';
  /** Nama kitab induk, mis. KITAB_BUKHARI, KITAB_MUSLIM, 'Sunan Abi Dawud'. */
  kitab: string;
  nomor: string;
  perawi?: string;
}

export type Sumber = SumberQuran | SumberHadits;

export interface PenilaianAlbani {
  ulama: 'Al-Albani';
  /** Kitab penilaian, mis. 'Shahih Al-Kalim Ath-Thayyib'. */
  kitab: string;
  nomor: string;
  hukum: HukumAlbani;
}

export interface DzikirItem {
  id: string;
  judul: string;
  penggalan: Penggalan[];
  /** Varian lafaz petang (mis. أمسينا), panjang harus sama dengan `penggalan`. */
  penggalanPetang?: Penggalan[];
  /** Jumlah ulang bawaan saat dibaca. */
  ulang: number;
  sumber: Sumber;
  derajat: Derajat;
  /** Wajib untuk hadits di luar Shahih Al-Bukhari / Shahih Muslim. */
  penilaian?: PenilaianAlbani;
  fadhilah?: string;
  catatan?: string;
  status: StatusReview;
  reviewedBy?: string;
}

export type SesiId =
  | 'pagi'
  | 'petang'
  | 'setelah-shalat'
  | 'sebelum-tidur'
  | 'bangun-tidur'
  | 'mutlak';

export type Varian = 'pagi' | 'petang';

export interface DzikirSesi {
  id: SesiId;
  judul: string;
  waktu: string;
  itemIds: string[];
  /** Jumlah ulang khusus sesi ini bila berbeda dari `DzikirItem.ulang`. */
  ulang?: Record<string, number>;
  varian?: Varian;
  mutabaahActivityId?: string;
}

export interface DoaKategori {
  id: string;
  judul: string;
  /** Nama ikon lucide-react. */
  ikon: string;
  itemIds: string[];
}

/** Teks utuh hasil penggabungan penggalan. */
export interface TeksUtuh {
  arab: string;
  latin: string;
  terjemah: string;
}
