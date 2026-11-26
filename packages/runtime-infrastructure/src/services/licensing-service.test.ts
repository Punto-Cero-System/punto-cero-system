/**
 * Licensing Service Tests
 *
 * Tests for LicensingService implementation using MemoryRuntimeStorage.
 * Validates service orchestration of LicenseAssignmentRepository.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRuntimeStorage } from '../index';
import { LicenseAssignmentRepository } from '../licensing';
import { LicensingService, createLicensingService } from './';
import type { LicenseAssignment, LicenseAssignmentInput } from '../licensing/models';

const TEST_ORG = 'org-001';
const TEST_WORKSPACE = 'workspace-001';
const TEST_LICENSE = 'lic-001';

const sampleInput: LicenseAssignmentInput = {
    license_reference: TEST_LICENSE,
    organization_reference: TEST_ORG,
    workspace_reference: TEST_WORKSPACE,
};

const sampleAssignment: LicenseAssignment = {
    license_reference: TEST_LICENSE,
    organization_reference: TEST_ORG,
    workspace_reference: TEST_WORKSPACE,
    capability_reference: 'cap-001',
    status: 'active' as const,
    assigned_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
};

describe('LicensingService', () => {
    let storage: MemoryRuntimeStorage;
    let repository: LicenseAssignmentRepository;
    let service: LicensingService;

    beforeEach(() => {
        storage = new MemoryRuntimeStorage();
        repository = new LicenseAssignmentRepository(storage);
        service = createLicensingService(repository);
    });

    describe('assignLicense', () => {
        it('should assign a license through the service', () => {
            const result = service.assignLicense(sampleInput);
            expect(result.license_reference).toBe(TEST_LICENSE);
            expect(result.organization_reference).toBe(TEST_ORG);
            expect(result.workspace_reference).toBe(TEST_WORKSPACE);
            expect(result.status).toBe('active');
        });

        it('should delegate to repository', () => {
            service.assignLicense(sampleInput);
            const key = `${TEST_ORG}:${TEST_WORKSPACE}:${TEST_LICENSE}`;
            expect(storage.exists(key)).toBe(true);
        });
    });

    describe 'getAssignment', () => {
        it('should return null when assignment does not exist', () => {
            const result = service.getAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE);
            expect(result).toBeNull();
        });

        it('should retrieve an assigned license', () => {
            service.assignLicense(sampleInput);
            const result = service.getAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE);
            expect(result).not.toBeNull();
            expect(result?.license_reference).toBe(TEST_LICENSE);
        });
    });

    describe('hasAssignment', () => {
        it('should return false for non-existent assignment', () => {
            expect(service.hasAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE)).toBe(false);
        });

        it('should return true for existing assignment', () => {
            service.assignLicense(sampleInput);
            expect(service.hasAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE)).toBe(true);
        });

        it('should isolate between organizations', () => {
            service.assignLicense({ ...sampleInput, organization_reference: 'org-b' });
            expect(service.hasAssignment('org-b', TEST_WORKSPACE, TEST_LICENSE)).toBe(true);
            expect(service.hasAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE)).toBe(false);
        });
    });

    describe('deleteAssignment', () => {
        it('should delete an assignment and make it non-existent', () => {
            service.assignLicense(sampleInput);
            expect(service.hasAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE)).toBe(true);

            service.deleteAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE);
            expect(service.hasAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE)).toBe(false);
        });

        it('should do nothing if assignment does not exist', () => {
            expect(() => {
                service.deleteAssignment('non-org', 'non-workspace', 'non-license');
            }).not.toThrow();
        });
    });

    describe('getAssignmentsByWorkspace', () => {
        it('should return empty array when no assignments exist', () => {
            const result = service.getAssignmentsByWorkspace(TEST_ORG, TEST_WORKSPACE);
            expect(result).toEqual([]);
        });

        it('should return assignments for a workspace', () => {
            service.assignLicense(sampleInput);
            const result = service.getAssignmentsByWorkspace(TEST_ORG, TEST_WORKSPACE);
            expect(result.length).toBeGreaterThanOrEqual(1);
        });
    });

    describe('getAssignmentsByOrganization', () => {
        it('should return empty array when no assignments exist', () => {
            const result = service.getAssignmentsByOrganization(TEST_ORG);
            expect(result).toEqual([]);
        });

        it('should return assignments for an organization', () => {
            service.assignLicense(sampleInput);
            const result = service.getAssignmentsByOrganization(TEST_ORG);
            expect(result.length).toBeGreaterThanOrEqual(1);
        });
    });
});