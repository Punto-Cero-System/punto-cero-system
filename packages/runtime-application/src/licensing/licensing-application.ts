/**
 * Licensing Application Use Cases
 *
 * Orquestar operaciones de licencias usando LicensingService.
 * No acceder directamente a LicenseAssignmentRepository.
 *
 * Dependencies: LicensingService (injected via constructor)
 * Never access directly: PostgreSQL, Redis, Prisma, ORM, filesystem
 */
import { LicensingService } from '../index';
import type { LicenseAssignment, LicenseAssignmentInput } from '../runtime-infrastructure/src/licensing/models';

/**
 * Interface for Licensing Application operations.
 */
export interface LicensingApplication {
    /**
     * Assign a license to a workspace.
     * @param input - The license assignment input data
     * @returns The created license assignment record
     */
    assignLicense(input: LicenseAssignmentInput): LicenseAssignment;

    /**
     * Get a license assignment by references.
     * @param organizationReference - The organization reference
     * @param workspaceReference - The workspace reference
     * @param licenseReference - The license reference
     * @returns The license assignment record or null if not found
     */
    getAssignment(
        organizationReference: string,
        workspaceReference: string,
        licenseReference: string
    ): LicenseAssignment | null;

    /**
     * Remove a license assignment.
     * @param organizationReference - The organization reference
     * @param workspaceReference - The workspace reference
     * @param licenseReference - The license reference
     */
    removeAssignment(
        organizationReference: string,
        workspaceReference: string,
        licenseReference: string
    ): void;

    /**
     * Get all license assignments for a workspace.
     * @param organizationReference - The organization reference
     * @param workspaceReference - The workspace reference
     * @returns Array of license assignments
     */
    getWorkspaceLicenses(
        organizationReference: string,
        workspaceReference: string
    ): LicenseAssignment[];

    /**
     * Get all license assignments for an organization.
     * @param organizationReference - The organization reference
     * @returns Array of license assignments
     */
    getOrganizationLicenses(
        organizationReference: string
    ): LicenseAssignment[];
}

/**
 * LicensingApplicationImpl - Implementation of Licensing Application Use Cases.
 *
 * Orchestrates LicensingService operations without containing business logic.
 * Depends on LicensingService via constructor injection.
 */
export class LicensingApplicationImpl implements LicensingApplication {
    private readonly licensingService: LicensingService;

    /**
     * Creates a new LicensingApplicationImpl instance.
     * @param licensingService - The Licensing Service for orchestration
     */
    constructor(licensingService: LicensingService) {
        this.licensingService = licensingService;
    }

    /**
     * Assign a license through the service.
     */
    assignLicense(input: LicenseAssignmentInput): LicenseAssignment {
        return this.licensingService.assignLicense(input);
    }

    /**
     * Get a license assignment through the service.
     */
    getAssignment(
        organizationReference: string,
        workspaceReference: string,
        licenseReference: string
    ): LicenseAssignment | null {
        return this.licensingService.getAssignment(
            organizationReference,
            workspaceReference,
            licenseReference
        );
    }

    /**
     * Remove a license assignment through the service.
     */
    removeAssignment(
        organizationReference: string,
        workspaceReference: string,
        licenseReference: string
    ): void {
        this.licensingService.deleteAssignment(
            organizationReference,
            workspaceReference,
            licenseReference
        );
    }

    /**
     * Get workspace licenses through the service.
     */
    getWorkspaceLicenses(
        organizationReference: string,
        workspaceReference: string
    ): LicenseAssignment[] {
        return this.licensingService.getAssignmentsByWorkspace(
            organizationReference,
            workspaceReference
        );
    }

    /**
     * Get organization licenses through the service.
     */
    getOrganizationLicenses(
        organizationReference: string
    ): LicenseAssignment[] {
        return this.licensingService.getAssignmentsByOrganization(
            organizationReference
        );
    }
}