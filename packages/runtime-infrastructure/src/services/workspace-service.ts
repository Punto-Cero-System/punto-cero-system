/**
 * Workspace Service
 *
 * Capa de orquestación que coordina las operaciones del Workspace Repository.
 * Depend exclusively on WorkspaceRepository and RuntimeStorage indirectly.
 *
 * Rules:
 * - Only orchestrate Repositories. Never use RuntimeStorage directly.
 * - No business logic.
 * - No HTTP APIs.
 * - No consumers.
 * - No PostgreSQL, Redis, ORM, filesystem.
 */
import { WorkspaceRepository } from '../workspace';
import type { WorkspaceRecord } from '../workspace/models';

/**
 * Interface for Workspace Service operations.
 */
export interface WorkspaceService {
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
     * Check if a workspace exists.
     * @param workspaceReference - The workspace reference
     * @param organizationReference - The organization reference
     * @returns True if the workspace exists
     */
    existsWorkspace(
        workspaceReference: string,
        organizationReference: string
    ): boolean;

    /**
     * Delete a workspace.
     * @param workspaceReference - The workspace reference
     * @param organizationReference - The organization reference
     */
    deleteWorkspace(workspaceReference: string, organizationReference: string): void;
}

/**
 * WorkspaceServiceImpl - Implementation of Workspace Service.
 *
 * Orchestrates WorkspaceRepository operations without containing business logic.
 * Depends on WorkspaceRepository via constructor injection.
 */
export class WorkspaceServiceImpl implements WorkspaceService {
    private readonly workspaceRepository: WorkspaceRepository;

    /**
     * Creates a new WorkspaceServiceImpl instance.
     * @param workspaceRepository - The Workspace Repository for data operations
     */
    constructor(workspaceRepository: WorkspaceRepository) {
        this.workspaceRepository = workspaceRepository;
    }

    /**
     * Create a new workspace through the repository.
     */
    createWorkspace(workspace: WorkspaceRecord): WorkspaceRecord {
        return this.workspaceRepository.createWorkspace(workspace);
    }

    /**
     * Get a workspace by reference through the repository.
     */
    getWorkspace(workspaceReference: string): WorkspaceRecord | null {
        // Note: getWorkspace without organization context returns null
        // since workspaces belong to organizations and require org context
        // The full lookup requires resolveWorkspace with organization context
        return this.workspaceRepository.getWorkspace(workspaceReference);
    }

    /**
     * Resolve a workspace by reference and organization through the repository.
     */
    resolveWorkspace(
        workspaceReference: string,
        organizationReference: string
    ): WorkspaceRecord | null {
        return this.workspaceRepository.resolveWorkspace(
            workspaceReference,
            organizationReference
        );
    }

    /**
     * Check if a workspace exists through the repository.
     */
    existsWorkspace(
        workspaceReference: string,
        organizationReference: string
    ): boolean {
        return this.workspaceRepository.existsWorkspace(
            workspaceReference,
            organizationReference
        );
    }

    /**
     * Delete a workspace through the repository.
     */
    deleteWorkspace(workspaceReference: string, organizationReference: string): void {
        this.workspaceRepository.deleteWorkspace(
            workspaceReference,
            organizationReference
        );
    }
}

/**
 * Factory function to create a WorkspaceServiceImpl instance.
 * @param workspaceRepository - The Workspace Repository instance
 * @returns A new WorkspaceServiceImpl instance
 */
export function createWorkspaceService(
    workspaceRepository: WorkspaceRepository
): WorkspaceService {
    return new WorkspaceServiceImpl(workspaceRepository);
}