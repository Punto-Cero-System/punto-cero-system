/**
 * Licensing Controller Tests
 *
 * Tests for LicensingController using the Application Layer.
 * Validates the flow: Controller -> Application -> Service -> Repository -> Storage
 */

import { describe, it, expect } from 'vitest';
import { LicensingController } from '../packages/runtime-api/src/controllers/licensing-controller';
import { LicensingControllerImpl } from '../packages/runtime-api/src/controllers/licensing-controller';
import { LicensingApplication } from '../packages/runtime-api/src/index';
import { LicensingApplicationImpl } from '../packages/runtime-api/src/index';
import { MemoryRuntimeStorage } from '../packages/runtime-infrastructure/src/index';
import { LicenseAssignmentRepository } from '../packages/runtime-infrastructure/src/licensing';
import { LicensingService } from '../packages/runtime-infrastructure/src/services';

describe('LicensingController', () => {
    let storage: MemoryRuntimeStorage;
    let repository: LicenseAssignmentRepository;
    let service: LicensingService;
    let application: LicensingApplication;
    let controller: LicensingController;

    beforeEach(() => {
        storage = new MemoryRuntimeStorage();
        repository = new LicenseAssignmentRepository(storage);
        service = new LicensingService(repository);
        application = new LicensingApplicationImpl(service);
        controller = new LicensingControllerImpl(application);
    });

    describe('assignLicense', () => {
        it('should assign a license through controller -> application -> service', () => {
            const input = {
                license_reference: 'test-lic',
                organization_reference: 'test-org',
                workspace_reference: 'test-ws',
                capability_reference: 'test-cap'
            };

            const result = controller.assignLicense(input);
            expect(result.license_reference).toBe('test-lic');
            expect(result.organization_reference).toBe('test-org');
        });

        it('should delegate to application layer', () => {
            const input = {
                license_reference: 'test-lic',
                organization_reference: 'test-org',
                workspace_reference: 'test-ws',
                capability_reference: 'test-cap'
            };

            controller.assignLicense(input);
            const key = 'test-org:test-ws:test-lic';
            expect(storage.exists(key)).toBe(true);
        });
    });

    describe('getAssignment', () => {
        it('should return null for non-existent assignment', () => {
            const result = controller.getAssignment('test-org', 'test-ws', 'test-lic');
            expect(result).toBeNull();
        });

        it('should retrieve an assigned license', () => {
            const input = {
                license_reference: 'test-lic',
                organization_reference: 'test-org',
                workspace_reference: 'test-ws',
                capability_reference: 'test-cap'
            };

            controller.assignLicense(input);
            const result = controller.getAssignment('test-org', 'test-ws', 'test-lic');
            expect(result).not.toBeNull();
            expect(result?.license_reference).toBe('test-lic');
        });
    });

    describe('removeAssignment', () => {
        it('should remove an assignment through the chain', () => {
            const input = {
                license_reference: 'test-lic',
                organization_reference: 'test-org',
                workspace_reference: 'test-ws',
                capability_reference: 'test-cap'
            };

            controller.assignLicense(input);
            controller.removeAssignment('test-org', 'test-ws', 'test-lic');
            const key = 'test-org:test-ws:test-lic';
            expect(storage.exists(key)).toBe(false);
        });

        it('should do nothing if assignment does not exist', () => {
            expect(() => {
                controller.removeAssignment('non-org', 'non-ws', 'non-lic');
            }).not.toThrow();
        });
    });

    describe('getWorkspaceLicenses', () => {
        it('should return empty array when no assignments exist', () => {
            const result = controller.getWorkspaceLicenses('test-org', 'test-ws');
            expect(result).toEqual([]);
        });

        it('should return assignments for a workspace', () => {
            const input = {
                license_reference: 'test-lic',
                organization_reference: 'test-org',
                workspace_reference: 'test-ws',
                capability_reference: 'test-cap'
            };

            controller.assignLicense(input);
            const result = controller.getWorkspaceLicenses('test-org', 'test-ws');
            expect(result.length).toBeGreaterThanOrEqual(1);
        });
    });

    describe('getOrganizationLicenses', () => {
        it('should return empty array when no assignments exist', () => {
            const result = controller.getOrganizationLicenses('test-org');
            expect(result).toEqual([]);
        });

        it('should return assignments for an organization', () => {
            const input = {
                license_reference: 'test-lic',
                organization_reference: 'test-org',
                workspace_reference: 'test-ws',
                capability_reference: 'test-cap'
            };

            controller.assignLicense(input);
            const result = controller.getOrganizationLicenses('test-org');
            expect(result.length).toBeGreaterThanOrEqual(1);
        });
    });
});