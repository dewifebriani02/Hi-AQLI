-- ==============================================================================
-- Migration: Progres Hafalan Doa & Dzikir (Metode Tikrar)
-- Date: 2026-12-10
-- Menyimpan progres langkah Pahami, hitungan tikrar per penggalan & gabung,
-- status ujian/hafal, nilai ujian terbaik, serta riwayat murajaah lintas perangkat.
-- ==============================================================================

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

GRANT ALL PRIVILEGES ON TABLE public.doa_hafalan_progress TO hiaqli;
