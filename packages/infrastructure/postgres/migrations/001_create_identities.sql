-- Migration 001: Create identities table (Core L1 - Identity)
-- Creates the canonical identity store for Punto Cero System.

CREATE TABLE IF NOT EXISTS identities (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id_core    VARCHAR(64) NOT NULL UNIQUE,
  status          VARCHAR(32) NOT NULL DEFAULT 'active',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  legacy_ids      JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_identities_user_id_core ON identities(user_id_core);
CREATE INDEX IF NOT EXISTS idx_identities_status ON identities(status);

COMMENT ON TABLE identities IS 'Canonical identity store - one identity per user (Core L1)';
COMMENT ON COLUMN identities.user_id_core IS 'Stable canonical identifier (future sub of JWT ver=2)';
COMMENT ON COLUMN identities.legacy_ids IS 'Array of legacy identifiers for traceability';
