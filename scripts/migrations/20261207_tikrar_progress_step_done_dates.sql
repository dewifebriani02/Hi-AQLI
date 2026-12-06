-- ==============================================================================
-- Migration: tanggal tuntas sebenarnya per langkah Hi Tikrar
-- Date: 2026-12-07
--
-- step_done_dates: { "<kunci langkah>": "YYYY-MM-DD" } (WIB), mis. {"1.a": "2026-12-07", "meta.1_2": "2026-12-09"}.
-- Diisi aplikasi saat counter melewati targetnya; dihapus bila counter turun / di-reset.
-- Aplikasi juga menjalankan ADD COLUMN IF NOT EXISTS ini saat pertama kali dipakai.
-- ==============================================================================

ALTER TABLE public.tikrar_user_progress
  ADD COLUMN IF NOT EXISTS step_done_dates JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Isi data lama yang tanggalnya memang tercatat: "Gabung TM n" tuntas = tanggal pertama blok n
-- masuk Laporan Blok Tuntas (tikrar_daily_logs). Hanya untuk blok yang counternya masih tuntas,
-- dan tanggal yang sudah ada tidak ditimpa. Langkah lain dari data lama tidak punya catatan tanggal.
WITH blk AS (
  SELECT l.user_id, l.page_number, (e #>> '{}') AS block_no, MIN(l.log_date) AS done_on
  FROM public.tikrar_daily_logs l
  CROSS JOIN LATERAL jsonb_array_elements(
    CASE WHEN jsonb_typeof(l.blocks_completed) = 'array' THEN l.blocks_completed ELSE '[]'::jsonb END
  ) e
  GROUP BY l.user_id, l.page_number, (e #>> '{}')
),
agg AS (
  SELECT p.user_id, p.page_number,
         jsonb_object_agg(blk.block_no || '.combined', to_char(blk.done_on, 'YYYY-MM-DD')) AS dates
  FROM blk
  JOIN public.tikrar_user_progress p ON p.user_id = blk.user_id AND p.page_number = blk.page_number
  WHERE blk.block_no IN ('1', '2', '3', '4')
    AND COALESCE((p.blocks -> blk.block_no -> 'combined' ->> 'count')::int, 0) >= 40
  GROUP BY p.user_id, p.page_number
)
UPDATE public.tikrar_user_progress p
SET step_done_dates = agg.dates || p.step_done_dates
FROM agg
WHERE p.user_id = agg.user_id AND p.page_number = agg.page_number;
