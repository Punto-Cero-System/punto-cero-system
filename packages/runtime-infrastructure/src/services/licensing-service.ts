/**
 * Licensing Service
 *
 * Capa de orquestación que coordina las operaciones del License Assignment Repository.
 * Depend exclusively on LicenseAssignmentRepository and RuntimeStorage indirectly.
 *
 * Rules:
 * - Only orchestrate Repositories. Never use RuntimeStorage directly.
 * - No business logic.
 * - No HTTP APIs.
 * - No consumers.
 * - No PostgreSQL, Redis, ORM, filesystem.
 */
import { LicenseAssignmentRepository } from '../licensing';
import type { LicenseAssignment, LicenseAssignmentInput } from '../licensing/models';

export interface LicensingService {
    assignLicense(input: LicenseAssignmentInput): LicenseAssignment;
    getAssignment(
        organizationReference: string,
        workspaceReference: string,
        licenseReference: string
    ): LicenseAssignment | null;
    hasAssignment(
        organizationReference: string,
        workspaceReference: string,
        licenseReference: string
    ): boolean;
    deleteAssignment(
        organizationReference: string,
        workspaceReference: string,
        licenseReference: string
    ): void;
    getAssignmentsByWorkspace(
        organizationReference: string,
        workspaceReference: string
    ): LicenseAssignment[];
    getAssignmentsByOrganization(
        organizationReference: string
    ): LicenseAssignment[];
}

/**
 * Licensing Service Implementation
 *
 * Orchestrates LicenseAssignmentRepository operations without containing business logic.
 * Depends on LicenseAssignmentRepository via constructor injection.
 */
export class LicensingServiceImpl implements LicensingService {
    private readonly licenseAssignmentRepository: LicenseAssignmentRepository;

    /**
     * Creates a new LicensingServiceImpl instance.
     * @param licenseAssignmentRepository - The License Assignment Repository for data operations
     */
    constructor(licenseAssignmentRepository: LicenseAssignmentRepository) {
        this.licenseAssignmentRepository = licenseAssignmentRepository;
    }

    assignLicense(input: LicenseAssignmentInput): LicenseAssignment {
        return this.licenseAssignmentRepository.assignLicense(input);
    }

    getAssignment(
        organizationReference: string,
        workspaceReference: string,
        licenseReference: string
    ): LicenseAssignment | null {
        return this.licenseAssignmentRepository.getAssignment(
            organizationReference,
            workspaceReference,
            licenseReference
        );
    }

    hasAssignment(
        organizationReference: string,
        workspaceReference: string,
        licenseReference: string
    ): boolean {
        return this.licenseAssignmentRepository.hasAssignment(
            organizationReference,
            workspaceReference,
            licenseReference
        );
    }

    deleteAssignment(
        organizationReference: string,
        workspaceReference: string,
        licenseReference: string
    ): void {
        this.licenseAssignmentRepository.deleteAssignment(
            organizationReference,
            workspaceReference,
            licenseReference
        );
    }

    getAssignmentsByWorkspace(
        organizationReference: string,
        workspaceReference: string
    ): LicenseAssignment[] {
        return this.licenseAssignmentRepository.getAssignmentsByWorkspace(
            organizationReference,
            workspaceReference
        );
    }

    getAssignmentsByOrganization(
        organizationReference: string
    ): LicenseAssignment[] {
        return this.licenseAssignmentRepository.getAssignmentsByOrganization(
            organizationReference
        );
    }
}