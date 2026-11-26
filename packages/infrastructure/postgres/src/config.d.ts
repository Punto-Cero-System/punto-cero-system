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
export declare function loadPostgresConfig(): PostgresConfig;
export declare function loadPostgresPoolConfig(): PostgresPoolConfig;
