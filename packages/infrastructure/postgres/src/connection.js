"use strict";
// @fileoverview PostgreSQL connection pool for Punto Cero System.
// Manages a single pg.Pool instance with safe acquisition and release.
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPool = getPool;
exports.closePool = closePool;
exports.acquireClient = acquireClient;
exports.query = query;
exports.transaction = transaction;
exports.validateConnection = validateConnection;
const pg_1 = require("pg");
const config_1 = require("./config");
let pool = null;
/**
 * Creates (or returns) the singleton PostgreSQL connection pool.
 * Safe to call multiple times; returns the same instance.
 */
function getPool(config, poolConfig) {
    if (pool)
        return pool;
    const cfg = config ?? (0, config_1.loadPostgresConfig)();
    const pc = poolConfig ?? (0, config_1.loadPostgresPoolConfig)();
    pool = new pg_1.Pool({
        host: cfg.host,
        port: cfg.port,
        database: cfg.database,
        user: cfg.user,
        password: cfg.password,
        max: pc.max,
        min: pc.min,
        idleTimeoutMillis: pc.idleTimeoutMillis,
        connectionTimeoutMillis: pc.connectionTimeoutMillis,
    });
    pool.on('error', (err) => {
        // eslint-disable-next-line no-console
        console.error('Unexpected PostgreSQL pool error', err);
    });
    return pool;
}
/**
 * Closes the pool and clears the singleton. Used for tests and graceful shutdown.
 */
async function closePool() {
    if (pool) {
        await pool.end();
        pool = null;
    }
}
/**
 * Acquires a client from the pool. The caller MUST release the client.
 */
async function acquireClient() {
    const p = getPool();
    return p.connect();
}
/**
 * Executes a query with automatic client acquisition/release.
 */
async function query(text, params) {
    const p = getPool();
    return p.query(text, params);
}
/**
 * Executes a query within a transaction. If the callback throws, the transaction
 * is rolled back; otherwise it is committed.
 */
async function transaction(callback) {
    const client = await acquireClient();
    try {
        await client.query('BEGIN');
        const result = await callback(client);
        await client.query('COMMIT');
        return result;
    }
    catch (err) {
        await client.query('ROLLBACK').catch(() => {
            // Swallow rollback errors; the original error takes precedence.
        });
        throw err;
    }
    finally {
        client.release();
    }
}
/** Validates that the pool is connected and ready. */
async function validateConnection() {
    if (!pool) {
        return false;
    }
    try {
        await pool.query('SELECT 1');
        return true;
    }
    catch (err) {
        console.error('PostgreSQL connection validation failed', err);
        return false;
    }
}
