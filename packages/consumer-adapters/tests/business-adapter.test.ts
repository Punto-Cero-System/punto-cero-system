/**
 * Business Adapter Tests
 *
 * Tests for Business Adapter consuming Runtime API Layer.
 * Validates the flow: Adapter → Runtime API → Application → Infrastructure → Core
 */

import { describe, it, expect } from 'vitest';
import { BusinessAdapter } from '../business/business-adapter';
import { BusinessAdapterMetadata } from '../business/business-adapter';
import { MemoryRuntimeStorage } from '../../runtime-infrastructure/src/index';
import { WorkspaceRepository } from '../../runtime-infrastructure/src/workspace';
import { WorkspaceService } from '../../runtime-infrastructure/src/services';
import { WorkspaceApplication } from '../../runtime-application/src/index';
import { LicensingApplication } from '../../runtime-application/src/index';

describe('BusinessAdapter', () => {
    let storage: MemoryRuntimeStorage;
    let repository: WorkspaceRepository;
    let service: WorkspaceService;
    let workspaceApplication: WorkspaceApplication;
    let licensingApplication: LicensingApplication;
    let adapter: BusinessAdapter;

    const TEST_ORG = 'test-org';
    const TEST_WS = 'test-ws';
    const TEST_CONSUMER = 'business-001';

    beforeEach(() => {
        storage = new MemoryRuntimeStorage();
        repository = new WorkspaceRepository(storage);
        service = new WorkspaceService(repository);
        workspaceApplication = new WorkspaceApplicationImpl(service);
        licensingApplication = new LicensingApplicationImpl(
            new (require('../../runtime-infrastructure/src/services').LicensingService)(storage)
        );
        adapter = new BusinessAdapter(workspaceApplication, licensingApplication);
    });

    describe('metadata', () => {
        it('should have correct metadata', () => {
            const metadata = adapter.getMetadata();
            expect(metadata.vertical).toBe('business');
            expect(metadata.certified).toBe(true);
            expect(metadata.contractVersion).toBe('1.0.0');
        });
    });

    describe('registerConsumer', () => {
        it('should register a Business consumer', () => {
            const context = adapter.registerConsumer(TEST_CONSUMER, TEST_ORG);
            expect(context.consumerId).toBe(TEST_CONSUMER);
            expect(context.consumerType).toBe('business');
            expect(context.organizationReference).toBe(TEST_ORG);
        });
    });

    describe('requestWorkspace', () => {
        it('should request a workspace for Business consumer', () => {
            const context: any = { consumerId: TEST_CONSUMER, consumerType: 'business', organizationReference: TEST_ORG, workspaceReference: TEST_WS };
            const workspace = adapter.requestWorkspace(context, 'Test Business WS', 'operations');
            expect(workspace.workspace_reference).toBe(TEST_WS);
            expect(workspace.organization_reference).toBe(TEST_ORG);
        });
    });

    describe('validateLicense', () => {
        it('should validate license for Business consumer', () => {
            const context: any = { consumerId: TEST_CONSUMER, consumerType: 'business', organizationReference: TEST_ORG, workspaceReference: TEST_WS };
            const valid = adapter.validateLicense(context, 'valid-lic');
            expect(typeof valid).toBe('boolean');
        });
    });

    describe('getRuntimeContext', () => {
        it('should get runtime context for Business consumer', () => {
            const context: any = { consumerId: TEST_CONSUMER, consumerType: 'business', organizationReference: TEST_ORG, workspaceReference: TEST_WS };
            const runtimeCtx = adapter.getRuntimeContext(context);
            expect(runtimeCtx.organization_reference).toBe(TEST_ORG);
            expect(runtimeCtx.workspace_reference).toBe(TEST_WS);
            expect(runtimeCtx.consumer_reference).toBe(TEST_CONSUMER);
        });
    });
});