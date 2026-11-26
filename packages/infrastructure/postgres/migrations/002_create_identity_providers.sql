-- Migration 002: Create identity_providers table (Core L1 - Identity Provider Links)
-- Links external authentication providers (Google, Apple, email, legacy) to canonical identities.

CREATE TABLE IF NOT EXISTS identity_providers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id_core    VARCHAR(64) NOT NULL REFERENCES identities(user_id_core) ON DELETE CASCADE,
  provider        VARCHAR(32) NOT NULL,
  provider_user_id VARCHAR(256) NOT NULL,
  email_verified  BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (provider, provider_user_id)
);

CREATE INDEX IF NOT EXISTS idx_identity_providers_user_id_core ON identity_providers(user_id_core);
CREATE INDEX IF NOT EXISTS idx_identity_providers_provider_user ON identity_providers(provider, provider_user_id);

COMMENT ON TABLE identity_providers IS 'Links external auth providers to canonical identities';
COMMENT ON COLUMN identity_providers.provider_user_id IS 'Subject ID from the external provider (Google sub, Apple sub, etc.)';
