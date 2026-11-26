-- Migration 006: Create memberships table (Core L1 - Membership)
-- Maps identity → organization → workspace with relationship roles.

CREATE TABLE IF NOT EXISTS memberships (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  membership_reference VARCHAR(128) NOT NULL UNIQUE,
  identity_reference VARCHAR(128) NOT NULL REFERENCES identities(user_id_core) ON DELETE CASCADE,
  organization_reference VARCHAR(128) NOT NULL REFERENCES organizations(organization_reference) ON DELETE CASCADE,
  workspace_reference VARCHAR(128) REFERENCES workspaces(workspace_reference) ON DELETE SET NULL,
  scope           VARCHAR(32) NOT NULL DEFAULT 'organization',
  role_references JSONB NOT NULL DEFAULT '[]'::jsonb,
  status          VARCHAR(32) NOT NULL DEFAULT 'active',
  valid_from      TIMESTAMPTZ,
  valid_until     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_memberships_identity ON memberships(identity_reference);
CREATE INDEX IF NOT EXISTS idx_memberships_organization ON memberships(organization_reference);
CREATE INDEX IF NOT EXISTS idx_memberships_workspace ON memberships(workspace_reference);
CREATE INDEX IF NOT EXISTS idx_memberships_status ON memberships(status);

COMMENT ON TABLE memberships IS 'Maps identity → organization → workspace with relationship roles';
COMMENT ON COLUMN memberships.scope IS 'Organization-level or workspace-level membership';
COMMENT ON COLUMN memberships.role_references IS 'Array of role reference strings';