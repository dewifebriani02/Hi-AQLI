import type { DoaKategori, DzikirItem, DzikirSesi, Penggalan } from './types';

export const KITAB_BUKHARI = 'Shahih Al-Bukhari';
export const KITAB_MUSLIM = 'Shahih Muslim';

export const DERAJAT_DITERIMA = ['quran', 'shahih'] as const;
export const HUKUM_ALBANI_DITERIMA = ['shahih', 'shahih lighairihi', 'hasan shahih'] as const;

/**
 * Id aktivitas Mutabaah yang boleh ditautkan dari sesi dzikir.
 * Disalin dari `baseActivities` di src/app/mutabaah/page.tsx — perbarui bila daftar itu berubah.
 */
export const MUTABAAH_ACTIVITY_IDS = [
  'bangun',
  'dzikir_pagi',
  'dzikir_petang',
  'doa_tidur',
  'doa_harian',
  'ayat_kursi',
  'tasbih_100',
  'istighfar',
] as const;

const ARABIC_CHAR_RE = /[؀-ۿ]/;

export const normalizeSpaces = (s: string) => s.replace(/\s+/g, ' ').trim();

function validatePenggalanList(
  list: Penggalan[],
  label: string,
  wajibKata: boolean,
  errors: string[]
) {
  list.forEach((p, i) => {
    const where = `${label} penggalan #${i + 1}`;
    if (!p.arab || !ARABIC_CHAR_RE.test(p.arab)) errors.push(`${where}: teks Arab kosong/tidak berhuruf Arab`);
    if (!p.latin?.trim()) errors.push(`${where}: latin kosong`);
    if (!p.terjemah?.trim()) errors.push(`${where}: terjemah kosong`);
    if (wajibKata && (!p.kata || p.kata.length === 0)) {
      errors.push(`${where}: arti per kata wajib untuk hadits berstatus reviewed`);
    }
    if (p.kata) {
      const joined = normalizeSpaces(p.kata.map((k) => k.ar).join(' '));
      if (joined !== normalizeSpaces(p.arab)) {
        errors.push(`${where}: gabungan kata[].ar tidak sama dengan lafaz penggalan`);
      }
      p.kata.forEach((k, j) => {
        if (!k.arti?.trim()) errors.push(`${where}: arti kata #${j + 1} kosong`);
      });
    }
  });
}

export function validateItem(item: DzikirItem): string[] {
  const errors: string[] = [];
  const label = `[${item.id}]`;

  if (!item.id?.trim()) errors.push(`${label}: id kosong`);
  if (!item.judul?.trim()) errors.push(`${label}: judul kosong`);
  if (!Number.isInteger(item.ulang) || item.ulang < 1) errors.push(`${label}: ulang harus bilangan bulat ≥ 1`);

  if (!(DERAJAT_DITERIMA as readonly string[]).includes(item.derajat)) {
    errors.push(`${label}: derajat "${item.derajat}" tidak diterima (hanya quran/shahih menurut Al-Albani)`);
  }

  const s = item.sumber as any;
  if (s?.jenis === 'quran') {
    if (item.derajat !== 'quran') errors.push(`${label}: sumber ayat harus berderajat "quran"`);
    if (!Number.isInteger(s.surah) || s.surah < 1 || s.surah > 114) errors.push(`${label}: nomor surah tidak valid`);
    if (!s.namaSurah?.trim()) errors.push(`${label}: nama surah kosong`);
    if (!Number.isInteger(s.ayatAwal) || !Number.isInteger(s.ayatAkhir) || s.ayatAwal < 1 || s.ayatAkhir < s.ayatAwal) {
      errors.push(`${label}: rentang ayat tidak valid`);
    }
  } else if (s?.jenis === 'hadits') {
    if (item.derajat === 'quran') errors.push(`${label}: hadits tidak boleh berderajat "quran"`);
    if (!s.kitab?.trim() || !s.nomor?.toString().trim()) errors.push(`${label}: sumber hadits wajib kitab + nomor`);
    const diBukhariMuslim = s.kitab === KITAB_BUKHARI || s.kitab === KITAB_MUSLIM;
    if (!diBukhariMuslim) {
      const p = item.penilaian as any;
      if (!p) {
        errors.push(`${label}: hadits di luar Bukhari/Muslim wajib penilaian Al-Albani`);
      } else {
        if (p.ulama !== 'Al-Albani') errors.push(`${label}: penilai harus Al-Albani`);
        if (!p.kitab?.trim() || !p.nomor?.toString().trim()) errors.push(`${label}: penilaian wajib kitab + nomor`);
        if (!(HUKUM_ALBANI_DITERIMA as readonly string[]).includes(p.hukum)) {
          errors.push(`${label}: hukum Al-Albani "${p.hukum}" tidak diterima`);
        }
      }
    }
  } else {
    errors.push(`${label}: sumber wajib (ayat atau hadits)`);
  }

  if (item.reviewedBy !== undefined && !item.reviewedBy.trim()) {
    errors.push(`${label}: reviewedBy tidak boleh string kosong`);
  }

  if (!Array.isArray(item.penggalan) || item.penggalan.length === 0) {
    errors.push(`${label}: penggalan kosong`);
  } else {
    const wajibKata = s?.jenis === 'hadits' && item.status === 'reviewed';
    validatePenggalanList(item.penggalan, label, wajibKata, errors);
    if (item.penggalanPetang) {
      if (item.penggalanPetang.length !== item.penggalan.length) {
        errors.push(`${label}: penggalanPetang harus sama panjang dengan penggalan`);
      }
      validatePenggalanList(item.penggalanPetang, `${label} (petang)`, wajibKata, errors);
    }
  }

  return errors;
}

export function validateDataset(
  items: DzikirItem[],
  sesi: DzikirSesi[],
  kategori: DoaKategori[]
): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  items.forEach((it) => {
    if (ids.has(it.id)) errors.push(`[${it.id}]: id ganda`);
    ids.add(it.id);
    errors.push(...validateItem(it));
  });

  const sesiIds = new Set<string>();
  sesi.forEach((s) => {
    if (sesiIds.has(s.id)) errors.push(`sesi ${s.id}: id ganda`);
    sesiIds.add(s.id);
    s.itemIds.forEach((id) => {
      if (!ids.has(id)) errors.push(`sesi ${s.id}: butir "${id}" tidak ada`);
    });
    Object.entries(s.ulang || {}).forEach(([id, n]) => {
      if (!s.itemIds.includes(id)) errors.push(`sesi ${s.id}: ulang khusus untuk "${id}" yang tidak ada di sesi`);
      if (!Number.isInteger(n) || n < 1) errors.push(`sesi ${s.id}: ulang khusus "${id}" harus ≥ 1`);
    });
    if (s.mutabaahActivityId && !(MUTABAAH_ACTIVITY_IDS as readonly string[]).includes(s.mutabaahActivityId)) {
      errors.push(`sesi ${s.id}: mutabaahActivityId "${s.mutabaahActivityId}" tidak dikenal`);
    }
  });

  const katIds = new Set<string>();
  kategori.forEach((k) => {
    if (katIds.has(k.id)) errors.push(`kategori ${k.id}: id ganda`);
    katIds.add(k.id);
    k.itemIds.forEach((id) => {
      if (!ids.has(id)) errors.push(`kategori ${k.id}: butir "${id}" tidak ada`);
    });
  });

  return errors;
}
