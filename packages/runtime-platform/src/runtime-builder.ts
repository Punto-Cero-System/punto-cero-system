/** 
 * RuntimeBuilder - Assembles the runtime platform 
 * Receives only dependencies, knows nothing about:
 * - Consumers
 * - PostgreSQL
 * - Redis
 * - Verticals 
 */
import { RuntimeStorage } from '../../runtime-infrastructure/src/storage/runtime-storage';
import { RuntimePlatform } from './runtime-platform';

export interface RuntimeBuilder {
  /** Set the runtime storage implementation */
  setStorage(storage: RuntimeStorage): RuntimeBuilder;
  /** Build the fully configured RuntimePlatform */
  build(): RuntimePlatform;
}