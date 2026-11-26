import { HealthCheck, HealthStatus } from '../src/health/health-check'

describe('HealthCheck', () => {
  it('should create a healthy health check by default', () => {
    const hc = new HealthCheck('app')
    expect(hc.status.status).toBe('healthy')
    expect(hc.name).toBe('app')
  })

  it('should allow setting unhealthy status', () => {
    const hc = new HealthCheck('app', { status: 'unhealthy' })
    expect(hc.status.status).toBe('unhealthy')
  })

  it('should allow setting degraded status', () => {
    const hc = new HealthCheck('app', { status: 'degraded' })
    expect(hc.status.status).toBe('degraded')
  })
})