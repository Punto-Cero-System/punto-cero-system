/**
 * Workspace Routes
 *
 * Definición de contratos de rutas para workspaces.
 * Por ahora solo definiciones, sin servidor HTTP real.
 */
export const workspaceRoutes = {
    /**
     * POST /runtime/workspaces
     * Crea un nuevo workspace.
     * @param workspace - El workspace record to create
     * @returns The created workspace record
     */
    create: (workspace: any) => ({ status: 201, body: workspace }),

    /**
     * GET /runtime/workspaces/:reference
     * Obtiene un workspace por reference.
     * @param workspaceReference - El workspace reference
     * @returns The workspace record or null
     */
    getByReference: (workspaceReference: string) => ({ status: 200, body: { reference: workspaceReference } }),

    /**
     * DELETE /runtime/workspaces/:reference
     * Elimina un workspace.
     * @param workspaceReference - El workspace reference
     * @param organizationReference - La organización reference
     * @returns Status OK
     */
    delete: (workspaceReference: string, organizationReference: string) => ({ status: 204 })
};