-- Migration 002 Down: Drop identity_providers table

DROP TABLE IF EXISTS identity_providers CASCADE;
-- Also drops dependent: identity_mappings (via CASCADE in later migrations)