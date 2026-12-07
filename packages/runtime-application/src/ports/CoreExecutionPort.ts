export type CoreExecutionJsonValue =
  | string
  | number
  | boolean
  | null
  | { readonly [key: string]: CoreExecutionJsonValue }
  | readonly CoreExecutionJsonValue[]

export interface CoreExecutionSolicitud {
  readonly cuerpo: { readonly [key: string]: CoreExecutionJsonValue }
  readonly referencia: string | null
  readonly [extension: string]: unknown
}

export interface ExecutionRequestWire {
  readonly solicitud: CoreExecutionSolicitud | null
  readonly referencia_consumidor: string | null
  readonly referencia_identidad: string | null
  readonly accion: string | null
  readonly capacidad: string | null
  readonly destinatario: string | null
}

export interface CoreExecutionWireRecord {
  readonly [field: string]: unknown
}

export interface ExecutionResultWire extends CoreExecutionWireRecord {
  readonly referencia_ejecucion: string
  readonly admision: CoreExecutionWireRecord
  readonly consumo: CoreExecutionWireRecord | null
  readonly identidad: CoreExecutionWireRecord | null
  readonly contexto: CoreExecutionWireRecord | null
  readonly decision: CoreExecutionWireRecord | null
  readonly capacidad: CoreExecutionWireRecord | null
  readonly detencion: string | null
  readonly constancias: readonly CoreExecutionWireRecord[]
  readonly comunicacion: CoreExecutionWireRecord | null
}

export interface CoreExecutionPort {
  execute(request: ExecutionRequestWire): Promise<ExecutionResultWire>
}

export class CoreExecutionInfrastructureError extends Error {
  readonly code = 'CORE_EXECUTION_UNAVAILABLE' as const

  constructor() {
    super('Core Client does not support official Core execution')
    this.name = 'CoreExecutionInfrastructureError'
  }
}
