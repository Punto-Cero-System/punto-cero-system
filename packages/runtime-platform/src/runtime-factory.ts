/** 
 * RuntimeFactory - Constructs a RuntimePlatform completely configured 
 * Allows easily changing storage implementations 
 * without modifying the rest of the Runtime 
 */
import { RuntimePlatform } from './runtime-platform';

export interface RuntimeFactory {
  /** Build with MemoryRuntimeStorage */
  withMemoryStorage(): RuntimePlatform;
  /** Build with PostgresRuntimeStorage (when available) */
  withPostgresStorage(): RuntimePlatform;
  /** Build a fully configured RuntimePlatform */
  build(): RuntimePlatform;
}