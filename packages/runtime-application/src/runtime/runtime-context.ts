/**
 * Runtime Context
 *
 * Contrato inicial para el contexto de runtime.
 * Preparar la futura integración con:
 * - Identity
 * - Authorization
 * - Capability Registry
 * - Consumer Registry
 *
 * No implementar lógica adicional todavía.
 */
export interface RuntimeContext {
    /**
     * Reference de la organización.
     */
    organization_reference: string;

    /**
     * Reference del workspace.
     */
    workspace_reference: string;

    /**
     * Reference del consumidor (opcional).
     */
    consumer_reference?: string;

    /**
     * Capabilites disponibles (opcional).
     */
    capabilities?: string[];

    /**
     * Status de licencias (opcional).
     */
    license_status?: string;
}