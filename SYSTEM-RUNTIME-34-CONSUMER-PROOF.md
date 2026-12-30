# SYSTEM-RUNTIME-34 — Consumer proof candidate

## Application authentication (not user authorization)

The existing user bearer remains independently verified by One and Core. For the
official Runtime HTTP execution request, a consumer must additionally demonstrate
possession of its registered Ed25519 private key. The only key material in the
runtime database is the public SPKI key, encoded in canonical unpadded base64url.
No credentials are provisioned by the migration.

### Exact signed message (UTF-8, newline-separated, no trailing newline)

1. PUNTO-CERO-CONSUMER-PROOF-V1
2. Deployment-configured audience (not a caller field)
3. POST
4. /runtime/execute
5. consumerId from the request body
6. credentialReference from the request body
7. requestId (equal to X-Request-ID)
8. X-Consumer-Issued-At (decimal Unix seconds)
9. X-Consumer-Nonce (32 random bytes, canonical unpadded base64url)
10. SHA-256 lowercase hex of the exact HTTP entity bytes
11. SHA-256 lowercase hex of the exact Authorization header, including Bearer prefix

X-Consumer-Proof contains the canonical unpadded base64url Ed25519 signature
(64 bytes). No duplicate headers accepted. Verification uses a 60-second
maximum age and five seconds of future clock tolerance with a second
freshness check in PostgreSQL. The signer must be a server-side application,
not a browser JavaScript client holding a private key.

### Persistence and scope

Migration 0002 depends on migration 0001. The deployment-owned registry provisions
a unique key/credential reference, consumer ID, audience, validity interval,
governance approval reference, scopes, and capabilities. Public key and grants
are immutable; rotation requires a new credential and independent approval.
Revocation is irreversible. Runtime must receive only SELECT on credential
records and SELECT/INSERT on nonce records, never write access to credentials.
Each valid signature spends its nonce atomically in the durable registry, scoped
to its credential. Replay fails across processes and restarts. Point-in-time
verification checks the credential at the nonce insertion statement; new
requests are rejected after revocation. No private keys or raw user tokens are
persisted. Nonce retention/cleanup is a separate operational policy.

The HTTP handler reads exact bytes and verifies the native session before proof.
Request-local receipt feeds the existing Consumer Trust Authority and validator
interfaces without transmitting credentials through application payloads or
claiming the nonce twice. Runtime readiness, Core trust, workspace, license,
capability, evidence and authorization gates remain unchanged.

Enable candidate wiring only with RUNTIME_CONSUMER_PROOF_ENABLED=true and
RUNTIME_CONSUMER_PROOF_AUDIENCE plus the existing verified PostgreSQL configuration.
The registry approval reference is metadata; actual Governance approval and
provisioning, issuer/key custody, client-side signers, cross-repository integration,
transport deployment and all authority gates still require evidence. No live
consumer registrations, production key creation, deploy or main updates.

SYSTEM-RUNTIME-35 adds an explicitly enabled loopback-only development diagnostic on
`POST /runtime/execute`. It uses the exact signed envelope and existing session and
consumer-proof scope; it never dispatches and returns HTTP 503 with
`consumerProofVerified: true` and `admissionGranted: false`, not execution success.
