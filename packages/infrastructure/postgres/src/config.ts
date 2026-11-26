// @fileoverview PostgreSQL configuration for Punto Cero System.
// Reads configuration from environment variables. No secrets are embedded.

export interface PostgresConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
}

export interface PostgresPoolConfig {
  max: number;
  min: number;
  idleTimeoutMillis: number;
  connectionTimeoutMillis: number;
}

export function loadPostgresConfig(): PostgresConfig {
  return {
    host: process.env.PG_HOST ?? 'localhost',
    port: parseInt(process.env.PG_PORT ?? '5432', 10),
    database: process.env.PG_DATABASE ?? 'punto_cero_system',
    user: process.env.PG_USER ?? 'punto_cero',
    password: process.env.PG_PASSWORD ?? '',
  };
}

export function loadPostgresPoolConfig(): PostgresPoolConfig {
  return {
    max: parseInt(process.env.PG_POOL_MAX ?? '10', 10),
    min: parseInt(process.env.PG_POOL_MIN ?? '2', 10),
    idleTimeoutMillis: parseInt(process.env.PG_POOL_IDLE_TIMEOUT ?? '30000', 10),
    connectionTimeoutMillis: parseInt(process.env.PG_POOL_CONNECTION_TIMEOUT ?? '5000', 10),
  };
}
