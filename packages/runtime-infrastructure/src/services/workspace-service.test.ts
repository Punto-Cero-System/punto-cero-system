/**
 * Workspace Service Tests
 *
 * Tests for WorkspaceService implementation using MemoryRuntimeStorage.
 * Validates service orchestration of WorkspaceRepository.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRuntimeStorage } from '../index';
import { WorkspaceRepository } from '../workspace';
import { WorkspaceService, createWorkspaceService } from './';
import type { WorkspaceRecord } from '../workspace/models';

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

describe('WorkspaceService', () => {
    let storage: MemoryRuntimeStorage;
    let repository: WorkspaceRepository;
    let service: WorkspaceService;

    beforeEach(() => {
        storage = new MemoryRuntimeStorage();
        repository = new WorkspaceRepository(storage);
        service = createWorkspaceService(repository);
    });

    describe('createWorkspace', () => {
        it('should create a workspace through the service', () => {
            const result = service.createWorkspace(sampleWorkspace);
            expect(result).toEqual(sampleWorkspace);
        });

        it('should delegate to repository', () => {
            service.createWorkspace(sampleWorkspace);
            expect(repository.existsWorkspace(TEST_WORKSPACE, TEST_ORG)).toBe(true);
        });
    });

    describe('resolveWorkspace', () => {
        it('should resolve a workspace that exists', () => {
            service.createWorkspace(sampleWorkspace);
            const result = service.resolveWorkspace(TEST_WORKSPACE, TEST_ORG);
            expect(result).not.toBeNull();
            expect(result?.workspace_reference).toBe(TEST_WORKSPACE);
        });

        it('should return null for non-existent workspace', () => {
            const result = service.resolveWorkspace('non-existent', TEST_ORG);
            expect(result).toBeNull();
        });
    });

    describe('existsWorkspace', () => {
        it('should return false for non-existent workspace', () => {
            expect(service.existsWorkspace(TEST_WORKSPACE, TEST_ORG)).toBe(false);
        });

        it('should return true for existing workspace', () => {
            service.createWorkspace(sampleWorkspace);
            expect(service.existsWorkspace(TEST_WORKSPACE, TEST_ORG)).toBe(true);
        });
    });

    describe('deleteWorkspace', () => {
        it('should delete a workspace and make it non-existent', () => {
            service.createWorkspace(sampleWorkspace);
            expect(service.existsWorkspace(TEST_WORKSPACE, TEST_ORG)).toBe(true);

            service.deleteWorkspace(TEST_WORKSPACE, TEST_ORG);
            expect(service.existsWorkspace(TEST_WORKSPACE, TEST_ORG)).toBe(false);
        });

        it('should do nothing if workspace does not exist', () => {
            expect(() => {
                service.deleteWorkspace('non-existent', TEST_ORG);
            }).not.toThrow();
        });
    });
});