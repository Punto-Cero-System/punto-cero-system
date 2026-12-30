# One revocation recovery evidence

Status: PASS for isolated One integration; joint recovery gate 40.8 remains pending.

One revision: 273d4986da22000c2a1b8994c06dab4b28e5521f
CI: https://github.com/Punto-Cero-System/punto-cero-one/actions/runs/52844905616

Both recovery-unit and recovery-integration jobs completed successfully. The integration uses real MongoDB and One authentication functions, simulates stale revocation state by deleting a synthetic revocation, reconciles the retained record twice, and verifies HTTP 401. It is not a physical backup restore, a full HTTP federation test, or proof of authoritative checkpoint completeness.

Core revision 935547eebe2f92d94ea1669e3a6b5e2567f926d8 pins this One revision and adds both regressions to its existing federated workflow.
Core CI: https://github.com/Punto-Cero-System/punto-cero-system-core/actions/runs/52845153809
Observed in progress; no Core acceptance credit yet. Governance credential remains unresolved.

B1 acceptance remains 35/41. Production NO-GO.
