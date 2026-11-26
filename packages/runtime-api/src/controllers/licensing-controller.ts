/**
 * Licensing Controller
 *
 * Adaptor que convierte llamadas HTTP externas en llamadas al Application Layer.
 * Recibe LicensingApplication por inyección de dependencias.
 * Nunca accede directamente a Storage ni Repositories.
 */
import { LicensingApplication } from '../index';
import type { LicenseAssignment, LicenseAssignmentInput } from '../runtime-infrastructure/src/licensing/models';

export interface LicensingController {
    /**
     * Assign a license via HTTP.
     * @param input - The license assignment input data
     * @returns The created license assignment record
     */
    assignLicense(input: LicenseAssignmentInput): LicenseAssignment;

    /**
     * Get a license assignment via HTTP.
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
     * Remove a license assignment via HTTP.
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
     * Get workspace licenses via HTTP.
     * @param organizationReference - The organization reference
     * @param workspaceReference - The workspace reference
     * @returns Array of license assignments
     */
    getWorkspaceLicenses(
        organizationReference: string,
        workspaceReference: string
    ): LicenseAssignment[];

    /**
     * Get organization licenses via HTTP.
     * @param organizationReference - The organization reference
     * @returns Array of license assignments
     */
    getOrganizationLicenses(
        organizationReference: string
    ): LicenseAssignment[];
}

export class LicensingControllerImpl implements LicensingController {
    private readonly licensingApplication: LicensingApplication;

    /**
     * Creates a new LicensingControllerImpl instance.
     * @param licensingApplication - The Licensing Application use case
     */
    constructor(licensingApplication: LicensingApplication) {
        this.licensingApplication = licensingApplication;
    }

    assignLicense(input: LicenseAssignmentInput): LicenseAssignment {
        return this.licensingApplication.assignLicense(input);
    }

    getAssignment(
        organizationReference: string,
        workspaceReference: string,
        licenseReference: string
    ): LicenseAssignment | null {
        return this.licensingApplication.getAssignment(
            organizationReference,
            workspaceReference,
            licenseReference
        );
    }

    removeAssignment(
        organizationReference: string,
        workspaceReference: string,
        licenseReference: string
    ): void {
        this.licensingApplication.removeAssignment(
            organizationReference,
            workspaceReference,
            licenseReference
        );
    }

    getWorkspaceLicenses(
        organizationReference: string,
        workspaceReference: string
    ): LicenseAssignment[] {
        return this.licensingApplication.getWorkspaceLicenses(
            organizationReference,
            workspaceReference
        );
    }

    getOrganizationLicenses(
        organizationReference: string
    ): LicenseAssignment[] {
        return this.licensingApplication.getOrganizationLicenses(
            organizationReference
        );
    }
}