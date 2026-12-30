import type { governedCore } from './governed-core'
import type { createOneSessionResolution } from './one-session-resolution'

type SessionResolver = ReturnType<typeof createOneSessionResolution>
type Core = ReturnType<typeof governedCore>

// A scoped lookup is not an admission or authorization decision.
export function createSessionWorkspaceQuery(resolveSession: SessionResolver, core: Core) {
  return async (authorization: string, requestId: string, workspaceReference: string) => {
    try {
      if (typeof workspaceReference !== 'string' || !workspaceReference.trim() ||
          workspaceReference.length > 256) return { status: 'rejected' as const }
      const session = await resolveSession(authorization, requestId)
      if (session.status !== 'verified') return { status: session.status }
      const result = await core.sessionQueries(authorization, requestId)
        .resolveWorkspace(workspaceReference, session.principalReference)
      if (result.status !== 'FOUND') return {
        status: result.status === 'UNAVAILABLE' ? 'unavailable' as const : 'rejected' as const,
      }
      const membership = result.response.membership as Record<string, unknown> | null
      if (result.response.found !== true || result.response.state !== 'active' ||
          membership?.found !== true || membership.state !== 'active') {
        return { status: 'rejected' as const }
      }
      const fresh = await resolveSession(authorization, requestId)
      if (fresh.status !== 'verified' || fresh.principalReference !== session.principalReference ||
          fresh.sessionReference !== session.sessionReference) return { status: 'unavailable' as const }
      return { status: 'resolved' as const, workspaceReference, principalReference: session.principalReference }
    } catch {
      return { status: 'unavailable' as const }
    }
  }
}
