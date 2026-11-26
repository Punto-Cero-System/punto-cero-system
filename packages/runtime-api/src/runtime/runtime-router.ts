/**
 * Runtime Router
 *
 * Agrupa todas las rutas del Runtime API Layer.
 * Orquestador interno, sin implementación de servidor HTTP.
 */
export const runtimeRouter = {
    /**
     * Workspace routes
     */
    workspace: {
        create: (workspace: any) => ({ status: 201, body: workspace }),
        getByReference: (workspaceReference: string) => ({ status: 200, body: { reference: workspaceReference } }),
        delete: (workspaceReference: string, organizationReference: string) => ({ status: 204 })
    },

    /**
     * Licensing routes
     */
    licensing: {
        assign: (input: any) => ({ status: 201, body: input }),
        getByWorkspace: (workspaceReference: string) => ({ status: 200, body: [] }),
        remove: (licenseReference: string) => ({ status: 204 })
    }
};