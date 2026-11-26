-- Migration 009: Create consumers table (Core L1 - Consumer)
-- Registered consumers with declared capabilities.

CREATE TABLE IF NOT EXISTS consumers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consumer_id     VARCHAR(128) NOT NULL UNIQUE,
  consumer_type   VARCHAR(32) NOT NULL,
  consumer_name   VARCHAR(256),
  version         VARCHAR(32) NOT NULL DEFAULT '1.0.0',
  status          VARCHAR(32) NOT NULL DEFAULT 'active',
  capabilities    JSONB NOT NULL DEFAULT '[]'::jsonb,
  registered_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_consumers_consumer_id ON consumers(consumer_id);
CREATE INDEX IF NOT EXISTS idx_consumers_type ON consumers(consumer_type);
CREATE INDEX IF NOT EXISTS idx_consumers_status ON consumers(status);

COMMENT ON TABLE consumers IS 'Registered consumers with declared capabilities';
COMMENT ON COLUMN consumers.consumer_type IS 'legal | medical | business | one';
COMMENT ON COLUMN consumers.capabilities IS 'Array of capability references (domain.resource.action)';