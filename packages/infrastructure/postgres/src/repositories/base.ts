// @fileoverview Base repository class for PostgreSQL-backed repositories.
// Provides common query execution and error handling.

import { QueryResult } from 'pg';
import { query } from '../connection';

export class BaseRepository {
  protected async executeQuery(text: string, params?: unknown[]): Promise<QueryResult> {
    return query(text, params);
  }

  protected static toSnakeCase(str: string): string {
    return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
  }
}
