-- Migration 007: Create licenses table (Core L1 - License)
-- License references with organizational scope and capability list.

CREATE TABLE IF NOT EXISTS licenses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  license_reference VARCHAR(128) NOT NULL UNIQUE,
  organization_reference VARCHAR(128) NOT NULL REFERENCES organizations(organization_reference) ON DELETE CASCADE,
  status          VARCHAR(32) NOT NULL DEFAULT 'active',
  capability_references JSONB NOT NULL DEFAULT '[]'::jsonb,
  limits          JSONB NOT NULL DEFAULT '{}'::jsonb,
  valid_from      TIMESTAMPTZ,
  valid_until     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_licenses_reference ON licenses(license_reference);
CREATE INDEX IF NOT EXISTS idx_licenses_organization ON licenses(organization_reference);
CREATE INDEX IF NOT EXISTS idx_licenses_validity ON licenses(valid_from, valid_until);

COMMENT ON TABLE licenses IS 'License references with organizational scope and capability list';
COMMENT ON COLUMN licenses.capability_references IS 'Array of capability reference strings (domain.resource.action)';
COMMENT ON COLUMN licenses.limits IS 'Numeric limits map';