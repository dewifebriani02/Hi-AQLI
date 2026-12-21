import { pool } from '@/lib/db';
import {
  createEmptyHafalanProgress,
  normalizeStoredHafalanProgress,
  type HafalanProgress,
} from './hafalan';
import type { DzikirItem } from './types';

let tableEnsured = false;

export async function ensureDoaHafalanTable(): Promise<void> {
  if (tableEnsured) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public.doa_hafalan_progress (
      user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
      item_id TEXT NOT NULL,
      understood BOOLEAN NOT NULL DEFAULT false,
      step_counts JSONB NOT NULL DEFAULT '{}'::jsonb,
      status TEXT NOT NULL DEFAULT 'belajar' CHECK (status IN ('belajar', 'ujian', 'hafal')),
      quiz_best INT CHECK (quiz_best IS NULL OR (quiz_best BETWEEN 0 AND 100)),
      hafal_at TIMESTAMPTZ,
      last_murajaah_at TIMESTAMPTZ,
      murajaah_count INT NOT NULL DEFAULT 0 CHECK (murajaah_count >= 0),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, item_id)
    );
    CREATE INDEX IF NOT EXISTS idx_doa_hafalan_progress_user
      ON public.doa_hafalan_progress (user_id);
  `);
  tableEnsured = true;
}

export function mapDoaHafalanRow(item: DzikirItem, row: Record<string, any> | null | undefined): HafalanProgress {
  if (!row) return createEmptyHafalanProgress(item.id);
  return normalizeStoredHafalanProgress(item, {
    understood: Boolean(row.understood),
    stepCounts: row.step_counts && typeof row.step_counts === 'object' ? row.step_counts : {},
    status: row.status,
    quizBest: row.quiz_best ?? null,
    hafalAt: row.hafal_at ? new Date(row.hafal_at).toISOString() : null,
    lastMurajaahAt: row.last_murajaah_at ? new Date(row.last_murajaah_at).toISOString() : null,
    murajaahCount: Number(row.murajaah_count) || 0,
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null,
  });
}
