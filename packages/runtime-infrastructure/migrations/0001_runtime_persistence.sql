-- Draft for review. Do not apply until the target PostgreSQL version,
-- deployment role, isolated environment, and migration process are approved.
BEGIN;

CREATE SCHEMA runtime;

CREATE TABLE runtime.runtime_executions (
  execution_id text PRIMARY KEY CHECK (length(trim(execution_id)) > 0),
  consumer_reference text NOT NULL CHECK (length(trim(consumer_reference)) > 0),
  operation_reference text NOT NULL CHECK (length(trim(operation_reference)) > 0),
  state text NOT NULL CHECK (state IN (
    'REQUEST_RECEIVED',
    'UNTRUSTED_CONTEXT_RECEIVED',
    'AUTHORITIES_RESOLVED',
    'ADMISSION_VALIDATED',
    'EXECUTION_ALLOWED',
    'CORE_EXECUTION_REQUESTED'
  )),
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL CHECK (updated_at >= created_at)
);

CREATE TABLE runtime.runtime_state_transitions (
  transition_id text PRIMARY KEY CHECK (length(trim(transition_id)) > 0),
  execution_id text NOT NULL REFERENCES runtime.runtime_executions (execution_id),
  from_state text NOT NULL,
  to_state text NOT NULL,
  transition_result text NOT NULL CHECK (length(trim(transition_result)) > 0),
  created_at timestamptz NOT NULL
);

CREATE TABLE runtime.runtime_evidence_references (
  evidence_reference_id text PRIMARY KEY CHECK (length(trim(evidence_reference_id)) > 0),
  execution_id text NOT NULL REFERENCES runtime.runtime_executions (execution_id),
  external_reference text NOT NULL CHECK (length(trim(external_reference)) > 0),
  provider_reference text NOT NULL CHECK (length(trim(provider_reference)) > 0),
  verification_status text NOT NULL CHECK (length(trim(verification_status)) > 0),
  created_at timestamptz NOT NULL
);

CREATE TABLE runtime.runtime_audit_records (
  audit_id text PRIMARY KEY CHECK (length(trim(audit_id)) > 0),
  execution_id text NOT NULL REFERENCES runtime.runtime_executions (execution_id),
  event_type text NOT NULL CHECK (length(trim(event_type)) > 0),
  event_metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (event_metadata = '{}'::jsonb),
  created_at timestamptz NOT NULL
);

CREATE INDEX runtime_state_transitions_execution_created_idx
  ON runtime.runtime_state_transitions (execution_id, created_at);
CREATE INDEX runtime_evidence_references_execution_created_idx
  ON runtime.runtime_evidence_references (execution_id, created_at);
CREATE INDEX runtime_audit_records_execution_created_idx
  ON runtime.runtime_audit_records (execution_id, created_at);

CREATE FUNCTION runtime.prevent_history_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Runtime history is immutable';
END;
$$;

CREATE TRIGGER runtime_executions_no_delete
  BEFORE DELETE ON runtime.runtime_executions
  FOR EACH ROW EXECUTE FUNCTION runtime.prevent_history_mutation();
CREATE TRIGGER runtime_state_transitions_immutable
  BEFORE UPDATE OR DELETE ON runtime.runtime_state_transitions
  FOR EACH ROW EXECUTE FUNCTION runtime.prevent_history_mutation();
CREATE TRIGGER runtime_evidence_references_immutable
  BEFORE UPDATE OR DELETE ON runtime.runtime_evidence_references
  FOR EACH ROW EXECUTE FUNCTION runtime.prevent_history_mutation();
CREATE TRIGGER runtime_audit_records_immutable
  BEFORE UPDATE OR DELETE ON runtime.runtime_audit_records
  FOR EACH ROW EXECUTE FUNCTION runtime.prevent_history_mutation();

COMMIT;
