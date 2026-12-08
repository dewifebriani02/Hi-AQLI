-- ==============================================================================
-- Migration: Progres Counter Siklus Murajaah pada Hi Tikrar
-- Date: 2026-12-09
-- Menyimpan hitungan counter ulang (siklus murajaah) per halaman secara terpisah
-- dari progres Ziyadah 40x (public.tikrar_user_progress) agar halaman yang sudah
-- lulus dapat di-counter berulang kali tanpa mereset progres Ziyadah.
-- ==============================================================================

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

GRANT ALL PRIVILEGES ON TABLE public.tikrar_murajaah_progress TO hiaqli;
