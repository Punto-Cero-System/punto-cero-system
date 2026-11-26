/**
 * Storage Module - Runtime Storage abstractions and implementations.
 *
 * This module provides the RuntimeStorage interface and concrete implementations.
 * Services and repositories depend on this abstraction for persistence.
 */
export { RuntimeStorage } from './runtime-storage';
export { MemoryRuntimeStorage } from './memory-runtime-storage';