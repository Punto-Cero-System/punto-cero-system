// @fileoverview PostgreSQL configuration for Context Engine providers.
// Loads database connection settings from environment variables.

export function loadPostgresConfig(): { host: string; port: number; database: string; user: string; password: string } {
  return {
    host: process.env.PG_HOST || 'localhost',
    port: parseInt(process.env.PG_PORT || '5432', 10),
    database: process.env.PG_DATABASE || 'punto_cero_system',
    user: process.env.PG_USER || 'punto_cero_user',
    password: process.env.PG_PASSWORD || 'password123',
  };
}