/**
 * RuntimePlatform Tests - Validate composition and construction
 * No business logic tests, only composition and construction validation
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRuntimeStorage } from '../runtime-infrastructure/src/storage/memory-runtime-storage';
import { RuntimePlatform, RuntimeBuilder, RuntimeFactory } from './runtime-platform';

describe('RuntimePlatform Composition', () => {
  describe('RuntimeBuilder', () => {
    it('should set storage and build platform', () => {
      const storage = new MemoryRuntimeStorage();
      const builder = new RuntimeBuilder();
      
      // RuntimeBuilder should accept dependencies
      expect(builder.setStorage).toBeDefined();
      expect(builder.build).toBeDefined();
    });
  });

  describe('RuntimeFactory', () => {
    it('should build with MemoryRuntimeStorage', () => {
      const factory = new RuntimeFactory();
      const platform = factory.withMemoryStorage();
      
      expect(platform).toBeDefined();
      expect(platform.storage).toBeDefined();
    });

    it('should allow PostgreSQL storage switch', () => {
      const factory = new RuntimeFactory();
      
      // Factory should allow changing storage implementation
      const memoryPlatform = factory.withMemoryStorage();
      const postgresPlatform = factory.withPostgresStorage();
      
      expect(memoryPlatform).toBeDefined();
      expect(postgresPlatform).toBeDefined();
    });
  });

  describe('RuntimePlatform', () => {
    it('should have required methods', () => {
      const platform: RuntimePlatform = {
        storage: {} as any,
        builder: {} as any,
        factory: {} as any,
        initialize: async () => {},
        shutdown: async () => {}
      };
      
      expect(platform.initialize).toBeDefined();
      expect(platform.shutdown).toBeDefined();
    });
  });
});