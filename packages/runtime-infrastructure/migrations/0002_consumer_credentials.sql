-- Candidate migration; requires reviewed runtime schema (0001) and deployment approval.
-- No seed consumers, keys, grants or production authority decisions.
BEGIN;

CREATE TABLE runtime.consumer_credentials (
  credential_reference text PRIMARY KEY CHECK (credential_reference ~ '^[A-Za-z0-9._:-]{1,128}$'),
  consumer_id text NOT NULL CHECK (consumer_id ~ '^[A-Za-z0-9._:-]{1,128}$'),
  audience text NOT NULL CHECK (length(audience) BETWEEN 1 AND 256),
  public_key text NOT NULL UNIQUE CHECK (public_key ~ '^[A-Za-z0-9_-]{59}$'),
  approval_reference text NOT NULL CHECK (approval_reference ~ '^[A-Za-z0-9._:-]{1,128}$'),
  scopes text[] NOT NULL CHECK (cardinality(scopes) BETWEEN 1 AND 128),
  capabilities text[] NOT NULL CHECK (cardinality(capabilities) <= 128),
  state text NOT NULL DEFAULT 'suspended' CHECK (state IN ('active','suspended','revoked')),
  valid_from timestamptz NOT NULL,
  valid_until timestamptz NOT NULL CHECK (valid_until > valid_from)
);

CREATE TABLE runtime.consumer_proof_nonces (
  credential_reference text NOT NULL REFERENCES runtime.consumer_credentials (credential_reference),
  nonce text NOT NULL CHECK (nonce ~ '^[A-Za-z0-9_-]{43}$'),
  request_reference text NOT NULL CHECK (length(request_reference) BETWEEN 1 AND 128),
  signed_at timestamptz NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (credential_reference, nonce)
);

CREATE FUNCTION runtime.prevent_consumer_credential_rewrite() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Consumer credential history is immutable';
  END IF;
  IF (to_jsonb(OLD) - 'state') IS DISTINCT FROM (to_jsonb(NEW) - 'state')
     OR (OLD.state = 'revoked' AND NEW.state <> 'revoked') THEN
    RAISE EXCEPTION 'Consumer credential changes require a new approval and reference';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER consumer_credential_history
  BEFORE UPDATE OR DELETE ON runtime.consumer_credentials
  FOR EACH ROW EXECUTE FUNCTION runtime.prevent_consumer_credential_rewrite();
CREATE TRIGGER consumer_proof_nonce_history
  BEFORE UPDATE OR DELETE ON runtime.consumer_proof_nonces
  FOR EACH ROW EXECUTE FUNCTION runtime.prevent_history_mutation();

REVOKE ALL ON runtime.consumer_credentials, runtime.consumer_proof_nonces FROM PUBLIC;
COMMIT;
