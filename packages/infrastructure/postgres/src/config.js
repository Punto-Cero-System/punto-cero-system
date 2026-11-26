"use strict";
// @fileoverview PostgreSQL configuration for Punto Cero System.
// Reads configuration from environment variables. No secrets are embedded.
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadPostgresConfig = loadPostgresConfig;
exports.loadPostgresPoolConfig = loadPostgresPoolConfig;
function loadPostgresConfig() {
    return {
        host: process.env.PG_HOST ?? 'localhost',
        port: parseInt(process.env.PG_PORT ?? '5432', 10),
        database: process.env.PG_DATABASE ?? 'punto_cero_system',
        user: process.env.PG_USER ?? 'punto_cero',
        password: process.env.PG_PASSWORD ?? '',
    };
}
function loadPostgresPoolConfig() {
    return {
        max: parseInt(process.env.PG_POOL_MAX ?? '10', 10),
        min: parseInt(process.env.PG_POOL_MIN ?? '2', 10),
        idleTimeoutMillis: parseInt(process.env.PG_POOL_IDLE_TIMEOUT ?? '30000', 10),
        connectionTimeoutMillis: parseInt(process.env.PG_POOL_CONNECTION_TIMEOUT ?? '5000', 10),
    };
}
