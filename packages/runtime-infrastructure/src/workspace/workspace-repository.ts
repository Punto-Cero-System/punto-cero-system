/**
 * Workspace Repository
 *
 * Layer responsible exclusively for the persistence and querying of Workspaces
 * using only RuntimeStorage. No business logic, no direct database access.
 *
 * Dependencies: RuntimeStorage (injected via constructor)
 * Never access directly: PostgreSQL, Redis, Prisma, ORM, filesystem
 */

import { RuntimeStorage } from '../index';
import type { WorkspaceRecord } from './models';

/**
 * Builds a composite key from organization and workspace references.
 * Format: organization_reference:workspace_reference
 *
 * @param organizationReference - The organization reference
 * @param workspaceReference - The workspace reference
 * @returns The composite key string
 */
function buildWorkspaceKey(
    organizationReference: string,
    workspaceReference: string
): string {
    return `${organizationReference}:${workspaceReference}`;
}

/**
 * WorkspaceRepository - Repository for workspace persistence and querying.
 *
 * All operations depend exclusively on RuntimeStorage.
 * Never accesses PostgreSQL, Redis, Prisma, ORM, or filesystem directly.
 */
export class WorkspaceRepository {
    private storage: RuntimeStorage;

    /**
     * Creates the WorkspaceRepository with a RuntimeStorage instance.
     * @param storage - The RuntimeStorage instance for data persistence
     */
    constructor(storage: RuntimeStorage) {
        this.storage = storage;
    }

    /**
     * Create a new workspace.
     * @param workspace - The workspace record to create
     * @returns The created workspace record
     */
    createWorkspace(workspace: WorkspaceRecord): WorkspaceRecord {
        const key = buildWorkspaceKey(
            workspace.organization_reference,
            workspace.workspace_reference
        );
        return this.storage.save(key, workspace);
    }

    /**
     * Get a workspace by its reference.
     * @param workspaceReference - The workspace reference
     * @returns The workspace record or null if not found
     */
    getWorkspace(workspaceReference: string): WorkspaceRecord | null {
        // getWorkspace without organization context returns null
        // since workspaces belong to organizations and require org context
        return null;
    }

    /**
     * Resolve a workspace by reference and organization.
     * @param workspaceReference - The workspace reference
     * @param organizationReference - The organization reference
     * @returns The workspace record or null if not found
     */
    resolveWorkspace(
        workspaceReference: string,
        organizationReference: string
    ): WorkspaceRecord | null {
        const key = buildWorkspaceKey(
            organizationReference,
            workspaceReference
        );
        return this.storage.get(key) as WorkspaceRecord | null;
    }

    /**
     * Check if a workspace exists.
     * @param workspaceReference - The workspace reference
     * @param organizationReference - The organization reference
     * @returns True if the workspace exists
     */
    existsWorkspace(
        workspaceReference: string,
        organizationReference: string
    ): boolean {
        const key = buildWorkspaceKey(
            organizationReference,
            workspaceReference
        );
        return this.storage.exists(key);
    }

    /**
     * Delete a workspace.
     * @param workspaceReference - The workspace reference
     * @param organizationReference - The organization reference
     */
    deleteWorkspace(
        workspaceReference: string,
        organizationReference: string
    ): void {
        const key = buildWorkspaceKey(
            organizationReference,
            workspaceReference
        );
        this.storage.delete(key);
    }
}