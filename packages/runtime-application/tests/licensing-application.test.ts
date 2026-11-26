/**
 * Licensing Application Tests
 *
 * Tests for LicensingApplication use cases using MemoryRuntimeStorage.
 * Validates the flow: Application -> Service -> Repository -> Storage
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRuntimeStorage } from '../packages/runtime-infrastructure/src/index';
import { LicenseAssignmentRepository } from '../packages/runtime-infrastructure/src/licensing';
import { LicensingService } from '../packages/runtime-infrastructure/src/services';
import { LicensingApplication, LicensingApplicationImpl } from '../src';
import type { LicenseAssignment, LicenseAssignmentInput } from '../packages/runtime-infrastructure/src/licensing/models';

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

describe('LicensingApplication', () => {
    let storage: MemoryRuntimeStorage;
    let repository: LicenseAssignmentRepository;
    let service: LicensingService;
    let application: LicensingApplication;

    beforeEach(() => {
        storage = new MemoryRuntimeStorage();
        repository = new LicenseAssignmentRepository(storage);
        service = new LicensingService(repository);
        application = new LicensingApplicationImpl(service);
    });

    describe('assignLicense', () => {
        it('should assign a license through the application', () => {
            const result = application.assignLicense(sampleInput);
            expect(result.license_reference).toBe(TEST_LICENSE);
            expect(result.organization_reference).toBe(TEST_ORG);
            expect(result.workspace_reference).toBe(TEST_WORKSPACE);
        });

        it('should delegate to service', () => {
            application.assignLicense(sampleInput);
            const key = `${TEST_ORG}:${TEST_WORKSPACE}:${TEST_LICENSE}`;
            expect(storage.exists(key)).toBe(true);
        });
    });

    describe('getAssignment', () => {
        it('should return null when assignment does not exist', () => {
            const result = application.getAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE);
            expect(result).toBeNull();
        });

        it('should retrieve an assigned license', () => {
            application.assignLicense(sampleInput);
            const result = application.getAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE);
            expect(result).not.toBeNull();
            expect(result?.license_reference).toBe(TEST_LICENSE);
        });
    });

    describe('removeAssignment', () => {
        it('should remove an assignment and make it non-existent', () => {
            application.assignLicense(sampleInput);
            expect(storage.exists(`${TEST_ORG}:${TEST_WORKSPACE}:${TEST_LICENSE}`)).toBe(true);

            application.removeAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE);
            expect(storage.exists(`${TEST_ORG}:${TEST_WORKSPACE}:${TEST_LICENSE}`)).toBe(false);
        });
    });

    describe('getWorkspaceLicenses', () => {
        it('should return empty array when no assignments exist', () => {
            const result = application.getWorkspaceLicenses(TEST_ORG, TEST_WORKSPACE);
            expect(result).toEqual([]);
        });

        it('should return assignments for a workspace', () => {
            application.assignLicense(sampleInput);
            const result = application.getWorkspaceLicenses(TEST_ORG, TEST_WORKSPACE);
            expect(result.length).toBeGreaterThanOrEqual(1);
        });
    });

    describe('getOrganizationLicenses', () => {
        it('should return empty array when no assignments exist', () => {
            const result = application.getOrganizationLicenses(TEST_ORG);
            expect(result).toEqual([]);
        });

        it('should return assignments for an organization', () => {
            application.assignLicense(sampleInput);
            const result = application.getOrganizationLicenses(TEST_ORG);
            expect(result.length).toBeGreaterThanOrEqual(1);
        });
    });
});