/** Legal Request - Punto Cero System
 * Solicitud legal Core <-> Adapter.
 * Reutiliza los tipos base de runtime-contracts.
 */

export interface LegalRequest {
  request_id: string
  consumer_id: string
  consumer_type: 'legal'
  capability_reference: string
  action: 'case-management' | 'document-review' | 'client-query' | 'workflow-execution'
  payload: {
    target: string
    case_id?: string
    client_id?: string
  }
  timestamp: string
}

/** Legal Response - Punto Cero System
 * Respuesta legal Core <-> Adapter.
 * Reutiliza los tipos base de runtime-contracts.
 */

export interface LegalResponse {
  execution_id: string
  success: boolean
  execution_state: 'completed' | 'failed' | 'pending'
  identity?: {
    identity_reference: string
    identity_state: 'active' | 'inactive'
    verified: boolean
  }
  context?: {
    organization: string
    workspace: string
    case_id: string
    environment: 'production' | 'development'
  }
  authorization?: {
    decision: 'ALLOW' | 'DENY'
    scopes: string[]
    roles: string[]
  }
  capability?: {
    capability_reference: string
    state: 'resolved' | 'pending'
    allowed: boolean
  }
  audit?: string
  error?: string
}