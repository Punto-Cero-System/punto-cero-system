-- Migration 008: Create entitlements table (Core L1 - Entitlement)
-- Capability entitlements scoped to workspace + license.

CREATE TABLE IF NOT EXISTS entitlements (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entitlement_reference VARCHAR(128) NOT NULL UNIQUE,
  workspace_reference   VARCHAR(128) NOT NULL REFERENCES workspaces(workspace_reference) ON DELETE CASCADE,
  capability_reference  VARCHAR(128) NOT NULL,
  license_reference     VARCHAR(128) NOT NULL REFERENCES licenses(license_reference) ON DELETE CASCADE,
  limits              JSONB NOT NULL DEFAULT '{}'::jsonb,
  status              VARCHAR(32) NOT NULL DEFAULT 'active',
  valid_from          TIMESTAMPTZ,
  valid_until         TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_entitlements_workspace ON entitlements(workspace_reference);
CREATE INDEX IF NOT EXISTS idx_entitlements_capability ON entitlements(capability_reference);
CREATE INDEX IF NOT EXISTS idx_entitlements_license ON entitlements(license_reference);
CREATE INDEX IF NOT EXISTS idx_entitlements_validity ON entitlements(valid_from, valid_until);

COMMENT ON TABLE entitlements IS 'Capability entitlements scoped to workspace + license';
COMMENT ON COLUMN entitlements.license_reference IS 'FK to licenses table';