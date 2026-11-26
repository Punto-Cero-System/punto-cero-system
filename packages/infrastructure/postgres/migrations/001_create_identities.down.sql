-- Migration 001 Down: Drop identities table

DROP TABLE IF EXISTS identities CASCADE;
-- Also drops dependent tables: identity_providers, identity_mappings (due to CASCADE)