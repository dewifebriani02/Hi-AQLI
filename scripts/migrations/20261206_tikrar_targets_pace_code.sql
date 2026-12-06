-- ==============================================================================
-- Migration: Pilihan akad Hi Tikrar berpatokan halaman
-- Date: 2026-12-06
--
-- pace_code:
--   w1..w4 = 1 halaman dibagi habis dalam 1..4 pekan (halaman berikutnya mulai Senin)
--   d1, d2, d4, d8 = 1, 1/2, 1/4, 1/8 halaman per hari aktif
-- NULL = akad lama; aplikasi memetakannya dari duration_months ke pilihan terdekat
-- (lihat mapLegacyDurationToPaceCode di src/lib/tikrar-schedule-generator.ts).
-- Aplikasi juga menjalankan ADD COLUMN IF NOT EXISTS ini saat pertama kali dipakai.
-- ==============================================================================

ALTER TABLE public.tikrar_targets ADD COLUMN IF NOT EXISTS pace_code TEXT;
