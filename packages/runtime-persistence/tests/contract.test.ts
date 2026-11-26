import { RuntimeStorage, MemoryRuntimeStorage } from '../src/index'
import { PostgresRuntimeStorage } from '../src/postgres'

describe('RuntimeStorage Contract', () => {
  it('MemoryRuntimeStorage implements RuntimeStorage interface', () => {
    const storage: RuntimeStorage = new MemoryRuntimeStorage()
    expect(storage).toBeDefined()
    expect(typeof storage.save).toBe('function')
    expect(typeof storage.get).toBe('function')
    expect(typeof storage.exists).toBe('function')
    expect(typeof storage.delete).toBe('function')
  })

  it('PostgresRuntimeStorage implements RuntimeStorage interface', () => {
    const mockConnection: { query: any } = { query: () => Promise.resolve({ rows: [] }) }
    const storage: RuntimeStorage = new PostgresRuntimeStorage(mockConnection as any)
    expect(storage).toBeDefined()
    expect(typeof storage.save).toBe('function')
    expect(typeof storage.get).toBe('function')
    expect(typeof storage.exists).toBe('function')
    expect(typeof storage.delete).toBe('function')
  })

  it('Both implementations have the same method signatures', () => {
    const memoryMethods = ['save', 'get', 'exists', 'delete']
    const postgresMethods = ['save', 'get', 'exists', 'delete']

    memoryMethods.forEach(method => {
      expect(typeof (MemoryRuntimeStorage.prototype as any)[method]).toBe('function')
    })

    postgresMethods.forEach(method => {
      expect(typeof (PostgresRuntimeStorage.prototype as any)[method]).toBe('function')
    })
  })
})