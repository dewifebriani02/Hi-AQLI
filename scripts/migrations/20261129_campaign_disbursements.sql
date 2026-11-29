-- ==============================================================================
-- Hi Berbagi: log penyaluran dana per kampanye (transparansi dana tersalurkan)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS campaign_disbursements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES campaigns(id) ON DELETE SET NULL,
  campaign_title text,
  amount numeric NOT NULL CHECK (amount > 0),
  disbursed_at date NOT NULL DEFAULT CURRENT_DATE,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campaign_disbursements_campaign ON campaign_disbursements(campaign_id);
