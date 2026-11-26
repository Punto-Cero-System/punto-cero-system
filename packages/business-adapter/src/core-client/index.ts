/**
 * Business Core Client
 * Cliente de comunicaciÃ³n hacia Core L1 para el adaptador business.
 * Reutiliza la infraestructura certificada del Core Client.
 * Encapsula la conexiÃ³n y estado con el Core L1.
 */
import { CoreClient, CoreClientConfig, ClientStatus, CLIENT_STATUSES, DEFAULT_CORE_CLIENT_VERSION } from '../types'

/** ConfiguraciÃ³n del Core Client business */
export interface BusinessCoreClientConfig extends CoreClientConfig {
  /** Identificador de la organizaciÃ³n */
  organizationId?: string
  /** Centro de negocio asociado */
  businessUnit?: string
  /** VersiÃ³n business del contrato */
  businessVersion?: string
}

/** Estado del Core Client business */
export const BUSINESS_CLIENT_STATUSES = {
  ...CLIENT_STATUSES,
  ORGANIZATION_CONNECTED: 'organization_connected' as const,
  OPERATION_VALIDATING: 'operation_validating' as const
} as const

export type BusinessClientStatus = typeof BUSINESS_CLIENT_STATUSES[keyof typeof BUSINESS_CLIENT_STATUSES]

/** Core Client business implementaciÃ³n */
export class BusinessCoreClient implements CoreClient {
  public clientId: string
  public status: BusinessClientStatus
  public version: string
  public config: BusinessCoreClientConfig

  constructor(clientId: string, config?: BusinessCoreClientConfig) {
    this.clientId = clientId
    this.config = config || {
      endpoint: '',
      coreVersion: '',
      timeout: 30000
    }
    this.status = 'disconnected' as BusinessClientStatus
    this.version = DEFAULT_CORE_CLIENT_VERSION
  }

  public async initialize(config: BusinessCoreClientConfig): Promise<void> {
    this.config = config
    this.status = 'connecting' as BusinessClientStatus
    // SimulaciÃ³n de inicializaciÃ³n - reutiliza patron Core Client
    await Promise.resolve()
    this.status = 'connected' as BusinessClientStatus
  }

  public getStatus(): BusinessClientStatus {
    return this.status
  }

  public setStatus(status: BusinessClientStatus): void {
    this.status = status
  }
}