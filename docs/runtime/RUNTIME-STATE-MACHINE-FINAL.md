# Runtime state machine: implementation and limitations

Status: **partial; not production certified**. The official in-process Entry
path records and checks these sequential transitions:

1. `REQUEST_RECEIVED` -> `UNTRUSTED_CONTEXT_RECEIVED`: the consumer request passes Entry's structural checks; it remains untrusted.
2. `UNTRUSTED_CONTEXT_RECEIVED` -> `AUTHORITIES_RESOLVED`: the configured orchestrator reports resolution.
3. `AUTHORITIES_RESOLVED` -> `ADMISSION_VALIDATED`: Admission reports success.
4. `ADMISSION_VALIDATED` -> `EXECUTION_ALLOWED`: the envelope has non-null `identity`, `organization`, `workspace`, and `license` members, and the Authority identity and principal agree with the admitted consumer.
5. `EXECUTION_ALLOWED` -> `CORE_EXECUTION_REQUESTED`: for a Core operation, the Runtime Orchestrator consumes the admitted-operation signal. This denotes an execution request, not a successful Core response.

The methods require stage-specific inputs and reject out-of-order transitions.
Invalid transitions throw; a rejected
Authority or verifier prevents Admission, and an incomplete envelope returns
an error before dispatch. `capabilityContext` remains optional and opaque.
The state is per request, in memory, and is not an audit log.

With the default Authority Orchestrator, the evidence verifier runs after
the six Authority steps and before capability binding and Admission. Each
verification request contains the domain, request ID, lookup reference,
provider evidence, and Authority resolution. A missing verifier returns
`unavailable / provider_not_configured`; errors also fail closed. Positive
results must provide matching reference, nonempty provider and evidence IDs,
and a parseable issuance timestamp. Only tests configure a permissive double.
Entry consumes a one-use, in-memory receipt tied to the orchestrator's result
and original request object before accepting its resolutions. A custom
orchestrator must delegate to the existing orchestrator and return its original
result; fabricated or copied results fail closed. This changes acceptance of
previously accepted custom implementations without changing their type.

These are structural and sequencing checks, not authentication. A provider ID
or timestamp does not authenticate evidence; no authorized verifier, freshness
or replay policy, cryptographic proof, or binding protocol is implemented.
Authorities currently receive unverified provider data before verification and
must not be treated as authenticated or assumed side-effect-free.

The separate `ContextEnvelopeValidator` checks the consumer identity relation
but cannot compare opaque envelope fields to resolutions without a defined
mapping. It cannot detect a well-shaped false or altered context, nor prove
that its contents derive from the resolutions. Injected orchestrators,
Admission implementations, verifiers and other privileged in-process code are
trusted and can mutate objects or bypass other boundaries. The receipt is an
in-process sequencing signal, not a cryptographic proof or immutable snapshot.
Public internal imports and direct Core Client access remain possible. No
process isolation is claimed.

Production composition still uses unavailable evidence and Authorities;
positive end-to-end outcomes are tests with doubles only. Real providers,
Authority integration, provenance-preserving envelope assembly, HTTP reference
transport, privileged isolation, and production certification remain open.
