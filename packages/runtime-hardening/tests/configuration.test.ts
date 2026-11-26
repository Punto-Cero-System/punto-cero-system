import { RuntimeConfig } from '../src/configuration/runtime-config'

describe('RuntimeConfig', () => {
  it('should accept valid configuration', () => {
    const config: RuntimeConfig = {
      environment: 'production',
      version: '1.0.0',
      features: { flagA: true, flagB: false }
    }
    expect(config.environment).toBe('production')
    expect(config.version).toBe('1.0.0')
    expect(config.features).toEqual({ flagA: true, flagB: false })
  })

  it('should accept configuration without features', () => {
    const config: RuntimeConfig = {
      environment: 'development',
      version: '0.1.0'
    }
    expect(config.environment).toBe('development')
    expect(config.version).toBe('0.1.0')
    expect(config.features).toBeUndefined()
  })
})