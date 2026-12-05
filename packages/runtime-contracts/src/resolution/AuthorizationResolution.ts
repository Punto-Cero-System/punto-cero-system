export interface AuthorizationContext {
  contextId: string
  identityId: string
  tenantId: string
  consumerId?: string
  workspaceId?: string
}

export interface AuthorizationRequest {
  context: AuthorizationContext
  capability: string
  resource: string
}

export type AuthorizationDecision =
  | { decision: 'allowed'; reason?: string }
  | { decision: 'denied'; reason: string }

export type AuthorizationResult = AuthorizationDecision
