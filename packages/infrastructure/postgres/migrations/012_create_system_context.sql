-- Migration 012: Create system_context table (Context Engine)
-- Persists SystemContext entities for the Context Engine component.

CREATE TABLE IF NOT EXISTS system_context (
  context_id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identity_id             UUID NOT NULL REFERENCES identities(id),
  organization_id         VARCHAR(128) NOT NULL REFERENCES organizations(organization_reference),
  workspace_id            VARCHAR(128) NOT NULL REFERENCES workspaces(workspace_reference),
  license_id              VARCHAR(128) NOT NULL REFERENCES licenses(license_reference),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at              TIMESTAMPTZ,
  status                  VARCHAR(32) NOT NULL DEFAULT 'active'
);

CREATE INDEX IF NOT EXISTS idx_system_context_identity ON system_context(identity_id);
CREATE INDEX IF NOT EXISTS idx_system_context_organization ON system_context(organization_id);
CREATE INDEX IF NOT EXISTS idx_system_context_workspace ON system_context(workspace_id);
CREATE INDEX IF NOT EXISTS idx_system_context_status ON system_context(status);

COMMENT ON TABLE system_context IS 'Persists SystemContext entities for Context Engine';
COMMENT ON COLUMN system_context.identity_id IS 'references the associated identity';
COMMENT ON COLUMN system_context.organization_id IS 'references the associated organization';
COMMENT ON COLUMN system_context.workspace_id IS 'references the associated workspace';
COMMENT ON COLUMN system_context.license_id IS 'references the associated license';