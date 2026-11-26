-- Migration 004: Create organizations table (Core L1 - Organization)
-- Universal organizations that are vertically agnostic.

CREATE TABLE IF NOT EXISTS organizations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_reference VARCHAR(128) NOT NULL UNIQUE,
  name              VARCHAR(256) NOT NULL,
  status          VARCHAR(32) NOT NULL DEFAULT 'active',
  owner_reference VARCHAR(128) NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_organizations_reference ON organizations(organization_reference);
CREATE INDEX IF NOT EXISTS idx_organizations_owner ON organizations(owner_reference);

COMMENT ON TABLE organizations IS 'Universal organizations - vertically agnostic';
COMMENT ON COLUMN organizations.organization_reference IS 'System-wide organization reference';
COMMENT ON COLUMN organizations.owner_reference IS 'Identity reference of the organization owner';