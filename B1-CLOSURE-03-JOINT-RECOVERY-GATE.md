# B1 joint recovery gate

Pending execution. Keep ingress closed throughout.

- Pin System, Core, One, Infrastructure and Governance revisions and image digests.
- Capture coordinated PostgreSQL and MongoDB backups and authoritative revocation/nonce checkpoints.
- Restore into isolated databases; compare records, indexes and migration state.
- Reconcile post-backup revocations, consumed nonces and operation evidence against authenticated complete sources; stop if unavailable.
- Restart Core and Runtime with official contracts; verify health and authority probes.
- Run valid universal execution, revoked and expired session rejection, replay rejection, cross-organization denial and durable operation evidence retrieval.
- Record actual recovery times, data loss, source revisions and CI evidence.
- Keep gate 40.8 pending until all checks pass. Synthetic independent tests do not satisfy this gate.
