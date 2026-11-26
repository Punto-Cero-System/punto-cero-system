-- Migration 013: Create system_sessions table (Session Engine)
-- Persists system sessions linked to identity references.

CREATE TABLE IF NOT EXISTS system_sessions (
  session_id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identity_id             UUID NOT NULL REFERENCES identities(id),
  started_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_accessed           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at              TIMESTAMPTZ NOT NULL,
  status                  VARCHAR(32) NOT NULL DEFAULT 'active'
);

CREATE INDEX IF NOT EXISTS idx_system_sessions_identity ON system_sessions(identity_id);
CREATE INDEX IF NOT EXISTS idx_system_sessions_expires ON system_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_system_sessions_status ON system_sessions(status);

COMMENT ON TABLE system_sessions IS 'Persists system sessions linked to identity references';
COMMENT ON COLUMN system_sessions.started_at IS 'When the session was created';
COMMENT ON COLUMN system_sessions.last_accessed IS 'When the session was last accessed';
COMMENT ON COLUMN system_sessions.expires_at IS 'When the session expires';