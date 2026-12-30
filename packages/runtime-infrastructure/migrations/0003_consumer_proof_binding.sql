-- Bind the immutable Runtime receipt to the exact signed envelope, without retaining it.
BEGIN;
ALTER TABLE runtime.consumer_proof_nonces
  ADD COLUMN body_digest text CHECK (body_digest ~ '^[a-f0-9]{64}$'),
  ADD COLUMN authorization_digest text CHECK (authorization_digest ~ '^[a-f0-9]{64}$'),
  ADD COLUMN signature_digest text CHECK (signature_digest ~ '^[a-f0-9]{64}$'),
  ADD CONSTRAINT consumer_proof_binding_complete CHECK (
    (body_digest IS NULL AND authorization_digest IS NULL AND signature_digest IS NULL)
    OR (body_digest IS NOT NULL AND authorization_digest IS NOT NULL AND signature_digest IS NOT NULL));
COMMIT;
