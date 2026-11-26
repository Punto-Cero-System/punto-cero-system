/** Legal Core Client
 * Cliente de comunicaciÃ³n hacia Core L1 para el adaptador legal.
 * Reutiliza la infraestructura certificada del Core Client.
 * Encapsula la conexiÃ³n y estado con el Core L1.
 */

import { CoreClient, CoreClientConfig, ClientStatus, CLIENT_STATUSES, DEFAULT_CORE_CLIENT_VERSION } from '../types'

/** ConfiguraciÃ³n del Legal Core Client */
export interface LegalCoreClientConfig extends CoreClientConfig {
  /** Identificador de la causa */
  caseId?: string
  /** Tipo de procedimiento legal */
  procedureType?: string
  /** Tribunal o instancia associated */
  courtId?: string
  /** VersiÃ³ legal del contrato */
  legalVersion?: string
}

/** Estado del Legal Core Client */
export const LEGAL_CLIENT_STATUSES = {
  ...CLIENT_STATUSES,
  CASE_ASSIGNED: 'case_assigned' as const,
  COURT_VALIDATING: 'court_validating' as const
} as const

export type LegalClientStatus = typeof LEGAL_CLIENT_STATUSES[keyof typeof LEGAL_CLIENT_STATUSES]

/** Legal Core Client implementaciÃ³n */
export class LegalCoreClient implements CoreClient {
  public clientId: string
  public status: LegalClientStatus
  public version: string
  public config: LegalCoreClientConfig

  constructor(clientId: string, config?: LegalCoreClientConfig) {
    this.clientId = clientId
    this.config = config || {
      endpoint: '',
      coreVersion: '',
      timeout: 30000
    }
    this.status = 'disconnected' as LegalClientStatus
    this.version = DEFAULT_CORE_CLIENT_VERSION
  }

  public async initialize(config: LegalCoreClientConfig): Promise<void> {
    this.config = config
    this.status = 'connecting' as LegalClientStatus
    // SimulaciÃ³n de inicializaciÃ³n - reutiliza patron Core Client
    await Promise.resolve()
    this.status = 'connected' as LegalClientStatus
  }

  public getStatus(): LegalClientStatus {
    return this.status
  }

  public setStatus(status: LegalClientStatus): void {
    this.status = status
  }
}