-- Migration 010: Create grants table (Core L1 - Grant)
-- Execution grants with decision and policy reference.

CREATE TABLE IF NOT EXISTS grants (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grant_id        VARCHAR(128) NOT NULL UNIQUE,
  consumer_reference VARCHAR(128) NOT NULL,
  decision        VARCHAR(16) NOT NULL,
  policy_id       UUID REFERENCES grants(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_grants_consumer ON grants(consumer_reference);
CREATE INDEX IF NOT EXISTS idx_grants_grant_id ON grants(grant_id);

COMMENT ON TABLE grants IS 'Execution grants with decision and policy reference';
COMMENT ON COLUMN grants.decision IS 'ALLOW | DENY';