/**
 * RuntimeLifecycleManager Tests - Validar transiciones de estado y health
 * Usar exclusivamente mocks, sin PostgreSQL, Redis ni servicios reales.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { RuntimeLifecycleManager, RuntimeLifecycleManagerImpl, RuntimeLifecycleStatus } from './lifecycle-manager';
import { RuntimeBootstrap, RuntimeBootstrapImpl } from '../bootstrap/runtime-bootstrap';
import { RuntimePlatform } from '../runtime-platform';

describe('RuntimeLifecycleManager', () => {
  let mockBootstrap: RuntimeBootstrap;
  let mockPlatform: RuntimePlatform;
  let lifecycle: RuntimeLifecycleManager;

  beforeEach(() => {
    mockBootstrap = {
      initialize: async () => {},
      start: async () => {},
      stop: async () => {},
      health: async () => true
    } as RuntimeBootstrap;

    mockPlatform = {
      initialize: async () => {},
      shutdown: async () => {},
      storage: {} as any,
      builder: {} as any,
      factory: {} as any
    } as RuntimePlatform;

    lifecycle = new RuntimeLifecycleManagerImpl(mockBootstrap);
  });

  describe('estado inicial', () => {
    it('debe iniciar en estado CREATED', () => {
      const status = lifecycle.status();
      expect(status.state).toBe('CREATED');
    });

    it('debe tener timestamp en la creación', () => {
      const status = lifecycle.status();
      expect(status.timestamp).toBeInstanceOf(Date);
    });
  });

  describe('transiciones de inicialización', () => {
    it('CREATED -> INITIALIZING -> READY tras initialize', async () => {
      await lifecycle.initialize();
      const status = lifecycle.status();
      expect(status.state).toBe('READY');
    });

    it('debe transicionar a FAILED si initialize falla', async () => {
      // Bootstrap que falla
      const failingBootstrap = {
        initialize: async () => { throw new Error('Init failed'); },
        start: async () => {},
        stop: async () => {},
        health: async () => true
      } as RuntimeBootstrap;
      const failingLifecycle = new RuntimeLifecycleManagerImpl(failingBootstrap);
      await failingLifecycle.initialize();
      const status = failingLifecycle.status();
      expect(status.state).toBe('FAILED');
    });
  });

  describe('transiciones de inicio', () => {
    it('READY -> RUNNING tras start', async () => {
      await lifecycle.initialize();
      await lifecycle.start();
      const status = lifecycle.status();
      expect(status.state).toBe('RUNNING');
    });

    it('debe fallar si start llamado sin initialize', async () => {
      await lifecycle.start();
      const status = lifecycle.status();
      expect(status.state).toBe('FAILED');
    });

    it('debe fallar si start llamado dos veces', async () => {
      await lifecycle.initialize();
      await lifecycle.start();
      await lifecycle.start(); // Segunda llamada debe fallar
      const status = lifecycle.status();
      expect(status.state).toBe('FAILED');
    });
  });

  describe('transiciones de detención', () => {
    it('RUNNING -> STOPPING -> STOPPED tras stop', async () => {
      await lifecycle.initialize();
      await lifecycle.start();
      await lifecycle.stop();
      const status = lifecycle.status();
      expect(status.state).toBe('STOPPED');
    });

    it('debe fallar si stop llamado sin initialize/start', async () => {
      await lifecycle.stop();
      const status = lifecycle.status();
      expect(status.state).toBe('FAILED');
    });
  });

  describe('reinicio', () => {
    it('STOPPED -> RUNNING tras restart', async () => {
      await lifecycle.initialize();
      await lifecycle.start();
      await lifecycle.stop();
      await lifecycle.restart();
      const status = lifecycle.status();
      expect(status.state).toBe('RUNNING');
    });

    it('debe fallar restart si no está en STOPPED', async () => {
      await lifecycle.initialize();
      await lifecycle.restart(); // Aún no ha parado
      const status = lifecycle.status();
      expect(status.state).toBe('FAILED');
    });
  });

  describe('health/estado', () => {
    it('debe retornar estado correcto después de operaciones', () => {
      const status = lifecycle.status();
      expect(status.state).toBe('CREATED');
      expect(status.timestamp).toBeInstanceOf(Date);
    });

    it('debe mantener consistencia de estado', async () => {
      await lifecycle.initialize();
      await lifecycle.start();
      const status = lifecycle.status();
      expect(status.state).toBe('RUNNING');
      
      await lifecycle.stop();
      const status2 = lifecycle.status();
      expect(status2.state).toBe('STOPPED');
    });
  });
});