import { RuntimeStorage, MemoryRuntimeStorage } from '../src/index'
import { PostgresRuntimeStorage } from '../src/postgres'

describe('Storage Provider Interchangeability', () => {
  it('MemoryRuntimeStorage can be used where RuntimeStorage is expected', () => {
    const storage: RuntimeStorage = new MemoryRuntimeStorage()
    expect(storage).toBeInstanceOf(MemoryRuntimeStorage)
  })

  it('PostgresRuntimeStorage can be typed as RuntimeStorage', () => {
    const mockConnection = { query: () => Promise.resolve({ rows: [] }) }
    const storage: RuntimeStorage = new PostgresRuntimeStorage(mockConnection as any)
    expect(storage).toBeInstanceOf(PostgresRuntimeStorage)
  })

  it('Both storage types accept the same method signatures', () => {
    const testRecord = { id: 'test-1', data: 'sample' }

    // MemoryRuntimeStorage test
    const memoryStorage = new MemoryRuntimeStorage()
    memoryStorage.save('key1', testRecord)
    expect(memoryStorage.get('key1')).toEqual(testRecord)
    expect(memoryStorage.exists('key1')).toBe(true)
    memoryStorage.delete('key1')
    expect(memoryStorage.exists('key1')).toBe(false)

    // PostgresRuntimeStorage type check
    const postgresStorage = new PostgresRuntimeStorage({ query: () => Promise.resolve({ rows: [] }) } as any)
    expect(typeof postgresStorage.save).toBe('function')
    expect(typeof postgresStorage.get).toBe('function')
    expect(typeof postgresStorage.exists).toBe('function')
    expect(typeof postgresStorage.delete).toBe('function')
  })
})