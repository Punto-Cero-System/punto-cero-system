/**
 * System AI Core Client
 * Cliente de comunicaciÃ³n hacia Core L1 para el adaptador system AI.
 * Reutiliza la infraestructura certificada del Core Client.
 * Encapsula la conexiÃ³n y estado con el Core L1.
 */
import { CoreClient, CoreClientConfig, ClientStatus, CLIENT_STATUSES, DEFAULT_CORE_CLIENT_VERSION } from '../types'

/** ConfiguraciÃ³n del Core Client system AI */
export interface SystemAIClientConfig extends CoreClientConfig {
  /** Identificador del modelo */
  modelId?: string
  /** Tipo de modelo system AI */
  modelType?: string
  /** VersiÃ³n system AI del contrato */
  aiVersion?: string
}

/** Estado del Core Client system AI */
export const SYSTEMAI_CLIENT_STATUSES = {
  ...CLIENT_STATUSES,
  MODEL_CONNECTED: 'model_connected' as const,
  TRAINING_VALIDATING: 'training_validating' as const
} as const

export type SystemAIClientStatus = typeof SYSTEMAI_CLIENT_STATUSES[keyof typeof SYSTEMAI_CLIENT_STATUSES]

/** Core Client system AI implementaciÃ³n */
export class SystemAIClient implements CoreClient {
  public clientId: string
  public status: SystemAIClientStatus
  public version: string
  public config: SystemAIClientConfig

  constructor(clientId: string, config?: SystemAIClientConfig) {
    this.clientId = clientId
    this.config = config || {
      endpoint: '',
      coreVersion: '',
      timeout: 30000
    }
    this.status = 'disconnected' as SystemAIClientStatus
    this.version = DEFAULT_CORE_CLIENT_VERSION
  }

  public async initialize(config: SystemAIClientConfig): Promise<void> {
    this.config = config
    this.status = 'connecting' as SystemAIClientStatus
    // SimulaciÃ³n de inicializaciÃ³n - reutiliza patron Core Client
    await Promise.resolve()
    this.status = 'connected' as SystemAIClientStatus
  }

  public getStatus(): SystemAIClientStatus {
    return this.status
  }

  public setStatus(status: SystemAIClientStatus): void {
    this.status = status
  }
}