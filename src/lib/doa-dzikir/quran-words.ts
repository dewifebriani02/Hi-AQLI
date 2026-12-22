import type { Kata } from './types';

/**
 * Arti per kata untuk ayat Al-Qur'an dari API kata per kata quran.com
 * (endpoint yang sama dengan soal "Terjemah Per Kata" Hi Tikrar).
 * Hasil di-cache di memori; kegagalan mengembalikan [] agar UI bisa
 * menampilkan teks biasa tanpa error.
 */
const cache = new Map<string, Promise<Kata[]>>();

const clean = (t?: string) => (t || '').replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim();

async function load(surah: number, ayat: number): Promise<Kata[]> {
  const url =
    `https://api.quran.com/api/v4/verses/by_key/${surah}:${ayat}?language=id&words=true` +
    `&word_fields=text_uthmani&word_translation_language=id`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const words: any[] = json?.verse?.words || [];
  return words
    .filter((w) => w?.char_type_name === 'word' && w?.text_uthmani)
    .map((w) => ({ ar: String(w.text_uthmani), arti: clean(w.translation?.text) }))
    .filter((k) => k.arti.length > 0 && k.arti !== '???');
}

export function getAyahWords(surah: number, ayat: number): Promise<Kata[]> {
  const key = `${surah}:${ayat}`;
  let p = cache.get(key);
  if (!p) {
    p = load(surah, ayat).catch(() => {
      cache.delete(key);
      return [];
    });
    cache.set(key, p);
  }
  return p;
}
