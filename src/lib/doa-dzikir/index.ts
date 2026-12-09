import { DOA_KATEGORI } from './doa';
import { DZIKIR_SESI } from './dzikir';
import { QURAN_SEED_ITEMS } from './quran-seed';
import type { DoaKategori, DzikirItem, DzikirSesi, Penggalan, SesiId, TeksUtuh, Varian } from './types';

export * from './types';
export { getAyahWords } from './quran-words';
export {
  validateDataset,
  validateItem,
  KITAB_BUKHARI,
  KITAB_MUSLIM,
  MUTABAAH_ACTIVITY_IDS,
} from './validate';

/** Menu Hi Doa & Hi Dzikir terlihat oleh non-admin. Dinyalakan setelah konten direview (T6). */
export const DOA_DZIKIR_PUBLIC = false;

/** Tombol "Hafalkan" & rute /hafalan aktif. Dinyalakan oleh tiket mode Hafalan (T5). */
export const HAFALAN_ENABLED = false;

export const DZIKIR_ITEMS: DzikirItem[] = [...QURAN_SEED_ITEMS];
export { DZIKIR_SESI, DOA_KATEGORI };

const ITEM_BY_ID = new Map(DZIKIR_ITEMS.map((it) => [it.id, it]));

export const isVisible = (item: DzikirItem, isAdmin: boolean) => isAdmin || item.status === 'reviewed';

export function visibleItems(items: DzikirItem[], isAdmin: boolean): DzikirItem[] {
  return items.filter((it) => isVisible(it, isAdmin));
}

export function getItem(id: string): DzikirItem | undefined {
  return ITEM_BY_ID.get(id);
}

export function getSesi(id: string): DzikirSesi | undefined {
  return DZIKIR_SESI.find((s) => s.id === (id as SesiId));
}

export function getKategori(id: string): DoaKategori | undefined {
  return DOA_KATEGORI.find((k) => k.id === id);
}

export interface SesiEntry {
  item: DzikirItem;
  ulang: number;
  penggalan: Penggalan[];
}

/** Butir sesi yang boleh dilihat pengguna, dengan jumlah ulang dan varian lafaz sesi tersebut. */
export function itemsForSesi(sesi: DzikirSesi, isAdmin: boolean): SesiEntry[] {
  const varian: Varian = sesi.varian ?? 'pagi';
  return sesi.itemIds
    .map((id) => ITEM_BY_ID.get(id))
    .filter((it): it is DzikirItem => !!it && isVisible(it, isAdmin))
    .map((item) => ({
      item,
      ulang: sesi.ulang?.[item.id] ?? item.ulang,
      penggalan: penggalanFor(item, varian),
    }));
}

export function itemsForKategori(kategori: DoaKategori, isAdmin: boolean): DzikirItem[] {
  return kategori.itemIds
    .map((id) => ITEM_BY_ID.get(id))
    .filter((it): it is DzikirItem => !!it && isVisible(it, isAdmin));
}

export function penggalanFor(item: DzikirItem, varian: Varian = 'pagi'): Penggalan[] {
  return varian === 'petang' && item.penggalanPetang ? item.penggalanPetang : item.penggalan;
}

export function teksUtuh(item: DzikirItem, varian: Varian = 'pagi'): TeksUtuh {
  const list = penggalanFor(item, varian);
  return {
    arab: list.map((p) => p.arab).join(' '),
    latin: list.map((p) => p.latin).join(' '),
    terjemah: list.map((p) => p.terjemah).join(' '),
  };
}

/** Huruf kecil, tanpa diakritik latin (ḥ, ā, ʿ), tanpa tanda baca/apostrof. */
export function normalizeSearch(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’‘`ʿʾ\-]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface HasilCari {
  item: DzikirItem;
  kategori: DoaKategori;
}

/** Cari doa lintas kategori pada judul, latin, dan terjemah. */
export function searchDoa(query: string, isAdmin: boolean): HasilCari[] {
  const q = normalizeSearch(query);
  if (!q) return [];
  const seen = new Set<string>();
  const out: HasilCari[] = [];
  for (const kategori of DOA_KATEGORI) {
    for (const item of itemsForKategori(kategori, isAdmin)) {
      if (seen.has(item.id)) continue;
      const t = teksUtuh(item);
      const hay = normalizeSearch(`${item.judul} ${t.latin} ${t.terjemah}`);
      if (hay.includes(q)) {
        seen.add(item.id);
        out.push({ item, kategori });
      }
    }
  }
  return out;
}

/** Label sumber untuk kartu, mis. "QS. Al-Ikhlas: 1–4" atau "HR. Abu Dawud no. 5088 · Dishahihkan Al-Albani (…)". */
export function labelSumber(item: DzikirItem): string {
  const s = item.sumber;
  if (s.jenis === 'quran') {
    const ayat = s.ayatAwal === s.ayatAkhir ? `${s.ayatAwal}` : `${s.ayatAwal}–${s.ayatAkhir}`;
    return `QS. ${s.namaSurah}: ${ayat}`;
  }
  const base = `${s.kitab} no. ${s.nomor}`;
  const p = item.penilaian;
  return p ? `${base} · Dishahihkan Al-Albani (${p.kitab} no. ${p.nomor})` : base;
}
