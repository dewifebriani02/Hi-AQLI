/**
 * Akses localStorage yang aman: semua halaman Hi Doa & Hi Dzikir tetap
 * berjalan bila storage diblokir (mode privat, situs data dibersihkan).
 */
export function readLocal(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeLocal(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Storage opsional. */
  }
}

export function readJson<T>(key: string, fallback: T): T {
  const raw = readLocal(key);
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const STORE_KEYS = {
  /** Sakelar "Tampilkan arti per kata", dipakai bersama Hi Doa & Hi Dzikir. */
  arti: 'hi-doa:v1:arti',
  favorit: 'hi-doa:v1:favorit',
  /** Latin & terjemah terlipat/terbuka di pembaca dzikir. */
  dzikirLatin: 'hi-dzikir:v1:pref:latin',
  dzikirTerjemah: 'hi-dzikir:v1:pref:terjemah',
} as const;

/** Event yang dipancarkan pembaca saat satu sesi dzikir tuntas (disambungkan ke Mutabaah di T4). */
export const SESI_SELESAI_EVENT = 'hi-dzikir:sesi-selesai';
export interface SesiSelesaiDetail {
  sesiId: string;
  day: string;
  mutabaahActivityId?: string;
}
