-- ==============================================================================
-- Migration: gabungkan semua grup Hi Mufradat ke grup tertua (Grup 1, yang punya link WhatsApp)
-- Date: 2026-12-07
--
-- Batas grup dinaikkan ke 1024 (batas maksimal anggota grup WhatsApp, lihat MUFRADAT_GROUP_CAPACITY),
-- sehingga grup tambahan yang dulu dibuat karena batas 50 digabung ke grup utama.
-- Cadangan sebelum penggabungan:
--   mufradat_groups_backup_20261207      : baris grup yang dihapus
--   mufradat_group_merge_backup_20261207 : (tabel, id baris, group_id lama) untuk semua baris yang dipindah
-- Aman dijalankan ulang: bila hanya tersisa satu grup, tidak ada yang berubah.
-- ==============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.mufradat_groups_backup_20261207 AS
  SELECT g.*, now() AS backed_up_at FROM public.mufradat_groups g WHERE false;
CREATE TABLE IF NOT EXISTS public.mufradat_group_merge_backup_20261207 (
  table_name TEXT NOT NULL,
  row_id TEXT NOT NULL,
  old_group_id UUID NOT NULL,
  backed_up_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TEMP TABLE _merge ON COMMIT DROP AS
SELECT g.id AS old_id,
       (SELECT id FROM public.mufradat_groups ORDER BY created_at ASC LIMIT 1) AS new_id
FROM public.mufradat_groups g
WHERE g.id <> (SELECT id FROM public.mufradat_groups ORDER BY created_at ASC LIMIT 1);

INSERT INTO public.mufradat_group_merge_backup_20261207 (table_name, row_id, old_group_id)
SELECT 'users', u.id::text, u.mufradat_group_id FROM public.users u JOIN _merge m ON u.mufradat_group_id = m.old_id;
UPDATE public.users u SET mufradat_group_id = m.new_id, updated_at = now() FROM _merge m WHERE u.mufradat_group_id = m.old_id;

-- Tabel riwayat yang menyimpan group_id (dilewati bila tabelnya tidak ada di lingkungan ini)
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['quiz_attempts', 'mufradat_reactions', 'mufradat_targets', 'tikrar_daily_logs', 'tikrar_submissions']
  LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format(
        'INSERT INTO public.mufradat_group_merge_backup_20261207 (table_name, row_id, old_group_id)
         SELECT %L, x.id::text, x.group_id::text::uuid FROM public.%I x JOIN _merge m ON x.group_id::text = m.old_id::text', t, t);
      -- group_id bisa bertipe uuid atau text tergantung tabel: bandingkan sebagai teks
      EXECUTE format('UPDATE public.%I x SET group_id = m.new_id FROM _merge m WHERE x.group_id::text = m.old_id::text', t);
    END IF;
  END LOOP;
END $$;

INSERT INTO public.mufradat_groups_backup_20261207
SELECT g.*, now() FROM public.mufradat_groups g JOIN _merge m ON g.id = m.old_id;
DELETE FROM public.mufradat_groups g USING _merge m WHERE g.id = m.old_id;

UPDATE public.mufradat_groups g
SET member_count = (SELECT count(*) FROM public.users u WHERE u.mufradat_group_id = g.id);

COMMIT;
