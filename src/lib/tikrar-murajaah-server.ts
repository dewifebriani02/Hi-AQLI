import { pool } from '@/lib/db';

let murajaahTablesEnsured = false;

export async function ensureTikrarMurajaahTables() {
  if (murajaahTablesEnsured) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public.tikrar_murajaah_progress (
      user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
      page_number INT NOT NULL CHECK (page_number BETWEEN 1 AND 604),
      target_reps INT NOT NULL DEFAULT 5 CHECK (target_reps BETWEEN 1 AND 100),
      current_count INT NOT NULL DEFAULT 0 CHECK (current_count >= 0),
      cycle_count INT NOT NULL DEFAULT 0 CHECK (cycle_count >= 0),
      total_reps INT NOT NULL DEFAULT 0 CHECK (total_reps >= 0),
      block_counts JSONB NOT NULL DEFAULT '{}'::jsonb,
      last_cycle_date DATE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, page_number)
    );
    CREATE INDEX IF NOT EXISTS idx_tikrar_murajaah_user
      ON public.tikrar_murajaah_progress (user_id);

    CREATE TABLE IF NOT EXISTS public.tikrar_murajaah_settings (
      user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
      default_target_reps INT NOT NULL DEFAULT 5 CHECK (default_target_reps BETWEEN 1 AND 100),
      daily_page_target INT NOT NULL DEFAULT 3 CHECK (daily_page_target BETWEEN 1 AND 30),
      qaribah_quota INT NOT NULL DEFAULT 5 CHECK (qaribah_quota BETWEEN 1 AND 20),
      baidah_quota INT NOT NULL DEFAULT 3 CHECK (baidah_quota BETWEEN 0 AND 20),
      active_days_per_week INT NOT NULL DEFAULT 5 CHECK (active_days_per_week BETWEEN 1 AND 7),
      focus_juz INT CHECK (focus_juz IS NULL OR focus_juz BETWEEN 1 AND 30),
      focus_start_page INT CHECK (focus_start_page IS NULL OR focus_start_page BETWEEN 1 AND 604),
      focus_end_page INT CHECK (focus_end_page IS NULL OR focus_end_page BETWEEN 1 AND 604),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS public.tikrar_murajaah_daily_logs (
      user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
      log_date DATE NOT NULL,
      reps_count INT NOT NULL DEFAULT 0 CHECK (reps_count >= 0),
      cycles_completed INT NOT NULL DEFAULT 0 CHECK (cycles_completed >= 0),
      pages_completed JSONB NOT NULL DEFAULT '[]'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, log_date)
    );
    CREATE INDEX IF NOT EXISTS idx_tikrar_murajaah_daily_user_date
      ON public.tikrar_murajaah_daily_logs (user_id, log_date DESC);
  `);
  murajaahTablesEnsured = true;
}

export interface MurajaahPageRecord {
  pageNumber: number;
  targetReps: number;
  currentCount: number;
  cycleCount: number;
  totalReps: number;
  blockCounts: Record<string, number>;
  lastCycleDate: string | null;
  updatedAt: string;
}

export interface MurajaahSettings {
  defaultTargetReps: number;
  dailyPageTarget: number;
  qaribahQuota: number;
  baidahQuota: number;
  activeDaysPerWeek: number;
  focusJuz: number | null;
  focusStartPage: number | null;
  focusEndPage: number | null;
  updatedAt: string | null;
}

export interface MurajaahDailyLogRow {
  date: string;
  repsCount: number;
  cyclesCompleted: number;
  pagesCompleted: number[];
}

export const DEFAULT_MURAJAAH_SETTINGS: MurajaahSettings = {
  defaultTargetReps: 5,
  dailyPageTarget: 3,
  qaribahQuota: 5,
  baidahQuota: 3,
  activeDaysPerWeek: 5,
  focusJuz: null,
  focusStartPage: null,
  focusEndPage: null,
  updatedAt: null,
};

export function normalizeMurajaahBlockCounts(raw: any): Record<string, number> {
  const out: Record<string, number> = { '1': 0, '2': 0, '3': 0, '4': 0 };
  if (raw && typeof raw === 'object') {
    for (const k of ['1', '2', '3', '4']) {
      const v = Math.max(0, Math.min(100, Math.floor(Number(raw[k]) || 0)));
      out[k] = v;
    }
  }
  return out;
}

export function normalizeMurajaahPagesArray(raw: any): number[] {
  if (!Array.isArray(raw)) return [];
  const set = new Set<number>();
  for (const x of raw) {
    const n = Math.floor(Number(x));
    if (Number.isFinite(n) && n >= 1 && n <= 604) set.add(n);
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function mapMurajaahRow(r: any): MurajaahPageRecord {
  return {
    pageNumber: Number(r.page_number),
    targetReps: Math.max(1, Number(r.target_reps) || 5),
    currentCount: Math.max(0, Number(r.current_count) || 0),
    cycleCount: Math.max(0, Number(r.cycle_count) || 0),
    totalReps: Math.max(0, Number(r.total_reps) || 0),
    blockCounts: normalizeMurajaahBlockCounts(r.block_counts),
    lastCycleDate: r.last_cycle_date || null,
    updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
  };
}

export function mapMurajaahSettingsRow(r: any | undefined): MurajaahSettings {
  if (!r) return { ...DEFAULT_MURAJAAH_SETTINGS };
  return {
    defaultTargetReps: Math.max(1, Math.min(100, Number(r.default_target_reps) || 5)),
    dailyPageTarget: Math.max(1, Math.min(30, Number(r.daily_page_target) || 3)),
    qaribahQuota: Math.max(1, Math.min(20, Number(r.qaribah_quota) || 5)),
    baidahQuota: Math.max(0, Math.min(20, Number(r.baidah_quota ?? 3))),
    activeDaysPerWeek: Math.max(1, Math.min(7, Number(r.active_days_per_week) || 5)),
    focusJuz: r.focus_juz ? Math.max(1, Math.min(30, Number(r.focus_juz))) : null,
    focusStartPage: r.focus_start_page ? Math.max(1, Math.min(604, Number(r.focus_start_page))) : null,
    focusEndPage: r.focus_end_page ? Math.max(1, Math.min(604, Number(r.focus_end_page))) : null,
    updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : null,
  };
}
