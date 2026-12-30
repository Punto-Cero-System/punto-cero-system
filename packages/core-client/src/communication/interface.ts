import type { ExecutionRequestWire, ExecutionResultWire } from '../types/execution'
import type { CoreExecutionSession, CoreConsumerProofTransport, Request, Response } from '../types'

/**
 * Communication Interface - Abstracción interna para comunicación con Core L1.
 * Define la firma para enviar requests y recibir responses.
 * Permite futuro transporte (HTTP, RPC, sin proceso) sin cambiar la lógica del cliente.
 */
export interface CommunicationInterface {
  /** Envía una request a Core L1 y retorna una response.
   *  Sin implementación real en S10.3 - placeholder para futuras fases.
   */
  send<T>(request: Request): Promise<Response<T>>

  /** Ejecuta el contrato oficial de Core cuando el transporte lo soporta. */
  executeCore?(request: ExecutionRequestWire, session?: CoreExecutionSession, proof?: CoreConsumerProofTransport): Promise<ExecutionResultWire>

  /** Inicializa el transporte si requiere una comprobación de disponibilidad. */
  initialize?(): Promise<void>

  /** Cierra la conexión o recurso asociado.
   *  Sin implementación real en S10.3 - placeholder para futuras fases.
   */
  close(): Promise<void>
}

/** Comunicación interna en-proceso (S10.3).
 *  Implementación básica que permite testing y desarrollo sin Core L1 real.
 *  En futuras fases (S11+), esto podría migrar a HTTP/RPC adapter.
 */
export class InternalCommunication implements CommunicationInterface {
  private closed: boolean = false

  async send<T>(request: Request): Promise<Response<T>> {
    // En S10.3, esta es una operación simulada sin conexión real.
    // Retorna una response con estructura básica.
    return {
      id: request.id,
      success: true,
      result: null as T | null,
      error: null
    }
  }

  async executeCore(_request: ExecutionRequestWire): Promise<ExecutionResultWire> {
    const referencia = _request.solicitud?.referencia ?? 'sin-referencia'
    return {
      referencia_ejecucion: referencia,
      admision: {
        outcome: 'rejected',
        solicitud: _request.solicitud ?? { cuerpo: {}, referencia: null },
        causa: 'Internal communication does not support Core execution',
      },
      consumo: null,
      identidad: null,
      contexto: null,
      decision: null,
      capacidad: null,
      detencion: 'gateway',
      constancias: [],
      comunicacion: null,
    }
  }

  async close(): Promise<void> {
    this.closed = true
  }
}