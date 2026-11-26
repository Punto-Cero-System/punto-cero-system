-- Migration 011: Create audit_events table (Core L1 - Audit Event)
-- Append-only audit trail for all core operations.

CREATE TABLE IF NOT EXISTS audit_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id        VARCHAR(64) NOT NULL UNIQUE,
  event_type      VARCHAR(64) NOT NULL,
  aggregate_type  VARCHAR(64) NOT NULL,
  aggregate_id    UUID NOT NULL REFERENCES identities(id),
  user_id_core    VARCHAR(64) REFERENCES identities(user_id_core),
  organization_id VARCHAR(128) REFERENCES organizations(organization_reference),
  tenant_id       VARCHAR(128) REFERENCES identities(user_id_core),
  vertical_id     VARCHAR(32),
  timestamp       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  source          VARCHAR(64) NOT NULL,
  version         INTEGER NOT NULL DEFAULT 1,
  metadata        JSONB NOT NULL DEFAULT '{}'::jsonb,
  correlation_id  VARCHAR(128),
  request_id      VARCHAR(128)
);

CREATE INDEX IF NOT EXISTS idx_audit_events_event_id ON audit_events(event_id);
CREATE INDEX IF NOT EXISTS idx_audit_events_type ON audit_events(event_type);
CREATE INDEX IF NOT EXISTS idx_audit_events_timestamp ON audit_events(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_events_user ON audit_events(user_id_core);
CREATE INDEX IF NOT EXISTS idx_audit_events_org ON audit_events(organization_id);

COMMENT ON TABLE audit_events IS 'Append-only audit trail for all core operations';
COMMENT ON COLUMN audit_events.event_type IS 'Type of event (identity.created, identity.mapped, etc.)';
COMMENT ON COLUMN audit_events.aggregate_type IS 'Type of aggregate (identity, organization, workspace, etc.)';
COMMENT ON COLUMN audit_events.metadata IS 'Free-form metadata (sanitized, no secrets)';