export type HealthStatus = {
  status: 'healthy' | 'degraded' | 'unhealthy'
}

export class HealthCheck {

  constructor(
    public readonly name: string,
    public readonly status: HealthStatus = { status: 'healthy' }
  ) {}
}