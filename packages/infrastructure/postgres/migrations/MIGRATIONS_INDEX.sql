-- Migration Index for Punto Cero System PostgreSQL Infrastructure
-- Run in order: psql -U punto_cero -d punto_cero_system -f migrations/001_create_identities.sql etc.

-- Migration 001
-- +goose Up
-- +goose Down

-- Run all migrations in order:
\i migrations/001_create_identities.sql
\i migrations/002_create_identity_providers.sql
\i migrations/003_create_identity_mappings.sql
\i migrations/004_create_organizations.sql
\i migrations/005_create_workspaces.sql
\i migrations/006_create_memberships.sql
\i migrations/007_create_licenses.sql
\i migrations/008_create_entitlements.sql
\i migrations/009_create_consumers.sql
\i migrations/010_create_grants.sql
\i migrations/011_create_audit_events.sql