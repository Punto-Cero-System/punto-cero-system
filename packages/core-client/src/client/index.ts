import type { CoreClientConfig, CoreExecutionSession, CoreConsumerProofTransport, ExecutionRequestWire, ExecutionResultWire } from '../types'
import {
  CoreClientConfigurationError,
  CoreClientExecutionError,
} from '../errors'
import { createCoreHttpCommunication } from '../communication/http-communication'
import type { CommunicationInterface } from '../communication/interface'
import { InternalCommunication } from '../communication/interface'

/**
 * Core Client - Cliente de comunicación hacia Core L1.
 * Encapsula la conexión y estado con el Core.
 */
export interface CoreClient {
  /** Identificador único del cliente */
  clientId: string
  /** Estado actual de la conexión */
  status: ClientStatus
  /** Versión del cliente */
  version: string
  /** Configuración del cliente */
  config: CoreClientConfig
  /** Inicializa el cliente con configuración */
  initialize(config: CoreClientConfig): Promise<void>
  /** Ejecuta Core cuando el transporte configurado soporta el contrato oficial. */
  executeCore?(request: ExecutionRequestWire, session?: CoreExecutionSession, proof?: CoreConsumerProofTransport): Promise<ExecutionResultWire>
  /** Cierra el transporte si el cliente lo administra. */
  close?(): Promise<void>
  /** Obtiene el estado actual del cliente */
  getStatus(): ClientStatus
  /** Establece el estado actual del cliente */
  setStatus(status: ClientStatus): void
}

/** Estados del cliente disponibles. */
export const CLIENT_STATUSES = {
  DISCONNECTED: 'disconnected' as const,
  CONNECTING: 'connecting' as const,
  CONNECTED: 'connected' as const,
  DISCONNECTING: 'disconnecting' as const
} as const

export type ClientStatus = typeof CLIENT_STATUSES[keyof typeof CLIENT_STATUSES]

/** Estado inicial del Core Client. */
export const DEFAULT_CORE_CLIENT_STATUS = 'disconnected' as const
export const DEFAULT_CORE_CLIENT_VERSION = '0.2.0-next' as const

/** Implementación concreta del CoreClient */
export class CoreClientImpl implements CoreClient {
  public clientId: string
  public status: ClientStatus
  public version: string
  public config: CoreClientConfig
  private communication: CommunicationInterface

  constructor(clientId: string, config?: CoreClientConfig) {
    this.clientId = clientId
    this.config = config || {
      endpoint: '',
      coreVersion: '',
      timeout: 30000
    }
    this.communication = new InternalCommunication()
    this.status = DEFAULT_CORE_CLIENT_STATUS
    this.version = DEFAULT_CORE_CLIENT_VERSION
  }

  public async initialize(config: CoreClientConfig): Promise<void> {
    this.config = config
    this.status = 'connecting'
    try {
      const nextCommunication = this.createCommunication(config)
      await nextCommunication.initialize?.()
      if (nextCommunication !== this.communication) {
        await this.communication.close()
      }
      this.communication = nextCommunication
      this.status = 'connected'
    } catch (error) {
      this.status = 'disconnected'
      throw error
    }
  }

  public async executeCore(
    request: ExecutionRequestWire,
    session?: CoreExecutionSession,
    proof?: CoreConsumerProofTransport,
  ): Promise<ExecutionResultWire> {
    if (this.status !== 'connected') {
      throw new CoreClientExecutionError(
        'Core Client must be connected before executing Core',
        'NOT_CONNECTED',
      )
    }
    if (this.communication.executeCore === undefined) {
      throw new CoreClientExecutionError(
        'The selected communication does not support ExecutionRequest/ExecutionResult',
        'UNSUPPORTED_TRANSPORT',
      )
    }
    if (proof !== undefined && session === undefined) {
      throw new CoreClientConfigurationError('Consumer proof requires a verified session')
    }
    if (session !== undefined && this.config.transport !== 'http') {
      throw new CoreClientConfigurationError('Session execution requires HTTP transport')
    }
    return this.communication.executeCore(request, session, proof)
  }

  public async close(): Promise<void> {
    this.status = 'disconnecting'
    await this.communication.close()
    this.status = 'disconnected'
  }

  private createCommunication(config: CoreClientConfig): CommunicationInterface {
    if (config.transport === 'http') {
      return createCoreHttpCommunication(config)
    }
    if (config.transport !== undefined && config.transport !== 'internal') {
      throw new CoreClientConfigurationError('Unsupported Core Client transport')
    }
    return new InternalCommunication()
  }

  public getStatus(): ClientStatus {
    return this.status
  }

  public setStatus(status: ClientStatus): void {
    this.status = status
  }
}