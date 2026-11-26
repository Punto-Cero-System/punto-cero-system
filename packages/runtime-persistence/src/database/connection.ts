/**
 * DatabaseConnection - Abstraction for database connectivity.
 *
 * This interface abstracts the database connection layer needed by
 * PostgresRuntimeStorage. Different providers (PG, etc.) can implement
 * this interface while keeping the storage layer decoupled.
 *
 * Currently used as a type abstraction for the PostgresRuntimeStorage
 * constructor. Real implementations will be provided for production.
 */
export interface DatabaseConnection {
  query(sql: string, params: unknown[]): Promise<{ rows: Array<{ [key: string]: unknown }> }>
}