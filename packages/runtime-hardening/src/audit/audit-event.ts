export interface AuditEvent {
  id: string
  eventType: string
  timestamp: string
  actor?: string
  consumerId?: string
  workspaceReference?: string
  metadata?: unknown
}