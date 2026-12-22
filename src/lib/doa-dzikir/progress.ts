import type { SesiEntry } from './index';

export interface DzikirProgress { index: number; counts: Record<string, number> }
export const PROGRESS_PREFIX = 'hi-dzikir:v1:';
export function localDay(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function progressKey(day: string, sesiId: string) { return `${PROGRESS_PREFIX}${day}:${sesiId}`; }
export function parseProgress(raw: string | null, entries: SesiEntry[]): DzikirProgress {
  const fresh: DzikirProgress = { index: 0, counts: {} };
  try {
    const value = JSON.parse(raw || 'null');
    if (!value || typeof value !== 'object') return fresh;
    const counts: Record<string, number> = {};
    for (const { item, ulang } of entries) {
      const count = value.counts?.[item.id];
      counts[item.id] = Number.isInteger(count) && count >= 0 ? Math.min(count, ulang) : 0;
    }
    const index = Number.isInteger(value.index) && value.index >= 0 && value.index < entries.length ? value.index : 0;
    return { index, counts };
  } catch { return fresh; }
}
export function completedCount(progress: DzikirProgress, entries: SesiEntry[]) {
  return entries.filter(({ item, ulang }) => (progress.counts[item.id] || 0) >= ulang).length;
}
export function readProgress(day: string, sesiId: string, entries: SesiEntry[]): DzikirProgress {
  try { return parseProgress(localStorage.getItem(progressKey(day, sesiId)), entries); }
  catch { return parseProgress(null, entries); }
}
export function writeProgress(day: string, sesiId: string, progress: DzikirProgress) {
  try { localStorage.setItem(progressKey(day, sesiId), JSON.stringify(progress)); } catch { /* Storage is optional. */ }
}
export function cleanOldProgress(day: string) {
  try {
    const old = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(PROGRESS_PREFIX) && !key.startsWith(`${PROGRESS_PREFIX}${day}:`)) old.push(key);
    }
    old.forEach(key => localStorage.removeItem(key));
  } catch { /* Storage is optional. */ }
}
export interface PrayerWindow { Fajr: string; Dhuhr: string; Asr: string; Isha: string }
function minutes(time: string): number {
  const match = /^(\d{2}):(\d{2})/.exec(time);
  if (!match || +match[1] > 23 || +match[2] > 59) return NaN;
  return +match[1] * 60 + +match[2];
}
export function highlightedSession(date: Date, timings?: PrayerWindow): 'pagi' | 'petang' | undefined {
  const now = date.getHours() * 60 + date.getMinutes();
  const values = timings && [timings.Fajr, timings.Dhuhr, timings.Asr, timings.Isha].map(minutes);
  const [fajr, dhuhr, asr, isha] = values?.every(Number.isFinite) ? values : [240, 660, 900, 1170];
  if (now >= fajr && now < dhuhr) return 'pagi';
  if (now >= asr && now < isha) return 'petang';
}
