/**
 * Medical Adapter - L2 Consumer Adapter
 *
 * Adapter para el consumidor Medical que consume el Runtime API Layer.
 * No accede directamente a Storage, Repository ni Core.
 *
 * Arquitectura:
 *   Medical Adapter → Runtime API → Runtime Application → Runtime Infrastructure → Core L1
 *
 * Implementa el ConsumerAdapterContract para asegurar la compatibilidad.
 */
import { ConsumerAdapterContract, ConsumerContext, RuntimeContext } from '../runtime-contracts/consumers/consumer-adapter-contract';
import { WorkspaceApplication } from '../runtime-application/src/index';
import { LicensingApplication } from '../runtime-application/src/index';

export interface MedicalAdapterMetadata {
    name: 'medical-adapter';
    version: '1.0.0';
    vertical: 'medical';
    contractVersion: '1.0.0';
    description: 'Punto Cero System - Medical L2 Adapter';
    certified: true;
}

/**
 * MedicalAdapter - Adapter implementation for Medical consumer.
 *
 * Wraps the Runtime Application use cases for the Medical consumer vertical.
 * Received WorkspaceApplication and LicensingApplication via constructor injection.
 */
export class MedicalAdapter implements ConsumerAdapterContract {
    private readonly workspaceApplication: WorkspaceApplication;
    private readonly licensingApplication: LicensingApplication;
    private readonly metadata: MedicalAdapterMetadata;

    /**
     * Creates a new MedicalAdapter instance.
     * @param workspaceApplication - Workspace use case for workspace operations
     * @param licensingApplication - Licensing use case for license operations
     */
    constructor(
        workspaceApplication: WorkspaceApplication,
        licensingApplication: LicensingApplication
    ) {
        this.workspaceApplication = workspaceApplication;
        this.licensingApplication = licensingApplication;
        this.metadata = MedicalAdapterMetadata;
    }

    /**
     * Get adapter metadata.
     */
    getMetadata(): MedicalAdapterMetadata {
        return this.metadata;
    }

    /**
     * Register a new Medical consumer in the Runtime.
     */
    async registerConsumer(
        consumerId: string,
        organizationReference: string
    ): Promise<ConsumerContext> {
        const context: ConsumerContext = {
            consumerId,
            consumerType: 'medical' as const,
            organizationReference,
        };
        return context;
    }

    /**
     * Request a workspace for the Medical consumer.
     */
    async requestWorkspace(
        consumerContext: ConsumerContext,
        workspaceName: string,
        workspaceType: string
    ): Promise<WorkspaceRecord> {
        // Create workspace through the Application Layer
        const workspace: WorkspaceRecord = {
            workspace_reference: consumerContext.workspaceReference || 'default-ws',
            organization_reference: consumerContext.organizationReference,
            name: workspaceName,
            type: workspaceType,
            status: 'active',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        };
        return this.workspaceApplication.createWorkspace(workspace);
    }

    /**
     * Validate a license for the Medical consumer.
     */
    async validateLicense(
        consumerContext: ConsumerContext,
        licenseReference: string
    ): Promise<boolean> {
        // Validate license through the Application Layer
        return this.licensingApplication.getAssignment(
            consumerContext.organizationReference,
            consumerContext.workspaceReference || '',
            licenseReference
        ) !== null;
    }

    /**
     * Get runtime context for the Medical consumer.
     */
    async getRuntimeContext(
        consumerContext: ConsumerContext
    ): Promise<RuntimeContext> {
        return {
            organization_reference: consumerContext.organizationReference,
            workspace_reference: consumerContext.workspaceReference,
            consumer_reference: consumerContext.consumerId,
            license_status: 'active',
        };
    }
}