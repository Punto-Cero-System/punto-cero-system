import type { AuthorityExecutionContext } from './AuthorityExecutionContext'
import type { RuntimePersistenceSession } from './RuntimePersistenceSession'
import type { EvidenceResult } from '../ports/RuntimeEvidenceVerificationPort'

const sessions = new WeakMap<AuthorityExecutionContext, RuntimePersistenceSession>()

export function bindPersistenceEvidence(context: AuthorityExecutionContext, session: RuntimePersistenceSession): void {
  sessions.set(context, session)
}

export function unbindPersistenceEvidence(context: AuthorityExecutionContext): void {
  sessions.delete(context)
}

export async function persistEvidenceReference(
  context: AuthorityExecutionContext,
  evidence: Extract<EvidenceResult, { status: 'verified' }>,
): Promise<void> {
  const session = sessions.get(context)
  if (session !== undefined) await session.storeEvidence(evidence)
}
