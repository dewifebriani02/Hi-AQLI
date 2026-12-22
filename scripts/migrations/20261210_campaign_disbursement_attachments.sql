-- ==============================================================================
-- Hi Berbagi: lampiran penyaluran (bukti transfer & foto dokumentasi)
-- Setiap elemen: {"url": "/uploads/disbursements/...", "kind": "bukti" | "dokumentasi", "name": "..."}
-- ==============================================================================
ALTER TABLE campaign_disbursements
  ADD COLUMN IF NOT EXISTS attachments jsonb NOT NULL DEFAULT '[]'::jsonb;
