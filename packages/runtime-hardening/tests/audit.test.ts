import { AuditEvent } from '../src/audit/audit-event'

describe('AuditEvent', () => {
  it('should create a minimal audit event', () => {
    const event: AuditEvent = {
      id: 'evt-001',
      eventType: 'login',
      timestamp: new Date().toISOString()
    }
    expect(event.id).toBe('evt-001')
    expect(event.eventType).toBe('login')
    expect(event.timestamp).toBeTruthy()
    expect(event.actor).toBeUndefined()
    expect(event.consumerId).toBeUndefined()
    expect(event.workspaceReference).toBeUndefined()
    expect(event.metadata).toBeUndefined()
  })

  it('should create a complete audit event', () => {
    const event: AuditEvent = {
      id: 'evt-002',
      eventType: 'api_call',
      timestamp: new Date().toISOString(),
      actor: 'user-123',
      consumerId: 'consumer-456',
      workspaceReference: 'workspace-789',
      metadata: { path: '/api/status', method: 'GET' }
    }
    expect(event.id).toBe('evt-002')
    expect(event.eventType).toBe('api_call')
    expect(event.actor).toBe('user-123')
    expect(event.consumerId).toBe('consumer-456')
    expect(event.workspaceReference).toBe('workspace-789')
    expect(event.metadata).toEqual({ path: '/api/status', method: 'GET' })
  })
})