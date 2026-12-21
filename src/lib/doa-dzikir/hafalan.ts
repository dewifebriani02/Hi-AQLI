import { QUIZ_PASS_PERCENT } from '../tikrar-steps';
import { readJson, writeLocal } from './local-store';
import { QURAN_SEED_ITEMS } from './quran-seed';
import { getAyahWords } from './quran-words';
import type { DzikirItem, Kata, Penggalan } from './types';

// ============================================================================
// Konstanta Mode Hafalan Metode Tikrar (satu sumber kebenaran)
// ============================================================================

export const TARGET_PENGGALAN = 20;
export const TARGET_GABUNG = 10;
export const TARGET_MURAJAAH = 5;
export const BLUR_SETELAH = 0.5;
export const LULUS_PERSEN = QUIZ_PASS_PERCENT;
export const POIN_LULUS_HAFALAN = 10;

export const GUEST_HAFALAN_KEY_PREFIX = 'hi-hafalan:v1:';

// ============================================================================
// Tipe Langkah & Progres Hafalan
// ============================================================================

export type HafalanStatus = 'belajar' | 'ujian' | 'hafal';

export type HafalanStepKind = 'pahami' | 'penggalan' | 'gabung' | 'ujian';

export interface HafalanStep {
  index: number;
  key: string;
  kind: HafalanStepKind;
  label: string;
  shortLabel: string;
  target: number;
  /** Indeks penggalan (0-based) pada `item.penggalan` (selalu varian pagi). */
  penggalanIndices: number[];
}

export interface HafalanProgress {
  itemId: string;
  understood: boolean;
  stepCounts: Record<string, number>;
  status: HafalanStatus;
  quizBest: number | null;
  hafalAt: string | null;
  lastMurajaahAt: string | null;
  murajaahCount: number;
  updatedAt: string | null;
}

export type HafalanProgressLike = Pick<HafalanProgress, 'understood' | 'stepCounts'> & {
  status?: HafalanStatus | null;
  hafalAt?: string | null;
};

// ============================================================================
// Langkah Tikrar Doa & Dzikir
// ============================================================================

/**
 * Bangun urutan langkah hafalan untuk satu butir doa/dzikir.
 * Selalu menggunakan `item.penggalan` (varian pagi); varian petang hanya untuk dibaca.
 *
 * - 1 penggalan : `pahami`, `p1`, `ujian`
 * - n penggalan : `pahami`, `p1`, `p2`, `g1_2`, ..., `p{n}`, `g1_{n}`, `ujian`
 */
export function buildSteps(item: Pick<DzikirItem, 'penggalan'>): HafalanStep[] {
  const n = Math.max(1, item.penggalan.length);
  const allIndices = Array.from({ length: n }, (_, idx) => idx);
  const raw: Omit<HafalanStep, 'index'>[] = [
    {
      key: 'pahami',
      kind: 'pahami',
      label: 'Pahami Makna',
      shortLabel: 'Pahami',
      target: 1,
      penggalanIndices: allIndices,
    },
  ];

  for (let i = 1; i <= n; i++) {
    raw.push({
      key: `p${i}`,
      kind: 'penggalan',
      label: n === 1 ? 'Tikrar Lafaz' : `Penggalan ${i}`,
      shortLabel: `P${i}`,
      target: TARGET_PENGGALAN,
      penggalanIndices: [i - 1],
    });

    if (i >= 2) {
      raw.push({
        key: `g1_${i}`,
        kind: 'gabung',
        label: i === n ? `Gabung Seluruh Lafaz (P1–${i})` : `Gabung Penggalan 1–${i}`,
        shortLabel: `P1–${i}`,
        target: TARGET_GABUNG,
        penggalanIndices: Array.from({ length: i }, (_, k) => k),
      });
    }
  }

  raw.push({
    key: 'ujian',
    kind: 'ujian',
    label: 'Ujian Hafalan',
    shortLabel: 'Ujian',
    target: 1,
    penggalanIndices: allIndices,
  });

  return raw.map((step, index) => ({ ...step, index }));
}

export function createEmptyHafalanProgress(itemId: string): HafalanProgress {
  return {
    itemId,
    understood: false,
    stepCounts: {},
    status: 'belajar',
    quizBest: null,
    hafalAt: null,
    lastMurajaahAt: null,
    murajaahCount: 0,
    updatedAt: null,
  };
}

export function getStepCount(
  step: Pick<HafalanStep, 'key' | 'kind'>,
  progress: HafalanProgressLike | null | undefined
): number {
  if (!progress) return 0;
  if (step.kind === 'pahami') return progress.understood ? 1 : 0;
  if (step.kind === 'ujian') return progress.status === 'hafal' || Boolean(progress.hafalAt) ? 1 : 0;
  const raw = Number(progress.stepCounts?.[step.key]);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
}

export function isStepCompleted(
  step: Pick<HafalanStep, 'key' | 'kind' | 'target'>,
  progress: HafalanProgressLike | null | undefined
): boolean {
  if (!progress) return false;
  if (step.kind === 'pahami') return Boolean(progress.understood);
  if (step.kind === 'ujian') return progress.status === 'hafal' || Boolean(progress.hafalAt);
  return getStepCount(step, progress) >= step.target;
}

export function isStepUnlocked(
  steps: readonly HafalanStep[],
  stepIndex: number,
  progress: HafalanProgressLike | null | undefined
): boolean {
  if (stepIndex <= 0) return true;
  if (stepIndex >= steps.length) return false;
  if (progress?.status === 'hafal' || Boolean(progress?.hafalAt)) return true;
  for (let i = 0; i < stepIndex; i++) {
    if (!isStepCompleted(steps[i], progress)) return false;
  }
  return true;
}

export function arePreQuizStepsComplete(
  item: Pick<DzikirItem, 'penggalan'>,
  progress: HafalanProgressLike | null | undefined
): boolean {
  const steps = buildSteps(item);
  return steps.every((s) => (s.kind === 'ujian' ? true : isStepCompleted(s, progress)));
}

export function deriveHafalanStatus(
  item: Pick<DzikirItem, 'penggalan'>,
  progress: HafalanProgressLike | null | undefined
): HafalanStatus {
  if (progress?.status === 'hafal' || Boolean(progress?.hafalAt)) return 'hafal';
  if (arePreQuizStepsComplete(item, progress)) return 'ujian';
  return 'belajar';
}

/** Langkah aktif pertama yang belum selesai (atau `ujian` bila sudah siap ujian / hafal). */
export function getActiveStep(
  item: Pick<DzikirItem, 'penggalan'>,
  progress: HafalanProgressLike | null | undefined
): HafalanStep {
  const steps = buildSteps(item);
  for (const step of steps) {
    if (!isStepCompleted(step, progress)) return step;
  }
  return steps[steps.length - 1];
}

/** Kunci langkah gabung terakhir (atau `p1` untuk butir 1 penggalan) saat tombol "Ulangi gabung" ditekan. */
export function getLastGabungStepKey(item: Pick<DzikirItem, 'penggalan'>): string {
  const steps = buildSteps(item);
  for (let i = steps.length - 1; i >= 0; i--) {
    if (steps[i].kind === 'gabung') return steps[i].key;
  }
  for (let i = steps.length - 1; i >= 0; i--) {
    if (steps[i].kind === 'penggalan') return steps[i].key;
  }
  return 'p1';
}

/** Persentase penyelesaian langkah sebelum ujian (0..100). */
export function computePreQuizPercent(
  item: Pick<DzikirItem, 'penggalan'>,
  progress: HafalanProgressLike | null | undefined
): number {
  if (!progress) return 0;
  if (progress.status === 'hafal' || Boolean(progress.hafalAt)) return 100;
  const preQuiz = buildSteps(item).filter((s) => s.kind !== 'ujian');
  if (preQuiz.length === 0) return 100;
  let sum = 0;
  for (const s of preQuiz) {
    if (s.kind === 'pahami') {
      sum += progress.understood ? 1 : 0;
    } else {
      sum += Math.min(1, getStepCount(s, progress) / s.target);
    }
  }
  return Math.round((sum / preQuiz.length) * 100);
}

/** Apakah teks Arab perlu di-blur pada hitungan saat ini (`count >= BLUR_SETELAH * target`). */
export function shouldBlurAtCount(count: number, target: number): boolean {
  return target > 0 && count >= BLUR_SETELAH * target;
}

export function hasHafalanStarted(progress: HafalanProgress | null | undefined): boolean {
  if (!progress) return false;
  if (progress.understood || progress.status === 'ujian' || progress.status === 'hafal' || progress.hafalAt) {
    return true;
  }
  return Object.values(progress.stepCounts || {}).some((v) => Number(v) > 0);
}

// ============================================================================
// Validasi & Transisi Patch Progres (dipakai bersama oleh API server & klien)
// ============================================================================

export interface HafalanPatchInput {
  understood?: unknown;
  stepKey?: unknown;
  count?: unknown;
  stepCounts?: unknown;
}

export type ValidatedPatchResult =
  | { ok: true; understood?: boolean; updates: Record<string, number> }
  | { ok: false; error: string };

/**
 * Validasi payload POST progres:
 * - menolak `stepKey` yang tidak ada di `buildSteps(item)` (atau bukan langkah hitungan)
 * - menolak `count` di luar `0 .. target * 3`
 */
export function validateHafalanPatch(
  item: Pick<DzikirItem, 'penggalan'>,
  input: HafalanPatchInput
): ValidatedPatchResult {
  const steps = buildSteps(item);
  const stepMap = new Map(steps.map((s) => [s.key, s]));
  const updates: Record<string, number> = {};

  let understood: boolean | undefined;
  if (input.understood !== undefined) {
    if (typeof input.understood !== 'boolean') {
      return { ok: false, error: 'Nilai understood harus boolean.' };
    }
    understood = input.understood;
  }

  const checkOne = (rawKey: unknown, rawCount: unknown): string | null => {
    if (typeof rawKey !== 'string' || !rawKey.trim()) {
      return 'stepKey tidak valid.';
    }
    const step = stepMap.get(rawKey);
    if (!step || (step.kind !== 'penggalan' && step.kind !== 'gabung')) {
      return `Langkah "${rawKey}" tidak dikenal pada butir ini.`;
    }
    if (typeof rawCount !== 'number' || !Number.isInteger(rawCount)) {
      return `Hitungan untuk "${rawKey}" harus bilangan bulat.`;
    }
    const maxAllowed = step.target * 3;
    if (rawCount < 0 || rawCount > maxAllowed) {
      return `Hitungan untuk "${rawKey}" harus di antara 0 sampai ${maxAllowed}.`;
    }
    updates[rawKey] = Math.max(updates[rawKey] ?? 0, rawCount);
    return null;
  };

  if (input.stepKey !== undefined || input.count !== undefined) {
    const err = checkOne(input.stepKey, input.count);
    if (err) return { ok: false, error: err };
  }

  if (input.stepCounts !== undefined) {
    if (!input.stepCounts || typeof input.stepCounts !== 'object' || Array.isArray(input.stepCounts)) {
      return { ok: false, error: 'stepCounts harus berupa objek.' };
    }
    for (const [k, v] of Object.entries(input.stepCounts as Record<string, unknown>)) {
      const err = checkOne(k, v);
      if (err) return { ok: false, error: err };
    }
  }

  return { ok: true, understood, updates };
}

/**
 * Terapkan patch ke progres saat ini:
 * - langkah yang sudah selesai dapat diulang tanpa mengurangi hitungan yang tersimpan (`Math.max`)
 * - langkah hanya boleh memiliki hitungan > 0 bila semua langkah sebelumnya sudah selesai
 */
export function applyHafalanPatch(
  item: Pick<DzikirItem, 'id' | 'penggalan'>,
  prev: HafalanProgress | null | undefined,
  input: HafalanPatchInput,
  nowIso: string = new Date().toISOString()
): { ok: true; progress: HafalanProgress } | { ok: false; error: string } {
  const validated = validateHafalanPatch(item, input);
  if (!validated.ok) return validated;

  const base = prev ? { ...prev, stepCounts: { ...prev.stepCounts } } : createEmptyHafalanProgress(item.id);
  const nextUnderstood = base.understood || Boolean(validated.understood);
  const nextCounts: Record<string, number> = {};

  const steps = buildSteps(item);
  for (const s of steps) {
    if (s.kind !== 'penggalan' && s.kind !== 'gabung') continue;
    const prevVal = Math.max(0, Math.floor(Number(base.stepCounts[s.key]) || 0));
    const incoming = validated.updates[s.key];
    if (incoming !== undefined) {
      nextCounts[s.key] = Math.max(prevVal, incoming);
    } else if (prevVal > 0) {
      nextCounts[s.key] = prevVal;
    }
  }

  const candidate: HafalanProgress = {
    ...base,
    itemId: item.id,
    understood: nextUnderstood,
    stepCounts: nextCounts,
    updatedAt: nowIso,
  };

  // Pastikan urutan buka langkah tidak dilompati untuk setiap kunci yang baru dinaikkan > 0
  if (candidate.status !== 'hafal' && !candidate.hafalAt) {
    for (const [k, v] of Object.entries(validated.updates)) {
      if (v <= 0) continue;
      const idx = steps.findIndex((s) => s.key === k);
      if (idx > 0 && !isStepUnlocked(steps, idx, candidate)) {
        return { ok: false, error: `Langkah "${k}" belum terbuka; selesaikan langkah sebelumnya terlebih dahulu.` };
      }
    }
  }

  candidate.status = deriveHafalanStatus(item, candidate);
  return { ok: true, progress: candidate };
}

// ============================================================================
// Pengelompokan Daftar Hafalanku (/hafalan)
// ============================================================================

export interface HafalanListEntry {
  item: DzikirItem;
  progress: HafalanProgress;
  percent: number;
}

export interface GroupedHafalanList {
  sedangDihafal: HafalanListEntry[];
  siapUjian: HafalanListEntry[];
  sudahHafal: HafalanListEntry[];
}

function toTimestampOrMin(iso: string | null | undefined): number {
  if (!iso) return Number.NEGATIVE_INFINITY;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : Number.NEGATIVE_INFINITY;
}

/**
 * Kelompokkan butir yang sudah memiliki progres menjadi:
 * 1. `sedangDihafal` (dengan `%` langkah)
 * 2. `siapUjian`
 * 3. `sudahHafal` — diurutkan dari `lastMurajaahAt` paling lama (belum pernah murajaah paling atas)
 */
export function groupHafalanEntries(
  items: readonly DzikirItem[],
  progressById: Record<string, HafalanProgress | undefined>
): GroupedHafalanList {
  const sedangDihafal: HafalanListEntry[] = [];
  const siapUjian: HafalanListEntry[] = [];
  const sudahHafal: HafalanListEntry[] = [];

  for (const item of items) {
    const raw = progressById[item.id];
    if (!hasHafalanStarted(raw) || !raw) continue;
    const status = deriveHafalanStatus(item, raw);
    const normalized: HafalanProgress = { ...raw, status };
    const percent = computePreQuizPercent(item, normalized);
    const entry: HafalanListEntry = { item, progress: normalized, percent };

    if (status === 'hafal') {
      sudahHafal.push(entry);
    } else if (status === 'ujian') {
      siapUjian.push(entry);
    } else {
      sedangDihafal.push(entry);
    }
  }

  sudahHafal.sort((a, b) => {
    const ma = toTimestampOrMin(a.progress.lastMurajaahAt);
    const mb = toTimestampOrMin(b.progress.lastMurajaahAt);
    if (ma !== mb) return ma - mb;
    const ha = toTimestampOrMin(a.progress.hafalAt);
    const hb = toTimestampOrMin(b.progress.hafalAt);
    if (ha !== hb) return ha - hb;
    return a.item.judul.localeCompare(b.item.judul, 'id');
  });

  sedangDihafal.sort((a, b) => b.percent - a.percent || a.item.judul.localeCompare(b.item.judul, 'id'));
  siapUjian.sort((a, b) => a.item.judul.localeCompare(b.item.judul, 'id'));

  return { sedangDihafal, siapUjian, sudahHafal };
}

// ============================================================================
// Pengayaan Kata Ayat Al-Qur'an (`getAyahWords`)
// ============================================================================

/**
 * Untuk butir ayat Al-Qur'an yang `penggalan.kata`-nya belum terisi di dataset,
 * muat kata beserta artinya dari `getAyahWords` lalu petakan sesuai jumlah token tiap penggalan.
 */
export async function ensureItemWords(item: DzikirItem): Promise<DzikirItem> {
  if (item.sumber.jenis !== 'quran') return item;
  if (item.penggalan.every((p) => p.kata && p.kata.length > 0)) return item;

  const { surah, ayatAwal, ayatAkhir } = item.sumber;
  const ayahNumbers: number[] = [];
  for (let a = ayatAwal; a <= ayatAkhir; a++) ayahNumbers.push(a);

  const perAyah = await Promise.all(ayahNumbers.map((a) => getAyahWords(surah, a)));
  if (perAyah.every((arr) => arr.length === 0)) return item;

  // Kasus 1: 1 penggalan = 1 ayat
  if (item.penggalan.length === perAyah.length) {
    return {
      ...item,
      penggalan: item.penggalan.map((p, idx) =>
        p.kata?.length ? p : { ...p, kata: perAyah[idx].length ? perAyah[idx] : p.kata }
      ),
    };
  }

  // Kasus 2: 1 ayat dipecah menjadi beberapa penggalan — bagi sekuensial sesuai jumlah kata Arab
  const flatWords = perAyah.flat();
  let cursor = 0;
  const enriched: Penggalan[] = item.penggalan.map((p) => {
    const tokenCount = splitArabicTokens(p.arab).length;
    if (p.kata?.length) {
      cursor += p.kata.length;
      return p;
    }
    const slice = flatWords.slice(cursor, cursor + tokenCount);
    cursor += tokenCount;
    return slice.length > 0 ? { ...p, kata: slice } : p;
  });

  return { ...item, penggalan: enriched };
}

// ============================================================================
// Pembuat Soal (`buildQuiz`) & Penilaian (`gradeQuiz`)
// ============================================================================

export type HafalanQuizKind =
  | 'lengkapi_lafaz'
  | 'urutkan_penggalan'
  | 'arti_kata'
  | 'terjemah_penggalan';

export interface HafalanQuizQuestion {
  id: string;
  kind: HafalanQuizKind;
  prompt: string;
  /** Lafaz Arab konteks (dengan titik-titik pada lengkapi_lafaz, atau penggalan utuh). */
  arabicContext?: string;
  /** Token-token penggalan untuk menyorot kata yang ditanyakan secara tepat di UI. */
  contextTokens?: string[];
  /** Indeks token yang ditanyakan / dihilangkan di dalam `contextTokens`. */
  targetWordIndex?: number;
  /** Kata Arab yang ditanyakan pada `arti_kata`. */
  highlightWord?: string;
  /** Daftar pilihan unik (4 opsi untuk pilihan ganda; k penggalan acak untuk `urutkan_penggalan`). */
  options: string[];
  /**
   * Jawaban benar tunggal:
   * - Pilihan ganda: indeks `0..3` ke dalam `options`
   * - `urutkan_penggalan`: array indeks ke dalam `options` sesuai urutan penggalan yang benar
   */
  correct: number | number[];
  /** Label jawaban benar untuk ditampilkan saat koreksi. */
  correctLabel: string;
  /** Arti/terjemah yang benar untuk evaluasi saat gagal. */
  correctMeaning: string;
}

export interface BuildQuizOptions {
  /** Override jumlah soal (mis. 3 untuk Murajaah). Default: `min(12, max(5, 2 * kataUnik))`. */
  count?: number;
  /** Pool butir tambahan untuk pengecoh. Default: `QURAN_SEED_ITEMS`. */
  poolItems?: readonly DzikirItem[];
}

const FALLBACK_ARABIC_DISTRACTORS = [
  'ٱلرَّحْمَـٰنِ',
  'ٱلرَّحِيمِ',
  'ٱلْعَظِيمِ',
  'ٱلْكَرِيمِ',
  'ٱلْحَكِيمِ',
  'ٱلْعَلِيمِ',
  'ٱلسَّمِيعُ',
  'ٱلْبَصِيرُ',
];

const FALLBACK_ARTI_DISTRACTORS = [
  'Maha Pengasih',
  'Maha Penyayang',
  'Maha Bijaksana',
  'Maha Mengetahui',
  'jalan yang lurus',
  'hari pembalasan',
  'cahaya petunjuk',
  'ampunan yang luas',
];

const FALLBACK_TERJEMAH_DISTRACTORS = [
  'Segala puji bagi Allah, Tuhan seluruh alam.',
  'Tunjukilah kami jalan yang lurus.',
  'Hanya kepada Engkaulah kami menyembah dan hanya kepada Engkaulah kami mohon pertolongan.',
  'Yang menguasai hari pembalasan.',
];

/** Hash FNV-1a 32-bit → PRNG Mulberry32 deterministik lintas klien & server. */
function createSeededRng(seed: string | number): () => number {
  const str = String(seed);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  let state = h || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function splitArabicTokens(arab: string): string[] {
  return arab
    .trim()
    .split(/\s+/)
    .filter((t) => t.length > 0);
}

function normText(s: string): string {
  return s.replace(/\s+/g, ' ').trim().toLowerCase();
}

function normArab(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}

function wordsOfPenggalan(p: Penggalan): Kata[] {
  if (p.kata && p.kata.length > 0) {
    return p.kata.map((k) => ({ ar: k.ar.trim(), arti: k.arti.trim() }));
  }
  return splitArabicTokens(p.arab).map((ar) => ({ ar, arti: '' }));
}

export function countUniqueWords(item: Pick<DzikirItem, 'penggalan'>): number {
  const seen = new Set<string>();
  for (const p of item.penggalan) {
    for (const w of wordsOfPenggalan(p)) {
      const key = normArab(w.ar);
      if (key) seen.add(key);
    }
  }
  return seen.size;
}

export function computeQuizQuestionCount(item: Pick<DzikirItem, 'penggalan'>): number {
  const unique = countUniqueWords(item);
  return Math.min(12, Math.max(5, 2 * unique));
}

function pickDistinctStrings(
  correctValue: string,
  candidates: readonly string[],
  neededDistractors: number,
  rng: () => number,
  normalizeFn: (s: string) => string = normText,
  forbiddenNormalized?: ReadonlySet<string>
): string[] {
  const used = new Set<string>([normalizeFn(correctValue)]);
  if (forbiddenNormalized) {
    forbiddenNormalized.forEach((f) => used.add(f));
  }
  const distractors: string[] = [];
  for (const raw of seededShuffle(candidates, rng)) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = normalizeFn(trimmed);
    if (used.has(key)) continue;
    used.add(key);
    distractors.push(trimmed);
    if (distractors.length >= neededDistractors) break;
  }
  return distractors;
}

function buildMcqOptions(
  correctValue: string,
  distractors: readonly string[],
  rng: () => number
): { options: string[]; correctIndex: number } {
  const cleanCorrect = correctValue.trim();
  const combined = seededShuffle([cleanCorrect, ...distractors.slice(0, 3)], rng);
  const correctIndex = combined.findIndex((o) => o === cleanCorrect);
  return { options: combined, correctIndex };
}

/**
 * Bangun daftar soal ujian deterministik berdasarkan `(item, seed)`.
 * Selalu memakai `item.penggalan` (varian pagi).
 */
export function buildQuiz(
  item: DzikirItem,
  seed: string | number,
  opts: BuildQuizOptions = {}
): HafalanQuizQuestion[] {
  const rng = createSeededRng(`${item.id}::${String(seed)}`);
  const penggalanList = item.penggalan;
  const poolItems: DzikirItem[] = [
    item,
    ...(opts.poolItems ?? QURAN_SEED_ITEMS).filter((it) => it.id !== item.id),
  ];

  const perPenggalanWords = penggalanList.map((p) => wordsOfPenggalan(p));

  // Kumpulkan kamus pengecoh dari butir yang sama (prioritas) lalu butir lain
  const sameItemAr: string[] = [];
  const otherItemAr: string[] = [];
  const sameItemArti: string[] = [];
  const otherItemArti: string[] = [];
  const sameItemTerjemah: string[] = penggalanList.map((p) => p.terjemah);
  const otherItemTerjemah: string[] = [];

  // Peta semua arti yang tercatat untuk satu token Arab agar pengecoh `arti_kata`
  // tidak pernah memuat arti sah lain dari lafaz Arab yang sama.
  const meaningsByAr = new Map<string, Set<string>>();
  const recordMeaning = (ar: string, arti: string) => {
    const arKey = normArab(ar);
    const artiKey = normText(arti);
    if (!arKey || !artiKey) return;
    let set = meaningsByAr.get(arKey);
    if (!set) {
      set = new Set<string>();
      meaningsByAr.set(arKey, set);
    }
    set.add(artiKey);
  };

  for (const it of poolItems) {
    const isSame = it.id === item.id;
    for (const p of it.penggalan) {
      if (!isSame && p.terjemah) otherItemTerjemah.push(p.terjemah);
      for (const w of wordsOfPenggalan(p)) {
        if (w.ar) {
          if (isSame) sameItemAr.push(w.ar);
          else otherItemAr.push(w.ar);
        }
        if (w.arti) {
          recordMeaning(w.ar, w.arti);
          if (isSame) sameItemArti.push(w.arti);
          else otherItemArti.push(w.arti);
        }
      }
    }
  }

  // Petakan terjemah milik penggalan dengan teks Arab identik agar tidak jadi pengecoh ambigu
  const terjemahByArab = new Map<string, Set<string>>();
  for (const it of poolItems) {
    for (const p of it.penggalan) {
      const k = normArab(p.arab);
      let s = terjemahByArab.get(k);
      if (!s) {
        s = new Set<string>();
        terjemahByArab.set(k, s);
      }
      s.add(normText(p.terjemah));
    }
  }

  // 1. Kandidat `lengkapi_lafaz`
  interface LengkapiCandidate {
    pIdx: number;
    wIdx: number;
  }
  const lengkapiCandidates: LengkapiCandidate[] = [];
  perPenggalanWords.forEach((words, pIdx) => {
    if (words.length >= 2) {
      words.forEach((_, wIdx) => lengkapiCandidates.push({ pIdx, wIdx }));
    } else if (words.length === 1) {
      lengkapiCandidates.push({ pIdx, wIdx: 0 });
    }
  });

  // 2. Kandidat `arti_kata`
  interface ArtiCandidate {
    pIdx: number;
    wIdx: number;
    ar: string;
    arti: string;
  }
  const artiCandidates: ArtiCandidate[] = [];
  perPenggalanWords.forEach((words, pIdx) => {
    words.forEach((w, wIdx) => {
      if (w.arti) artiCandidates.push({ pIdx, wIdx, ar: w.ar, arti: w.arti });
    });
  });

  // 3. Kandidat `terjemah_penggalan`
  const terjemahCandidates: number[] = penggalanList.map((_, idx) => idx);

  // 4. Kandidat `urutkan_penggalan` (hanya bila penggalan >= 3)
  interface UrutkanCandidate {
    startIdx: number;
    slice: Penggalan[];
    shuffledIndices: number[];
  }
  const urutkanCandidates: UrutkanCandidate[] = [];
  if (penggalanList.length >= 3) {
    const windowSize = Math.min(4, penggalanList.length);
    const maxStart = penggalanList.length - windowSize;
    const seenPermKeys = new Set<string>();

    for (let start = 0; start <= maxStart; start++) {
      const slice = penggalanList.slice(start, start + windowSize);
      const uniqueArabs = new Set(slice.map((p) => normArab(p.arab)));
      if (uniqueArabs.size !== slice.length) continue;

      const baseOrder = Array.from({ length: slice.length }, (_, i) => i);
      // Bangun beberapa permutasi acak non-identitas untuk jendela ini
      for (let attempt = 0; attempt < 16; attempt++) {
        let perm = seededShuffle(baseOrder, rng);
        if (perm.every((v, idx) => v === idx)) {
          // Putar 1 langkah agar tidak pernah identik dengan urutan asli
          perm = [...perm.slice(1), perm[0]];
        }
        const key = `${start}:${perm.join(',')}`;
        if (!seenPermKeys.has(key)) {
          seenPermKeys.add(key);
          urutkanCandidates.push({ startIdx: start, slice, shuffledIndices: perm });
        }
        if (urutkanCandidates.length >= 6) break;
      }
    }
  }

  // Shuffle masing-masing kandidat secara deterministik
  const poolByKind: Record<HafalanQuizKind, unknown[]> = {
    lengkapi_lafaz: seededShuffle(lengkapiCandidates, rng),
    urutkan_penggalan: seededShuffle(urutkanCandidates, rng),
    arti_kata: seededShuffle(artiCandidates, rng),
    terjemah_penggalan: seededShuffle(terjemahCandidates, rng),
  };

  const availableKinds = (
    ['lengkapi_lafaz', 'urutkan_penggalan', 'arti_kata', 'terjemah_penggalan'] as const
  ).filter((k) => poolByKind[k].length > 0);

  const totalWanted = Math.max(1, opts.count ?? computeQuizQuestionCount(item));

  // Bagi rata kuota antar jenis yang tersedia, lalu limpahkan sisa bila suatu jenis kehabisan kandidat unik
  const shuffledKindsForRemainder = seededShuffle(availableKinds, rng);
  const quota: Record<HafalanQuizKind, number> = {
    lengkapi_lafaz: 0,
    urutkan_penggalan: 0,
    arti_kata: 0,
    terjemah_penggalan: 0,
  };

  if (availableKinds.length > 0) {
    const base = Math.floor(totalWanted / availableKinds.length);
    const rem = totalWanted % availableKinds.length;
    for (const k of availableKinds) {
      quota[k] = Math.min(poolByKind[k].length, base);
    }
    for (let r = 0; r < rem; r++) {
      const k = shuffledKindsForRemainder[r];
      if (quota[k] < poolByKind[k].length) {
        quota[k] += 1;
      }
    }

    let allocated = availableKinds.reduce((acc, k) => acc + quota[k], 0);
    // Redistribusi sisa slot ke jenis yang masih punya kandidat unik
    let progressMade = true;
    while (allocated < totalWanted && progressMade) {
      progressMade = false;
      for (const k of shuffledKindsForRemainder) {
        if (allocated >= totalWanted) break;
        if (quota[k] < poolByKind[k].length) {
          quota[k] += 1;
          allocated += 1;
          progressMade = true;
        }
      }
    }
  }

  const built: Omit<HafalanQuizQuestion, 'id'>[] = [];

  // Bangun soal `lengkapi_lafaz`
  const chosenLengkapi = (poolByKind.lengkapi_lafaz as LengkapiCandidate[]).slice(0, quota.lengkapi_lafaz);
  for (const cand of chosenLengkapi) {
    const p = penggalanList[cand.pIdx];
    const words = perPenggalanWords[cand.pIdx];
    const target = words[cand.wIdx];
    const tokens = words.map((w) => w.ar);
    const maskedTokens = tokens.map((tok, idx) => (idx === cand.wIdx ? '……' : tok));

    const distractors = pickDistinctStrings(
      target.ar,
      [...sameItemAr, ...otherItemAr, ...FALLBACK_ARABIC_DISTRACTORS],
      3,
      rng,
      normArab
    );
    const { options, correctIndex } = buildMcqOptions(target.ar, distractors, rng);

    built.push({
      kind: 'lengkapi_lafaz',
      prompt: 'Lengkapi kata yang hilang pada penggalan berikut:',
      arabicContext: maskedTokens.join(' '),
      contextTokens: maskedTokens,
      targetWordIndex: cand.wIdx,
      options,
      correct: correctIndex,
      correctLabel: target.ar,
      correctMeaning: target.arti
        ? `${target.ar} — "${target.arti}" (${p.terjemah})`
        : `${p.arab} — "${p.terjemah}"`,
    });
  }

  // Bangun soal `urutkan_penggalan`
  const chosenUrutkan = (poolByKind.urutkan_penggalan as UrutkanCandidate[]).slice(0, quota.urutkan_penggalan);
  for (const cand of chosenUrutkan) {
    const options = cand.shuffledIndices.map((origIdx) => cand.slice[origIdx].arab);
    // Urutan benar: untuk posisi asli 0..k-1, cari indeksnya di `cand.shuffledIndices`
    const correctOrder = cand.slice.map((_, origPos) => cand.shuffledIndices.indexOf(origPos));
    const isSubWindow = cand.slice.length < penggalanList.length;
    const rangeLabel = isSubWindow
      ? `penggalan ${cand.startIdx + 1}–${cand.startIdx + cand.slice.length}`
      : 'penggalan';

    built.push({
      kind: 'urutkan_penggalan',
      prompt: `Ketuk ${rangeLabel} berikut secara berurutan dari awal hingga akhir:`,
      options,
      correct: correctOrder,
      correctLabel: cand.slice.map((p) => p.arab).join(' ❖ '),
      correctMeaning: cand.slice.map((p) => p.terjemah).join(' '),
    });
  }

  // Bangun soal `arti_kata`
  const chosenArti = (poolByKind.arti_kata as ArtiCandidate[]).slice(0, quota.arti_kata);
  for (const cand of chosenArti) {
    const p = penggalanList[cand.pIdx];
    const words = perPenggalanWords[cand.pIdx];
    const tokens = words.map((w) => w.ar);
    const forbidden = meaningsByAr.get(normArab(cand.ar));

    const distractors = pickDistinctStrings(
      cand.arti,
      [...sameItemArti, ...otherItemArti, ...FALLBACK_ARTI_DISTRACTORS],
      3,
      rng,
      normText,
      forbidden
    );
    const { options, correctIndex } = buildMcqOptions(cand.arti, distractors, rng);

    built.push({
      kind: 'arti_kata',
      prompt: 'Pilih arti yang tepat untuk kata yang disorot:',
      arabicContext: p.arab,
      contextTokens: tokens,
      targetWordIndex: cand.wIdx,
      highlightWord: cand.ar,
      options,
      correct: correctIndex,
      correctLabel: cand.arti,
      correctMeaning: `${cand.ar} artinya "${cand.arti}"`,
    });
  }

  // Bangun soal `terjemah_penggalan`
  const chosenTerjemah = (poolByKind.terjemah_penggalan as number[]).slice(0, quota.terjemah_penggalan);
  for (const pIdx of chosenTerjemah) {
    const p = penggalanList[pIdx];
    const forbidden = terjemahByArab.get(normArab(p.arab));
    const distractors = pickDistinctStrings(
      p.terjemah,
      [...sameItemTerjemah, ...otherItemTerjemah, ...FALLBACK_TERJEMAH_DISTRACTORS],
      3,
      rng,
      normText,
      forbidden
    );
    const { options, correctIndex } = buildMcqOptions(p.terjemah, distractors, rng);

    built.push({
      kind: 'terjemah_penggalan',
      prompt: 'Pilih terjemah yang benar untuk penggalan berikut:',
      arabicContext: p.arab,
      options,
      correct: correctIndex,
      correctLabel: p.terjemah,
      correctMeaning: p.terjemah,
    });
  }

  // Bila butir sangat pendek sehingga total kandidat unik < totalWanted, gandakan variasi dari kandidat kata
  while (built.length < totalWanted && lengkapiCandidates.length > 0) {
    const cand = lengkapiCandidates[built.length % lengkapiCandidates.length];
    const p = penggalanList[cand.pIdx];
    const words = perPenggalanWords[cand.pIdx];
    const target = words[cand.wIdx];
    const tokens = words.map((w) => w.ar);
    const maskedTokens = tokens.map((tok, idx) => (idx === cand.wIdx ? '……' : tok));
    const distractors = pickDistinctStrings(
      target.ar,
      [...sameItemAr, ...otherItemAr, ...FALLBACK_ARABIC_DISTRACTORS],
      3,
      rng,
      normArab
    );
    const { options, correctIndex } = buildMcqOptions(target.ar, distractors, rng);
    built.push({
      kind: 'lengkapi_lafaz',
      prompt: 'Lengkapi kata yang hilang pada penggalan berikut:',
      arabicContext: maskedTokens.join(' '),
      contextTokens: maskedTokens,
      targetWordIndex: cand.wIdx,
      options,
      correct: correctIndex,
      correctLabel: target.ar,
      correctMeaning: target.arti
        ? `${target.ar} — "${target.arti}" (${p.terjemah})`
        : `${p.arab} — "${p.terjemah}"`,
    });
  }

  return seededShuffle(built, rng).map((q, idx) => ({
    ...q,
    id: `q${idx + 1}`,
  }));
}

export type HafalanQuizAnswerMap = Record<string, unknown> | readonly unknown[];

export interface GradedQuestionDetail {
  questionId: string;
  kind: HafalanQuizKind;
  prompt: string;
  arabicContext?: string;
  highlightWord?: string;
  isCorrect: boolean;
  userAnswerLabel: string;
  correctLabel: string;
  correctMeaning: string;
}

export interface HafalanQuizGrade {
  total: number;
  correctCount: number;
  /** Persentase bulat 0..100 untuk tampilan & `quiz_best`. */
  score: number;
  /** Lulus bila persentase tepat `>= LULUS_PERSEN` (80%). */
  passed: boolean;
  results: GradedQuestionDetail[];
  wrongResults: GradedQuestionDetail[];
}

export function gradeQuiz(
  questions: readonly HafalanQuizQuestion[],
  answers: HafalanQuizAnswerMap | null | undefined
): HafalanQuizGrade {
  const results: GradedQuestionDetail[] = questions.map((q, idx) => {
    const raw = Array.isArray(answers)
      ? answers[idx]
      : answers && typeof answers === 'object'
      ? (answers as Record<string, unknown>)[q.id] ?? (answers as Record<string, unknown>)[String(idx)]
      : undefined;

    if (q.kind === 'urutkan_penggalan') {
      const expected = q.correct as number[];
      const arr = Array.isArray(raw) ? raw.map((v) => Number(v)) : [];
      const validIndices =
        arr.length === expected.length &&
        arr.every((v) => Number.isInteger(v) && v >= 0 && v < q.options.length) &&
        new Set(arr).size === expected.length;
      const isCorrect = validIndices && arr.every((v, i) => v === expected[i]);
      const userAnswerLabel = validIndices
        ? arr.map((optIdx) => q.options[optIdx]).join(' ❖ ')
        : 'Belum disusun lengkap';

      return {
        questionId: q.id,
        kind: q.kind,
        prompt: q.prompt,
        arabicContext: q.arabicContext,
        isCorrect,
        userAnswerLabel,
        correctLabel: q.correctLabel,
        correctMeaning: q.correctMeaning,
      };
    }

    const expectedIdx = q.correct as number;
    let chosenIdx = -1;
    if (typeof raw === 'number' && Number.isInteger(raw)) {
      chosenIdx = raw;
    } else if (typeof raw === 'string') {
      chosenIdx = q.options.indexOf(raw);
    }

    const inRange = chosenIdx >= 0 && chosenIdx < q.options.length;
    const isCorrect = inRange && chosenIdx === expectedIdx;
    const userAnswerLabel = inRange ? q.options[chosenIdx] : 'Belum dijawab';

    return {
      questionId: q.id,
      kind: q.kind,
      prompt: q.prompt,
      arabicContext: q.arabicContext,
      highlightWord: q.highlightWord,
      isCorrect,
      userAnswerLabel,
      correctLabel: q.correctLabel,
      correctMeaning: q.correctMeaning,
    };
  });

  const total = questions.length;
  const correctCount = results.filter((r) => r.isCorrect).length;
  const exactPercent = total > 0 ? (correctCount * 100) / total : 0;
  const score = Math.round(exactPercent);
  const passed = total > 0 && exactPercent >= LULUS_PERSEN;

  return {
    total,
    correctCount,
    score,
    passed,
    results,
    wrongResults: results.filter((r) => !r.isCorrect),
  };
}

/** Penilaian murni dari jumlah benar & total soal (tepat di batas `LULUS_PERSEN` = 80%). */
export function evaluateScorePercent(correctCount: number, total: number): { score: number; passed: boolean } {
  if (total <= 0) return { score: 0, passed: false };
  const clamped = Math.max(0, Math.min(total, correctCount));
  const exactPercent = (clamped * 100) / total;
  return {
    score: Math.round(exactPercent),
    passed: exactPercent >= LULUS_PERSEN,
  };
}

// ============================================================================
// Penyimpanan Tamu di localStorage (`hi-hafalan:v1:<itemId>`)
// ============================================================================

export function guestHafalanKey(itemId: string): string {
  return `${GUEST_HAFALAN_KEY_PREFIX}${itemId}`;
}

export function normalizeStoredHafalanProgress(
  item: Pick<DzikirItem, 'id' | 'penggalan'>,
  raw: unknown
): HafalanProgress {
  const empty = createEmptyHafalanProgress(item.id);
  if (!raw || typeof raw !== 'object') return empty;
  const obj = raw as Record<string, unknown>;

  const steps = buildSteps(item);
  const stepCounts: Record<string, number> = {};
  const rawCounts =
    obj.stepCounts && typeof obj.stepCounts === 'object'
      ? (obj.stepCounts as Record<string, unknown>)
      : obj.step_counts && typeof obj.step_counts === 'object'
      ? (obj.step_counts as Record<string, unknown>)
      : {};

  for (const s of steps) {
    if (s.kind !== 'penggalan' && s.kind !== 'gabung') continue;
    const v = Number(rawCounts[s.key]);
    if (Number.isFinite(v) && v > 0) {
      stepCounts[s.key] = Math.min(s.target * 3, Math.floor(v));
    }
  }

  const understood = Boolean(obj.understood);
  const rawStatus = obj.status;
  const hafalAt =
    typeof obj.hafalAt === 'string'
      ? obj.hafalAt
      : typeof obj.hafal_at === 'string'
      ? obj.hafal_at
      : null;
  const lastMurajaahAt =
    typeof obj.lastMurajaahAt === 'string'
      ? obj.lastMurajaahAt
      : typeof obj.last_murajaah_at === 'string'
      ? obj.last_murajaah_at
      : null;
  const quizBestRaw = obj.quizBest ?? obj.quiz_best;
  const quizBest =
    quizBestRaw !== null && quizBestRaw !== undefined && Number.isFinite(Number(quizBestRaw))
      ? Math.max(0, Math.min(100, Math.round(Number(quizBestRaw))))
      : null;
  const murajaahCountRaw = Number(obj.murajaahCount ?? obj.murajaah_count);
  const murajaahCount =
    Number.isFinite(murajaahCountRaw) && murajaahCountRaw > 0 ? Math.floor(murajaahCountRaw) : 0;
  const updatedAt =
    typeof obj.updatedAt === 'string'
      ? obj.updatedAt
      : typeof obj.updated_at === 'string'
      ? obj.updated_at
      : null;

  const statusHint: HafalanStatus =
    rawStatus === 'hafal' || rawStatus === 'ujian' || rawStatus === 'belajar' ? rawStatus : 'belajar';

  const status = deriveHafalanStatus(item, {
    understood,
    stepCounts,
    status: statusHint,
    hafalAt,
  });

  return {
    itemId: item.id,
    understood,
    stepCounts,
    status,
    quizBest,
    hafalAt,
    lastMurajaahAt,
    murajaahCount,
    updatedAt,
  };
}

export function readGuestHafalan(item: Pick<DzikirItem, 'id' | 'penggalan'>): HafalanProgress {
  const parsed = readJson<unknown>(guestHafalanKey(item.id), null);
  return normalizeStoredHafalanProgress(item, parsed);
}

export function writeGuestHafalan(progress: HafalanProgress): void {
  writeLocal(guestHafalanKey(progress.itemId), JSON.stringify(progress));
}

export function readAllGuestHafalan(
  items: readonly DzikirItem[]
): Record<string, HafalanProgress | undefined> {
  const out: Record<string, HafalanProgress | undefined> = {};
  for (const item of items) {
    const raw = readJson<unknown>(guestHafalanKey(item.id), null);
    if (raw && typeof raw === 'object') {
      const norm = normalizeStoredHafalanProgress(item, raw);
      if (hasHafalanStarted(norm)) out[item.id] = norm;
    }
  }
  return out;
}
