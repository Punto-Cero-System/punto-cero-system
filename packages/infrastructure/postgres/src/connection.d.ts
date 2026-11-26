import { Pool, PoolClient, QueryResult } from 'pg';
import { PostgresConfig, PostgresPoolConfig } from './config';
/**
 * Creates (or returns) the singleton PostgreSQL connection pool.
 * Safe to call multiple times; returns the same instance.
 */
export declare function getPool(config?: PostgresConfig, poolConfig?: PostgresPoolConfig): Pool;
/**
 * Closes the pool and clears the singleton. Used for tests and graceful shutdown.
 */
export declare function closePool(): Promise<void>;
/**
 * Acquires a client from the pool. The caller MUST release the client.
 */
export declare function acquireClient(): Promise<PoolClient>;
/**
 * Executes a query with automatic client acquisition/release.
 */
export declare function query(text: string, params?: unknown[]): Promise<QueryResult>;
/**
 * Executes a query within a transaction. If the callback throws, the transaction
 * is rolled back; otherwise it is committed.
 */
export declare function transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T>;
/** Validates that the pool is connected and ready. */
export declare function validateConnection(): Promise<boolean>;
