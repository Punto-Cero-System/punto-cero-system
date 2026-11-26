/**
 * Workspace Application Tests
 *
 * Tests for WorkspaceApplication use cases using MemoryRuntimeStorage.
 * Validates the flow: Application -> Service -> Repository -> Storage
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRuntimeStorage } from '../packages/runtime-infrastructure/src/index';
import { WorkspaceRepository } from '../packages/runtime-infrastructure/src/workspace';
import { WorkspaceService } from '../packages/runtime-infrastructure/src/services';
import { WorkspaceApplication, WorkspaceApplicationImpl } from '../src';
import type { WorkspaceRecord } from '../packages/runtime-infrastructure/src/workspace/models';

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

describe('WorkspaceApplication', () => {
    let storage: MemoryRuntimeStorage;
    let repository: WorkspaceRepository;
    let service: WorkspaceService;
    let application: WorkspaceApplication;

    beforeEach(() => {
        storage = new MemoryRuntimeStorage();
        repository = new WorkspaceRepository(storage);
        service = new WorkspaceService(repository);
        application = new WorkspaceApplicationImpl(service);
    });

    describe('createWorkspace', () => {
        it('should create a workspace through the application', () => {
            const result = application.createWorkspace(sampleWorkspace);
            expect(result).toEqual(sampleWorkspace);
        });

        it('should delegate to service', () => {
            application.createWorkspace(sampleWorkspace);
            expect(repository.existsWorkspace(TEST_WORKSPACE, TEST_ORG)).toBe(true);
        });
    });

    describe('resolveWorkspace', () => {
        it('should resolve a workspace that exists', () => {
            application.createWorkspace(sampleWorkspace);
            const result = application.resolveWorkspace(TEST_WORKSPACE, TEST_ORG);
            expect(result).not.toBeNull();
            expect(result?.workspace_reference).toBe(TEST_WORKSPACE);
        });

        it('should return null for non-existent workspace', () => {
            const result = application.resolveWorkspace('non-existent', TEST_ORG);
            expect(result).toBeNull();
        });
    });

    describe('deleteWorkspace', () => {
        it('should delete a workspace and make it non-existent', () => {
            application.createWorkspace(sampleWorkspace);
            expect(application.existsWorkspace(TEST_WORKSPACE, TEST_ORG)).toBe(true);

            // Note: WorkspaceApplication doesn't directly expose existsWorkspace,
            // but we can check through the repository
            application.deleteWorkspace(TEST_WORKSPACE, TEST_ORG);
            expect(repository.existsWorkspace(TEST_WORKSPACE, TEST_ORG)).toBe(false);
        });
    });
});