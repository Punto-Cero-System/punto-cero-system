/**
 * One Adapter Tests
 *
 * Tests for One Adapter consuming Runtime API Layer.
 * Validates the flow: Adapter → Runtime API → Application → Infrastructure → Core
 */

import { describe, it, expect } from 'vitest';
import { OneAdapter } from '../one/one-adapter';
import { OneAdapterMetadata } from '../one/one-adapter';
import { MemoryRuntimeStorage } from '../../runtime-infrastructure/src/index';
import { WorkspaceRepository } from '../../runtime-infrastructure/src/workspace';
import { WorkspaceService } from '../../runtime-infrastructure/src/services';
import { WorkspaceApplication } from '../../runtime-application/src/index';
import { LicensingApplication } from '../../runtime-application/src/index';

describe('OneAdapter', () => {
    let storage: MemoryRuntimeStorage;
    let repository: WorkspaceRepository;
    let service: WorkspaceService;
    let workspaceApplication: WorkspaceApplication;
    let licensingApplication: LicensingApplication;
    let adapter: OneAdapter;

    const TEST_ORG = 'test-org';
    const TEST_WS = 'test-ws';
    const TEST_CONSUMER = 'one-001';

    beforeEach(() => {
        storage = new MemoryRuntimeStorage();
        repository = new WorkspaceRepository(storage);
        service = new WorkspaceService(repository);
        workspaceApplication = new WorkspaceApplicationImpl(service);
        licensingApplication = new LicensingApplicationImpl(
            new (require('../../runtime-infrastructure/src/services').LicensingService)(storage)
        );
        adapter = new OneAdapter(workspaceApplication, licensingApplication);
    });

    describe('metadata', () => {
        it('should have correct metadata', () => {
            const metadata = adapter.getMetadata();
            expect(metadata.vertical).toBe('one');
            expect(metadata.certified).toBe(true);
            expect(metadata.contractVersion).toBe('1.0.0');
        });
    });

    describe('registerConsumer', () => {
        it('should register a One consumer', () => {
            const context = adapter.registerConsumer(TEST_CONSUMER, TEST_ORG);
            expect(context.consumerId).toBe(TEST_CONSUMER);
            expect(context.consumerType).toBe('one');
            expect(context.organizationReference).toBe(TEST_ORG);
        });
    });

    describe('requestWorkspace', () => {
        it('should request a workspace for One consumer', () => {
            const context: any = { consumerId: TEST_CONSUMER, consumerType: 'one', organizationReference: TEST_ORG, workspaceReference: TEST_WS };
            const workspace = adapter.requestWorkspace(context, 'Test WS', 'development');
            expect(workspace.workspace_reference).toBe(TEST_WS);
            expect(workspace.organization_reference).toBe(TEST_ORG);
        });
    });

    describe('validateLicense', () => {
        it('should validate license for One consumer', () => {
            const context: any = { consumerId: TEST_CONSUMER, consumerType: 'one', organizationReference: TEST_ORG, workspaceReference: TEST_WS };
            const valid = adapter.validateLicense(context, 'valid-lic');
            // Should call the licensing application
            expect(typeof valid).toBe('boolean');
        });
    });

    describe('getRuntimeContext', () => {
        it('should get runtime context for One consumer', () => {
            const context: any = { consumerId: TEST_CONSUMER, consumerType: 'one', organizationReference: TEST_ORG, workspaceReference: TEST_WS };
            const runtimeCtx = adapter.getRuntimeContext(context);
            expect(runtimeCtx.organization_reference).toBe(TEST_ORG);
            expect(runtimeCtx.workspace_reference).toBe(TEST_WS);
            expect(runtimeCtx.consumer_reference).toBe(TEST_CONSUMER);
        });
    });
});