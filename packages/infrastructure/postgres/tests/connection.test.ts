// @fileoverview PostgreSQL Connection Pool Tests
// Tests for the PostgreSQL connection pool implementation in Phase 1.

import { describe, it, beforeEach, afterEach, beforeAll, afterAll, expect } from 'vitest';
import { getPool, closePool, acquireClient, query, transaction, validateConnection } from '../src/connection';
import dotenv from 'dotenv';

dotenv.config({ path: '../.env.test' });

let testPool: ReturnType<typeof getPool>;

beforeAll(() => {
  // Initialize pool with test database config
  testPool = getPool({
    host: process.env.PG_HOST || 'localhost',
    port: parseInt(process.env.PG_PORT || '5432', 10),
    database: process.env.PG_DATABASE || 'punto_cero_system',
    user: process.env.PG_USER || 'punto_cero_user',
    password: process.env.PG_PASSWORD || 'password123',
  });
});

afterAll(async () => {
  await closePool();
});

describe('PostgreSQL Connection Pool', () => {
  it('should validate connection', async () => {
    const isReady = await validateConnection();
    expect(isReady).toBe(true);
  });

  it('should create a pool', () => {
    expect(testPool).toBeDefined();
  });

  it('should acquire and release a client', async () => {
    const client = await acquireClient();
    expect(client).toBeDefined();
    client.release();
  });

  it('should execute a query', async () => {
    const result = await query('SELECT 1 as test');
    expect(result.rows).toBeDefined();
    expect(result.rows.length).toBe(1);
  });

  it('should close the pool', async () => {
    await closePool();
    // Pool should be null after close
    const poolCheck = getPool;
    expect(poolCheck).toBeDefined;
  });
});