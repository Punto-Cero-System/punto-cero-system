import { MemoryRuntimeLogger } from '../src/logging/runtime-logger'

describe('MemoryRuntimeLogger', () => {
  let logger: MemoryRuntimeLogger

  beforeEach(() => {
    logger = new MemoryRuntimeLogger()
  })

  it('should register info events', () => {
    logger.info('test.info', { key: 'value' })
    const logs = logger.getLogs()
    expect(logs.length).toBe(1)
    expect(logs[0].event).toBe('test.info')
    expect(logs[0].metadata).toEqual({ key: 'value' })
  })

  it('should register warn events', () => {
    logger.warn('test.warn')
    const logs = logger.getLogs()
    expect(logs.length).toBe(1)
    expect(logs[0].event).toBe('test.warn')
  })

  it('should register error events', () => {
    logger.error('test.error', { error: 'Something failed' })
    const logs = logger.getLogs()
    expect(logs.length).toBe(1)
    expect(logs[0].event).toBe('test.error')
    expect(logs[0].metadata).toEqual({ error: 'Something failed' })
  })

  it('should retrieve all logs via getLogs', () => {
    logger.info('first')
    logger.warn('second')
    logger.error('third')
    const logs = logger.getLogs()
    expect(logs.length).toBe(3)
  })
})