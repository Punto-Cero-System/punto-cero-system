/**
 * Consumer Adapter Contract
 *
 * Define la interfaz mínima que deben implementar los adapters de consumidores L2
 * para integrarse con el Runtime API Layer.
 *
 * Este contrato es vertical-agnóstico: no contiene reglas de negocio de
 * ninguna vertical (legal, medical, business, one). Solo define el contrato
 * de integración técnico.
 */
export interface ConsumerAdapterContract {
    /**
     * Registra un nuevo consumidor en el Runtime.
     * @param consumerId - Identificador único del consumidor
     * @param consumerType - Tipo del consumidor (one, legal, medical, business)
     * @param organizationReference - Referencia de la organización
     * @returns ConsumerContext con la información de registro
     */
    registerConsumer(
        consumerId: string,
        consumerType: 'one' | 'legal' | 'medical' | 'business',
        organizationReference: string
    ): Promise<ConsumerContext>;

    /**
     * Solicita la creación de un workspace para el consumidor.
     * @param consumerContext - Contexto del consumidor already registrado
     * @param workspaceName - Nombre del workspace a crear
     * @param workspaceType - Tipo del workspace
     * @returns WorkspaceRecord creado
     */
    requestWorkspace(
        consumerContext: ConsumerContext,
        workspaceName: string,
        workspaceType: string
    ): Promise<WorkspaceRecord>;

    /**
     * Valida una asignación de licencia para el consumidor.
     * @param consumerContext - Contexto del consumidor
     * @param licenseReference - Referencia de la licencia a validar
     * @returns Boolean indicando si la licencia es válida
     */
    validateLicense(
        consumerContext: ConsumerContext,
        licenseReference: string
    ): Promise<boolean>;

    /**
     * Obtiene el contexto runtime actual para el consumidor.
     * @param consumerContext - Contexto del consumidor
     * @returns RuntimeContext actualizado
     */
    getRuntimeContext(
        consumerContext: ConsumerContext
    ): Promise<RuntimeContext>;
}

/**
 * ConsumerContext - Contexto mínimo de un consumidor L2.
 *
 * Este objeto es transmitido entre el consumidor, el adapter y el Runtime API.
 * No contiene lógica de negocio vertical, solo datos de integración.
 */
export interface ConsumerContext {
    /**
     * Identificador único del consumidor dentro de su vertical.
     */
    consumerId: string;

    /**
     * Tipo del consumidor: one, legal, medical, business */
    consumerType: 'one' | 'legal' | 'medical' | 'business';

    /**
     * Referencia de la organización a la que pertenece el consumidor. */
    organizationReference: string;

    /**
     * Reference del workspace asociado (si existe). */
    workspaceReference?: string;

    /**
     * Estado de licencias activas asociadas. */
    activeLicenses?: string[];
}

/**
 * RuntimeContext - Contexto de runtime que el adapter puede recibir y modificar.
 *
 * Este es un superconjunto de ConsumerContext que incluye información
 * del runtime actual que el consumidor necesita para operar.
 */
export interface RuntimeContext {
    /**
     * Reference de la organización.
     */
    organization_reference: string;

    /**
     * Reference del workspace. */
    workspace_reference: string;

    /**
     * Reference del consumidor. */
    consumer_reference?: string;

    /**
     * Capabilities disponibles para el consumidor. */
    capabilities?: string[];

    /**
     * Status de licencias. */
    license_status?: string;
}