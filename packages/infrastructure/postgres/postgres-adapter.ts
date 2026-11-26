// PostgreSQL Adapter for Repository Ports
// FASE 16 BLOQUE 1 - Production Foundation Infrastructure
// Horizontal (no vertical logic): Legal, Medical, Business, One

// Database connection configuration
export interface PostgresConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
}

// Connection pool configuration
export interface PostgresPoolConfig {
  max: number;
  min: number;
  idleTimeout: number;
}

// Query result interface
export interface PostgresResult {
  rows: any[];
  rowCount: number;
}