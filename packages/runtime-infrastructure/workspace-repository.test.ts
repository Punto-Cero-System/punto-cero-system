/**
 * Workspace Repository Tests
 *
 * Tests for the WorkspaceRepository implementation using MemoryRuntimeStorage.
 * Validates workspace persistence and querying operations.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRuntimeStorage } from '../src/index';
import { WorkspaceRepository } from '../src/workspace';
import type { WorkspaceRecord } from '../src/workspace/models';

// -- Test Data ----------------------------------------------------------------

const TEST_ORG = 'org-001';
const TEST_WORKSPACE = 'workspace-001';

const sampleWorkspace: WorkspaceRecord = {
    workspace_reference: TEST_WORKSPACE,
    organization_reference: TEST_ORG,
    name: 'Test Workspace',
    type: 'development',
    status: 'active',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
};

// -- Tests ----------------------------------------------------------------

describe('WorkspaceRepository', () => {
    let storage: MemoryRuntimeStorage;
    let repository: WorkspaceRepository;

    beforeEach(() => {
        storage = new MemoryRuntimeStorage();
        repository = new WorkspaceRepository(storage);
    });

    describe('createWorkspace', () => {
        it('should create a workspace and return it', () => {
            const result = repository.createWorkspace(sampleWorkspace);
            expect(result).toEqual(sampleWorkspace);
        });

        it('should store the workspace with the correct composite key', () => {
            repository.createWorkspace(sampleWorkspace);
            expect(storage.exists(`${TEST_ORG}:${TEST_WORKSPACE}`)).toBe(true);
        });
    });

    describe('getWorkspace', () => {
        it('should return null when workspace does not exist', () => {
            const result = repository.getWorkspace(TEST_WORKSPACE);
            expect(result).toBeNull();
        });
    });

    describe('getWorkspace (resolveWorkspace)', () => {
        it('should resolve a workspace that exists', () => {
            repository.createWorkspace(sampleWorkspace);
            const result = repository.resolveWorkspace(TEST_WORKSPACE, TEST_ORG);
            expect(result).not.toBeNull();
            expect(result?.workspace_reference).toBe(TEST_WORKSPACE);
            expect(result?.organization_reference).toBe(TEST_ORG);
        });

        it('should return null for a workspace that does not exist', () => {
            const result = repository.resolveWorkspace(TEST_WORKSPACE, TEST_ORG);
            expect(result).toBeNull();
        });
    });

    describe('existsWorkspace', () => {
        it('should return false for a non-existent workspace', () => {
            expect(repository.existsWorkspace(TEST_WORKSPACE, TEST_ORG)).toBe(false);
        });

        it('should return true for an existing workspace', () => {
            repository.createWorkspace(sampleWorkspace);
            expect(repository.existsWorkspace(TEST_WORKSPACE, TEST_ORG)).toBe(true);
        });
    });

    describe('deleteWorkspace', () => {
        it('should delete a workspace and make it non-existent', () => {
            repository.createWorkspace(sampleWorkspace);
            expect(repository.existsWorkspace(TEST_WORKSPACE, TEST_ORG)).toBe(true);

            repository.deleteWorkspace(TEST_WORKSPACE, TEST_ORG);
            expect(repository.existsWorkspace(TEST_WORKSPACE, TEST_ORG)).toBe(false);
        });

        it('should do nothing if workspace does not exist', () => {
            // Deleting a non-existent workspace should not throw
            expect(() => {
                repository.deleteWorkspace(TEST_WORKSPACE, TEST_ORG);
            }).not.toThrow();
        });
    });

    describe('organization isolation', () => {
        it('should isolate workspaces by organization', () => {
            const workspaceA: WorkspaceRecord = {
                ...sampleWorkspace,
                workspace_reference: 'workspace-a',
                organization_reference: 'org-a',
            };
            const workspaceB: WorkspaceRecord = {
                ...sampleWorkspace,
                workspace_reference: 'workspace-b',
                organization_reference: 'org-b',
            };

            repository.createWorkspace(workspaceA);
            repository.createWorkspace(workspaceB);

            // Workspace A should exist in org-a
            expect(repository.existsWorkspace('workspace-a', 'org-a')).toBe(true);
            // Workspace A should not exist in org-b
            expect(repository.existsWorkspace('workspace-a', 'org-b')).toBe(false);
            // Workspace B should exist in org-b
            expect(repository.existsWorkspace('workspace-b', 'org-b')).toBe(true);
            // Workspace B should not exist in org-a
            expect(repository.existsWorkspace('workspace-b', 'org-a')).toBe(false);
        });
    });

    describe('composite key buildWorkspaceKey', () => {
        it('should build the correct composite key format', () => {
            // The buildWorkspaceKey function is used internally
            // We verify the key format by checking storage operations
            const key = `${TEST_ORG}:${TEST_WORKSPACE}`;
            expect(storage.exists(key)).toBe(false);

            repository.createWorkspace(sampleWorkspace);
            expect(storage.exists(key)).toBe(true);
        });
    });
});