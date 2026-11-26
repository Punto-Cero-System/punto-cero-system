import { QueryResult } from 'pg';
export declare class BaseRepository {
    protected executeQuery(text: string, params?: unknown[]): Promise<QueryResult>;
    protected static toSnakeCase(str: string): string;
}
