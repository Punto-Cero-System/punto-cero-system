-- Migration 003: Create identity_mappings table (Core L1 - Identity Mappings)
-- Maps legacy identifiers (email, ObjectId, etc.) to canonical user_id_core.

CREATE TABLE IF NOT EXISTS identity_mappings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_system   VARCHAR(32) NOT NULL,
  source_id       VARCHAR(256) NOT NULL,
  user_id_core    VARCHAR(64) NOT NULL REFERENCES identities(user_id_core) ON DELETE CASCADE,
  confidence      FLOAT NOT NULL DEFAULT 1.0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source_system, source_id)
);

CREATE INDEX IF NOT EXISTS idx_identity_mappings_user_id_core ON identity_mappings(user_id_core);
CREATE INDEX IF NOT EXISTS idx_identity_mappings_source ON identity_mappings(source_system, source_id);

COMMENT ON TABLE identity_mappings IS 'Maps legacy identifiers to canonical user_id_core';
COMMENT ON COLUMN identity_mappings.source_system IS 'Origin system (punto_cero_legal, punto_cero_one, medical, legacy)';
COMMENT ON COLUMN identity_mappings.confidence IS 'Confidence score for the mapping (1.0 = certain)';