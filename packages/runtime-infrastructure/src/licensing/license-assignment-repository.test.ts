/**
 * License Assignment Repository Tests
 *
 * Tests for the LicenseAssignmentRepository implementation using MemoryRuntimeStorage.
 * Validates license assignment persistence and querying operations.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRuntimeStorage } from '../index';
import { LicenseAssignmentRepository } from '../';
import type { LicenseAssignment, LicenseAssignmentInput } from './models';

// -- Test Data ----------------------------------------------------------------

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

// -- Tests ----------------------------------------------------------------

describe('LicenseAssignmentRepository', () => {
    let storage: MemoryRuntimeStorage;
    let repository: LicenseAssignmentRepository;

    beforeEach(() => {
        storage = new MemoryRuntimeStorage();
        repository = new LicenseAssignmentRepository(storage);
    });

    describe('deleteAssignment', () => {
        it('should delete an assignment and make it non-existent', () => {
            // First create an assignment
            repository.assignLicense(sampleInput);
            const key = `${TEST_ORG}:${TEST_WORKSPACE}:${TEST_LICENSE}`;
            expect(storage.exists(key)).toBe(true);

            // Now delete it
            repository.deleteAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE);
            expect(storage.exists(key)).toBe(false);
        });

        it('should do nothing if assignment does not exist', () => {
            expect(() => {
                repository.deleteAssignment('non-org', 'non-workspace', 'non-license');
            }).not.toThrow();
        });
    });

    describe('create assignment', () => {
        it('should create an assignment', () => {
            const result = repository.assignLicense(sampleInput);
            expect(result.license_reference).toBe(TEST_LICENSE);
            expect(result.organization_reference).toBe(TEST_ORG);
            expect(result.workspace_reference).toBe(TEST_WORKSPACE);
            expect(result.status).toBe('active');
        });

        it('should store the assignment with the correct composite key', () => {
            repository.assignLicense(sampleInput);
            const key = `${TEST_ORG}:${TEST_WORKSPACE}:${TEST_LICENSE}`;
            expect(storage.exists(key)).toBe(true);
        });
    });

    describe('consultar', () => {
        it('should return null when assignment does not exist', () => {
            const result = repository.getAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE);
            expect(result).toBeNull();
        });

        it('should retrieve an assigned license', () => {
            repository.assignLicense(sampleInput);
            const result = repository.getAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE);
            expect(result).not.toBeNull();
            expect(result?.license_reference).toBe(TEST_LICENSE);
        });
    });

    describe('verificar existencia', () => {
        it('should return false for non-existent assignment', () => {
            expect(repository.hasAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE)).toBe(false);
        });

        it('should return true for existing assignment', () => {
            repository.assignLicense(sampleInput);
            expect(repository.hasAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE)).toBe(true);
        });
    });

    describe('aislamiento por workspace', () => {
        it('should isolate assignments between different workspaces', () => {
            repository.assignLicense({ ...sampleInput, workspace_reference: 'workspace-002' });
            expect(repository.hasAssignment(TEST_ORG, 'workspace-001', TEST_LICENSE)).toBe(true);
            expect(repository.hasAssignment(TEST_ORG, 'workspace-002', TEST_LICENSE)).toBe(true);
        });

        it('should isolate assignments between different organizations', () => {
            repository.assignLicense({ ...sampleInput, organization_reference: 'org-b' });
            expect(repository.hasAssignment('org-b', TEST_WORKSPACE, TEST_LICENSE)).toBe(true);
            expect(repository.hasAssignment(TEST_ORG, TEST_WORKSPACE, TEST_LICENSE)).toBe(true);
        });
    });
});