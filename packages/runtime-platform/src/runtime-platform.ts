/** 
 * RuntimePlatform - The composed runtime platform 
 * Assembles all runtime layers via dependency injection 
 * Never knows about consumers, PostgreSQL, Redis, or verticals 
 */
import { RuntimeStorage } from '../../runtime-infrastructure/src/storage/runtime-storage';
import { RuntimeBuilder } from './runtime-builder';
import { RuntimeFactory } from './runtime-factory';

export interface RuntimePlatform {
  /** Get the runtime storage abstraction */
  get storage(): RuntimeStorage;
  /** Get the runtime builder */
  get builder(): RuntimeBuilder;
  /** Get the runtime factory */
  get factory(): RuntimeFactory;
  /** Initialize the platform */
  initialize(): Promise<void>;
  /** Shutdown the platform */
  shutdown(): Promise<void>;
}