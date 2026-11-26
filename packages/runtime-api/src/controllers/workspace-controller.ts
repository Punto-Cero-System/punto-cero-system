/**
 * Workspace Controller
 *
 * Adaptor que convierte llamadas HTTP externas en llamadas al Application Layer.
 * Recibe WorkspaceApplication por inyección de dependencias.
 * Nunca accede directamente a Storage ni Repositories.
 */
import { WorkspaceApplication } from '../index';
import type { WorkspaceRecord } from '../runtime-infrastructure/src/workspace/models';

export interface WorkspaceController {
    /**
     * Create a new workspace via HTTP.
     * @param workspace - The workspace record to create
     * @returns The created workspace record
     */
    createWorkspace(workspace: WorkspaceRecord): WorkspaceRecord;

    /**
     * Get a workspace by reference via HTTP.
     * @param workspaceReference - The workspace reference
     * @returns The workspace record or null if not found
     */
    getWorkspace(workspaceReference: string): WorkspaceRecord | null;

    /**
     * Resolve a workspace by reference and organization via HTTP.
     * @param workspaceReference - The workspace reference
     * @param organizationReference - The organization reference
     * @returns The workspace record or null if not found
     */
    resolveWorkspace(
        workspaceReference: string,
        organizationReference: string
    ): WorkspaceRecord | null;

    /**
     * Delete a workspace via HTTP.
     * @param workspaceReference - The workspace reference
     * @param organizationReference - The organization reference
     */
    deleteWorkspace(workspaceReference: string, organizationReference: string): void;
}

export class WorkspaceControllerImpl implements WorkspaceController {
    private readonly workspaceApplication: WorkspaceApplication;

    /**
     * Creates a new WorkspaceControllerImpl instance.
     * @param workspaceApplication - The Workspace Application use case
     */
    constructor(workspaceApplication: WorkspaceApplication) {
        this.workspaceApplication = workspaceApplication;
    }

    createWorkspace(workspace: WorkspaceRecord): WorkspaceRecord {
        return this.workspaceApplication.createWorkspace(workspace);
    }

    getWorkspace(workspaceReference: string): WorkspaceRecord | null {
        return this.workspaceApplication.getWorkspace(workspaceReference);
    }

    resolveWorkspace(
        workspaceReference: string,
        organizationReference: string
    ): WorkspaceRecord | null {
        return this.workspaceApplication.resolveWorkspace(
            workspaceReference,
            organizationReference
        );
    }

    deleteWorkspace(workspaceReference: string, organizationReference: string): void {
        this.workspaceApplication.deleteWorkspace(
            workspaceReference,
            organizationReference
        );
    }
}