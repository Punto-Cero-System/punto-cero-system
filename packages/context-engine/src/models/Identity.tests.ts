import { createIdentityUniversal, type IdentityUniversal } from './Identity';

describe('createIdentityUniversal factory', () => {
  it('creates a record with explicit lifecycle state and source', () => {
    const identity = createIdentityUniversal({
      identityId: 'factory-id-123',
      identityType: 'user',
      status: 'active',
      source: 'institutional',
    });
    expect(identity.identityId).toBe('factory-id-123');
    expect(identity.identityType).toBe('user');
    expect(identity.status).toBe('active');
    expect(identity.source).toBe('institutional');
    expect(identity.createdAt).toBeDefined();
    expect(identity.updatedAt).toBeDefined();
  });

  it('creates a record with supplied timestamps and state', () => {
    const createdAt = '2024-06-15T10:30:00.000Z';
    const updatedAt = '2024-06-15T11:00:00.000Z';
    const identity = createIdentityUniversal({
      identityId: 'custom-id',
      identityType: 'admin',
      status: 'inactive',
      source: 'institutional',
      createdAt,
      updatedAt,
    });
    expect(identity.status).toBe('inactive');
    expect(identity.source).toBe('institutional');
    expect(identity.createdAt).toBe(createdAt);
    expect(identity.updatedAt).toBe(updatedAt);
  });

  it('throws when identityId is empty', () => {
    expect(() => createIdentityUniversal({
      identityId: '',
      identityType: 'user',
      status: 'active',
      source: 'system',
    })).toThrow('identityId es requerido');
  });

  it('throws when identityType is empty', () => {
    expect(() => createIdentityUniversal({
      identityId: 'test-id',
      identityType: '',
      status: 'active',
      source: 'system',
    })).toThrow('identityType es requerido');
  });

  it('does not infer an active status', () => {
    const input = {
      identityId: 'missing-status',
      identityType: 'user',
      source: 'system',
    } as any;
    expect(() => createIdentityUniversal(input)).toThrow('status es requerido');
  });

  it('does not infer a source', () => {
    const input = {
      identityId: 'missing-source',
      identityType: 'user',
      status: 'active',
    } as any;
    expect(() => createIdentityUniversal(input)).toThrow('source es requerido');
  });
});

describe('IdentityUniversal structure', () => {
  it('retains the required identity and lifecycle fields', () => {
    const identity: IdentityUniversal = {
      identityId: 'compatible-id',
      identityType: 'professional',
      status: 'active',
      source: 'institutional',
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    };
    expect(identity.identityId).toBeDefined();
    expect(identity.identityType).toBeDefined();
    expect(identity.status).toBeDefined();
    expect(identity.source).toBeDefined();
  });
});