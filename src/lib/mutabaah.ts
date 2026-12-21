import { DZIKIR_SESI, getKategori, getSesi } from './doa-dzikir';

export const MUTABAAH_POINTS = 5;
export const GUEST_MUTABAAH_HISTORY_KEY = 'mutabaah_guest_logs_history';

export interface GuestMutabaahLog {
  activity_id: string;
  completed: boolean;
  date: string;
}

export interface SimpleStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface MarkMutabaahResult {
  alreadyDone: boolean;
  error: { message?: string } | Error | null;
}

/** Format tanggal YYYY-MM-DD yang dipakai halaman Mutabaah (`todayStr`). */
export function getMutabaahTodayStr(now: Date = new Date()): string {
  return now.toISOString().split('T')[0];
}

/**
 * Normalisasi kolom `date` dari PostgreSQL (`DATE`) ke string `YYYY-MM-DD`.
 * `node-postgres` mem-parsing `DATE` menjadi `Date` tengah malam zona waktu server
 * (mis. `"2026-12-19T17:00:00.000Z"` pada server WIB atau `"2026-12-20T00:00:00.000Z"` pada server UTC).
 * Pergeseran +12 jam memetakan semua zona waktu server (UTC-11..UTC+12) kembali ke tanggal kalender aslinya.
 */
export function normalizeMutabaahDateStr(val: unknown): string {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return new Date(parsed.getTime() + 12 * 60 * 60 * 1000).toISOString().slice(0, 10);
    }
    return trimmed;
  }
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return new Date(val.getTime() + 12 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }
  return '';
}

function resolveStorage(storage?: SimpleStorage | null): SimpleStorage | null {
  if (storage !== undefined) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readGuestMutabaahHistory(storage?: SimpleStorage | null): GuestMutabaahLog[] {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(GUEST_MUTABAAH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is GuestMutabaahLog =>
        !!item &&
        typeof item === 'object' &&
        typeof item.activity_id === 'string' &&
        typeof item.date === 'string' &&
        typeof item.completed === 'boolean'
    );
  } catch {
    return [];
  }
}

/**
 * Simpan status amalan tamu ke localStorage (30 hari terakhir), tanpa menduplikasi
 * baris `(activity_id, date)` yang sama.
 */
export function saveToGuestHistory(
  activityId: string,
  completed: boolean,
  dateStr: string,
  storage?: SimpleStorage | null,
  now: Date = new Date()
): GuestMutabaahLog[] {
  const store = resolveStorage(storage);
  const prev = readGuestMutabaahHistory(store);
  const withoutTarget = prev.filter((l) => !(l.activity_id === activityId && l.date === dateStr));
  const next = completed
    ? [...withoutTarget, { activity_id: activityId, completed: true, date: dateStr }]
    : withoutTarget;

  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const cutoffStr = getMutabaahTodayStr(thirtyDaysAgo);
  const filtered = next.filter((l) => l.date >= cutoffStr);

  if (store) {
    try {
      store.setItem(GUEST_MUTABAAH_HISTORY_KEY, JSON.stringify(filtered));
    } catch {
      // Abaikan bila ruang penyimpanan penuh / diblokir peramban.
    }
  }
  return filtered;
}

/**
 * Tandai amalan tamu selesai secara idempoten (dipakai saat sesi dzikir selesai).
 */
export function markGuestMutabaahDone(
  activityId: string,
  dateStr: string = getMutabaahTodayStr(),
  storage?: SimpleStorage | null,
  now: Date = new Date()
): { alreadyDone: boolean; history: GuestMutabaahLog[] } {
  const store = resolveStorage(storage);
  const current = readGuestMutabaahHistory(store);
  const exists = current.some(
    (l) => l.activity_id === activityId && l.date === dateStr && l.completed
  );
  if (exists) {
    return { alreadyDone: true, history: current };
  }
  const history = saveToGuestHistory(activityId, true, dateStr, store, now);
  return { alreadyDone: false, history };
}

/**
 * Tandai satu aktivitas Mutabaah selesai untuk hari `dateStr` tanpa dobel poin:
 * - Bila baris hari tersebut sudah `completed === true`, tidak menulis ulang & tidak menambah poin.
 * - Bila belum, upsert `completed: true` (`onConflict: 'user_id,activity_id,date'`) lalu tambah +5 poin.
 */
export async function markMutabaahDone(
  dbClient: { from: (table: string) => any },
  userId: string,
  activityId: string,
  dateStr: string = getMutabaahTodayStr()
): Promise<MarkMutabaahResult> {
  const { data: existing, error: readErr } = await dbClient
    .from('mutabaah_logs')
    .select('id, completed')
    .eq('user_id', userId)
    .eq('activity_id', activityId)
    .eq('date', dateStr)
    .maybeSingle();

  if (readErr) {
    return { alreadyDone: false, error: readErr };
  }

  if (existing?.completed === true) {
    return { alreadyDone: true, error: null };
  }

  const { error: upsertErr } = await dbClient
    .from('mutabaah_logs')
    .upsert(
      {
        user_id: userId,
        activity_id: activityId,
        date: dateStr,
        completed: true,
      },
      { onConflict: 'user_id,activity_id,date' }
    );

  if (upsertErr) {
    return { alreadyDone: false, error: upsertErr };
  }

  const { data: userRow, error: userReadErr } = await dbClient
    .from('users')
    .select('points')
    .eq('id', userId)
    .maybeSingle();

  if (!userReadErr) {
    const currentPoints = Number(userRow?.points) || 0;
    await dbClient
      .from('users')
      .update({ points: currentPoints + MUTABAAH_POINTS })
      .eq('id', userId);
  }

  return { alreadyDone: false, error: null };
}

/**
 * Tautan "Baca" dari item Mutabaah ke sesi Hi Dzikir atau kategori Hi Doa terkait.
 * Hanya mengembalikan rute yang sudah tersedia agar tidak pernah menuju 404.
 */
export function getMutabaahReadHref(activityId: string): string | null {
  const linkedSesi = DZIKIR_SESI.find((s) => s.mutabaahActivityId === activityId);
  if (linkedSesi) {
    return `/dzikir/${linkedSesi.id}`;
  }
  if (activityId === 'doa_tidur') {
    if (getSesi('sebelum-tidur')) return '/dzikir/sebelum-tidur';
    return getKategori('tidur-bangun') ? '/doa?k=tidur-bangun' : '/doa';
  }
  if (activityId === 'bangun') {
    if (getSesi('bangun-tidur')) return '/dzikir/bangun-tidur';
    return getKategori('tidur-bangun') ? '/doa?k=tidur-bangun' : '/doa';
  }
  if (activityId === 'doa_harian') {
    return '/doa';
  }
  return null;
}
