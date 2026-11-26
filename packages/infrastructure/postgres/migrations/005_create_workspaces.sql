-- Migration 005: Create workspaces table (Core L1 - Workspace)
-- Universal workspaces vertically agnostic.

CREATE TABLE IF NOT EXISTS workspaces (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_reference VARCHAR(128) NOT NULL UNIQUE,
  organization_reference VARCHAR(128) NOT NULL REFERENCES organizations(organization_reference) ON DELETE CASCADE,
  name              VARCHAR(256) NOT NULL,
  status          VARCHAR(32) NOT NULL DEFAULT 'active',
  vertical        VARCHAR(32) NOT NULL DEFAULT 'system',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workspaces_reference ON workspaces(workspace_reference);
CREATE INDEX IF NOT EXISTS idx_workspaces_org ON workspaces(organization_reference);
CREATE INDEX IF NOT EXISTS idx_workspaces_vertical ON workspaces(vertical);

COMMENT ON TABLE workspaces IS 'Universal workspaces - vertically agnostic';
COMMENT ON COLUMN workspaces.vertical IS 'Vertical identifier (system, legal, medical, etc.)';