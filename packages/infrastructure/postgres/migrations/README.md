-- PostgreSQL Migrations for Punto Cero System Infrastructure
-- These migrations establish the Core L1 persistence layer.
-- Each migration has a corresponding .down.sql for rollback.
-- Run with: psql -U punto_cero -d punto_cero_system -f migrations/MIGRATIONS_INDEX.sql

-- Table order matters due to foreign key dependencies:
-- identities -> identity_providers, identity_mappings
-- organizations -> workspaces
-- workspaces -> organizations
-- memberships -> identities, organizations, workspaces
-- licenses -> organizations
-- entitlements -> workspaces, licenses
-- consumers (standalone, no FKs)
-- grants -> consumers (via FK)
-- audit_events -> identities, organizations (via FKs)

Revision History:
- 001: identities (identity store)
- 002: identity_providers (auth provider links)
- 003: identity_mappings (legacy->canonical mapping)
- 004: organizations (universal orgs)
- 005: workspaces (universal workspaces)
- 006: memberships (identity-org-workspace mapping)
- 007: licenses (org-scoped licenses)
- 008: entitlements (workspace+license capabilities)
- 009: consumers (registered consumers)
- 010: grants (execution grants)
- 011: audit_events (append-only audit trail)