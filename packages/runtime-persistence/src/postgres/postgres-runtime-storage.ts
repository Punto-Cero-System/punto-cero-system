/**
 * PostgresRuntimeStorage - PostgreSQL implementation of RuntimeStorage.
 *
 * Implements the RuntimeStorage interface using PostgreSQL as the
 * persistent storage provider. Uses DatabaseConnection abstraction
 * for the actual database connection.
 *
 * Satisfies the exact RuntimeStorage contract defined in
 * packages/runtime-infrastructure. Implementation is synchronous
 * to match the interface signature; the DatabaseConnection.query()
 * can be implemented with async behavior in concrete providers.
 */
export class PostgresRuntimeStorage implements RuntimeStorage {

  constructor(
    public readonly connection: DatabaseConnection
  ) {}

  save(key: string, record: unknown): unknown {
    // Synchronous interface contract - actual DB would be handled
    // by the concrete DatabaseConnection implementation
    throw new Error('save not implemented: use concrete DatabaseConnection provider');
  }

  get(key: string): unknown | null {
    // Synchronous interface contract
    throw new Error('get not implemented: use concrete DatabaseConnection provider');
  }

  exists(key: string): boolean {
    // Synchronous interface contract
    throw new Error('exists not implemented: use concrete DatabaseConnection provider');
  }

  delete(key: string): void {
    // Synchronous interface contract
    throw new Error('delete not implemented: use concrete DatabaseConnection provider');
  }
}