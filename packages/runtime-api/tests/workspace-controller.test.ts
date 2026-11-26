/**
 * Workspace Controller Tests
 *
 * Tests for WorkspaceController using the Application Layer.
 * Validates the flow: Controller -> Application -> Service -> Repository -> Storage
 */

import { describe, it, expect } from 'vitest';
import { WorkspaceController } from '../packages/runtime-api/src/controllers/workspace-controller';
import { WorkspaceControllerImpl } from '../packages/runtime-api/src/controllers/workspace-controller';
import { WorkspaceApplication } from '../packages/runtime-api/src/index';
import { WorkspaceApplicationImpl } from '../packages/runtime-api/src/index';
import { MemoryRuntimeStorage } from '../packages/runtime-infrastructure/src/index';
import { WorkspaceRepository } from '../packages/runtime-infrastructure/src/workspace';
import { WorkspaceService } from '../packages/runtime-infrastructure/src/services';

describe('WorkspaceController', () => {
    let storage: MemoryRuntimeStorage;
    let repository: WorkspaceRepository;
    let service: WorkspaceService;
    let application: WorkspaceApplication;
    let controller: WorkspaceController;

    beforeEach(() => {
        storage = new MemoryRuntimeStorage();
        repository = new WorkspaceRepository(storage);
        service = new WorkspaceService(repository);
        application = new WorkspaceApplicationImpl(service);
        controller = new WorkspaceControllerImpl(application);
    });

    describe('createWorkspace', () => {
        it('should create a workspace through controller -> application -> service', () => {
            const workspace: any = {
                workspace_reference: 'test-ws',
                organization_reference: 'test-org',
                name: 'Test',
                type: 'development',
                status: 'active',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };

            const result = controller.createWorkspace(workspace);
            expect(result).toEqual(workspace);
        });

        it('should delegate to application layer', () => {
            const workspace = {
                workspace_reference: 'test-ws',
                organization_reference: 'test-org',
                name: 'Test',
                type: 'development',
                status: 'active',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };

            controller.createWorkspace(workspace);
            expect(repository.existsWorkspace('test-ws', 'test-org')).toBe(true);
        });
    });

    describe('getWorkspace', () => {
        it('should return null for non-existent workspace', () => {
            const result = controller.getWorkspace('non-existent');
            expect(result).toBeNull();
        });

        it('should retrieve a created workspace', () => {
            const workspace = {
                workspace_reference: 'test-ws',
                organization_reference: 'test-org',
                name: 'Test',
                type: 'development',
                status: 'active',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };

            controller.createWorkspace(workspace);
            const result = controller.getWorkspace('test-ws');
            expect(result).not.toBeNull();
            expect(result?.workspace_reference).toBe('test-ws');
        });
    });

    describe('resolveWorkspace', () => {
        it('should resolve a workspace that exists', () => {
            const workspace = {
                workspace_reference: 'test-ws',
                organization_reference: 'test-org',
                name: 'Test',
                type: 'development',
                status: 'active',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };

            controller.createWorkspace(workspace);
            const result = controller.resolveWorkspace('test-ws', 'test-org');
            expect(result).not.toBeNull();
            expect(result?.workspace_reference).toBe('test-ws');
        });

        it('should return null for non-existent workspace in resolve', () => {
            const result = controller.resolveWorkspace('non-existent', 'test-org');
            expect(result).toBeNull();
        });
    });

    describe('deleteWorkspace', () => {
        it('should delete a workspace through the chain', () => {
            const workspace = {
                workspace_reference: 'test-ws',
                organization_reference: 'test-org',
                name: 'Test',
                type: 'development',
                status: 'active',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };

            controller.createWorkspace(workspace);
            controller.deleteWorkspace('test-ws', 'test-org');
            expect(repository.existsWorkspace('test-ws', 'test-org')).toBe(false);
        });

        it('should do nothing if workspace does not exist', () => {
            expect(() => {
                controller.deleteWorkspace('non-existent', 'test-org');
            }).not.toThrow();
        });
    });
});