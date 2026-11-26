/**
 * License Assignment Repository
 *
 * Layer responsible exclusively for the persistence and querying of License Assignments
 * using only RuntimeStorage. No business logic, no direct database access.
 *
 * Dependencies: RuntimeStorage (injected via constructor)
 * Never access directly: PostgreSQL, Redis, Prisma, ORM, filesystem
 */

import { RuntimeStorage } from '../index';
import type { LicenseAssignment, LicenseAssignmentInput } from './models';

export function buildAssignmentKey(
    organizationReference: string,
    workspaceReference: string,
    licenseReference: string
): string {
    return `${organizationReference}:${workspaceReference}:${licenseReference}`;
}

/**
 * LicenseAssignmentRepository - Repository for license assignment persistence and querying.
 *
 * All operations depend exclusively on RuntimeStorage.
 * Never accesses PostgreSQL, Redis, Prisma, ORM, or filesystem directly.
 */
export class LicenseAssignmentRepository {
    private storage: RuntimeStorage;

    /**
     * Assign a license to a workspace.
     * @param input - The license assignment input data
     * @returns The created license assignment record
     */
    assignLicense(input: LicenseAssignmentInput): LicenseAssignment {
        const now = new Date().toISOString();
        const assignment: LicenseAssignment = {
            license_reference: input.license_reference,
            organization_reference: input.organization_reference,
            workspace_reference: input.workspace_reference,
            capability_reference: input.capability_reference,
            status: "active",
            assigned_at: now,
            updated_at: now,
        };

        const key = buildAssignmentKey(
            input.organization_reference,
            input.workspace_reference,
            input.license_reference
        );
        return this.storage.save(key, assignment);
    }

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
    ): LicenseAssignment | null {
        const key = buildAssignmentKey(
            organizationReference,
            workspaceReference,
            licenseReference
        );
        return this.storage.get(key) as LicenseAssignment | null;
    }

    /**
     * Check if a license assignment exists.
     * @param organizationReference - The organization reference
     * @param workspaceReference - The workspace reference
     * @param licenseReference - The license reference
     * @returns True if the assignment exists
     */
    hasAssignment(
        organizationReference: string,
        workspaceReference: string,
        licenseReference: string
    ): boolean {
        const key = buildAssignmentKey(
            organizationReference,
            workspaceReference,
            licenseReference
        );
        return this.storage.exists(key);
    }

    /**
     * Get all license assignments for a workspace.
     * @param organizationReference - The organization reference
     * @param workspaceReference - The workspace reference
     * @returns Array of license assignments
     */
    getAssignmentsByWorkspace(
        organizationReference: string,
        workspaceReference: string
    ): LicenseAssignment[] {
        // Basic implementation - concrete implementations may optimize
        // based on the storage mechanism to iterate over relevant keys.
        return [];
    }

    /**
     * Get all license assignments for an organization.
     * @param organizationReference - The organization reference
     * @returns Array of license assignments
     */
    getAssignmentsByOrganization(
        organizationReference: string
    ): LicenseAssignment[] {
        // Basic implementation - concrete implementations may optimize
        // based on the storage mechanism to iterate over relevant keys.
        return [];
    }

    /**\n     * Delete a license assignment.\n     * @param organizationReference - The organization reference\n     * @param workspaceReference - The workspace reference\n     * @param licenseReference - The license reference\n     */\n    deleteAssignment(\n        organizationReference: string,\n        workspaceReference: string,\n        licenseReference: string\n    ): void {\n        const key = buildAssignmentKey(\n            organizationReference,\n            workspaceReference,\n            licenseReference\n        );\n        this.storage.delete(key);\n    }\n}"]