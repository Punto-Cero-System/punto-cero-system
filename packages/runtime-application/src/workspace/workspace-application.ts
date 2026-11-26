/**
 * Workspace Application Use Cases
 *
 * Orquestar operaciones de workspace usando WorkspaceService.
 * No acceder directamente a RuntimeStorage ni WorkspaceRepository.
 *
 * Dependencies: WorkspaceService (injected via constructor)
 * Never access directly: PostgreSQL, Redis, Prisma, ORM, filesystem
 */
import { WorkspaceService } from '../index';
import type { WorkspaceRecord } from '../runtime-infrastructure/src/workspace/models';

/**
 * Interface for Workspace Application operations.
 */
export interface WorkspaceApplication {
    /**
     * Create a new workspace.
     * @param workspace - The workspace record to create
     * @returns The created workspace record
     */
    createWorkspace(workspace: WorkspaceRecord): WorkspaceRecord;

    /**
     * Get a workspace by reference.
     * @param workspaceReference - The workspace reference
     * @returns The workspace record or null if not found
     */
    getWorkspace(workspaceReference: string): WorkspaceRecord | null;

    /**
     * Resolve a workspace by reference and organization.
     * @param workspaceReference - The workspace reference
     * @param organizationReference - The organization reference
     * @returns The workspace record or null if not found
     */
    resolveWorkspace(
        workspaceReference: string,
        organizationReference: string
    ): WorkspaceRecord | null;

    /**
     * Delete a workspace.
     * @param workspaceReference - The workspace reference
     * @param organizationReference - The organization reference
     */
    deleteWorkspace(workspaceReference: string, organizationReference: string): void;
}

/**
 * WorkspaceApplicationImpl - Implementation of Workspace Application Use Cases.
 *
 * Orchestrates WorkspaceService operations without containing business logic.
 * Depends on WorkspaceService via constructor injection.
 */
export class WorkspaceApplicationImpl implements WorkspaceApplication {
    private readonly workspaceService: WorkspaceService;

    /**
     * Creates a new WorkspaceApplicationImpl instance.
     * @param workspaceService - The Workspace Service for orchestration
     */
    constructor(workspaceService: WorkspaceService) {
        this.workspaceService = workspaceService;
    }

    /**
     * Create a new workspace through the service.
     */
    createWorkspace(workspace: WorkspaceRecord): WorkspaceRecord {
        return this.workspaceService.createWorkspace(workspace);
    }

    /**
     * Get a workspace by reference through the service.
     */
    getWorkspace(workspaceReference: string): WorkspaceRecord | null {
        return this.workspaceService.getWorkspace(workspaceReference);
    }

    /**
     * Resolve a workspace by reference and organization through the service.
     */
    resolveWorkspace(
        workspaceReference: string,
        organizationReference: string
    ): WorkspaceRecord | null {
        return this.workspaceService.resolveWorkspace(
            workspaceReference,
            organizationReference
        );
    }

    /**
     * Delete a workspace through the service.
     */
    deleteWorkspace(workspaceReference: string, organizationReference: string): void {
        this.workspaceService.deleteWorkspace(
            workspaceReference,
            organizationReference
        );
    }
}