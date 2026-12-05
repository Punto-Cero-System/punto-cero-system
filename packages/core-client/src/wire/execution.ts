/**
 * Lossless JSON projection of Core's integration execution dataclasses.
 * Field names and enum values intentionally match the Python wire spelling.
 */

export type JsonPrimitive = string | number | boolean | null
export type JsonValue = JsonPrimitive | JsonObject | readonly JsonValue[]
export interface JsonObject {
  readonly [key: string]: JsonValue
}

export type OpenEnum<Known extends string> = Known | (string & {})

export const CORE_ENUM_VALUES = {
  admissionOutcome: ['admitted', 'rejected'],
  consumerState: ['habilitado', 'no_habilitado'],
  consumerResolutionOutcome: ['resolved', 'unknown', 'unavailable', 'invalid'],
  identityState: ['IDENTIFIED', 'UNKNOWN', 'INVALID', 'UNAVAILABLE'],
  contextOutcome: ['READY', 'INVALID', 'INCOMPLETE', 'INCONSISTENT'],
  authorizationOutcome: ['authorized', 'denied', 'invalid', 'indeterminate'],
  capabilityState: ['declarada', 'vigente', 'en_transicion', 'retirada'],
  capabilityOutcome: ['resolved', 'unknown', 'unavailable', 'indeterminate', 'invalid'],
  auditOutcome: ['registered', 'invalid'],
  auditEvidenceState: ['conformada', 'validada', 'disponible'],
  notificationCategory: ['informativa', 'operacional', 'de_estado', 'de_aviso'],
  notificationState: ['conformada', 'emitida', 'en_distribucion', 'cerrada', 'expirada'],
  notificationOutcome: ['emitted', 'not_emitted', 'duplicate', 'invalid'],
  executionStage: [
    'gateway',
    'consumer_registry',
    'identity',
    'context',
    'authorization',
    'capability',
  ],
} as const

export type AdmissionOutcome = OpenEnum<(typeof CORE_ENUM_VALUES.admissionOutcome)[number]>
export type ConsumerState = OpenEnum<(typeof CORE_ENUM_VALUES.consumerState)[number]>
export type ConsumerResolutionOutcome = OpenEnum<
  (typeof CORE_ENUM_VALUES.consumerResolutionOutcome)[number]
>
export type IdentityState = OpenEnum<(typeof CORE_ENUM_VALUES.identityState)[number]>
export type ContextOutcome = OpenEnum<(typeof CORE_ENUM_VALUES.contextOutcome)[number]>
export type AuthorizationOutcome = OpenEnum<
  (typeof CORE_ENUM_VALUES.authorizationOutcome)[number]
>
export type CapabilityState = OpenEnum<(typeof CORE_ENUM_VALUES.capabilityState)[number]>
export type CapabilityOutcome = OpenEnum<
  (typeof CORE_ENUM_VALUES.capabilityOutcome)[number]
>
export type AuditOutcome = OpenEnum<(typeof CORE_ENUM_VALUES.auditOutcome)[number]>
export type AuditEvidenceState = OpenEnum<
  (typeof CORE_ENUM_VALUES.auditEvidenceState)[number]
>
export type NotificationCategory = OpenEnum<
  (typeof CORE_ENUM_VALUES.notificationCategory)[number]
>
export type NotificationState = OpenEnum<
  (typeof CORE_ENUM_VALUES.notificationState)[number]
>
export type NotificationOutcome = OpenEnum<
  (typeof CORE_ENUM_VALUES.notificationOutcome)[number]
>
export type ExecutionStage = OpenEnum<(typeof CORE_ENUM_VALUES.executionStage)[number]>

export interface SolicitudWire {
  readonly cuerpo: JsonObject
  readonly referencia: string | null
  readonly [extension: string]: unknown
}

export interface ExecutionRequestWire {
  readonly solicitud: SolicitudWire | null
  readonly referencia_consumidor: string | null
  readonly referencia_identidad: string | null
  readonly accion: string | null
  readonly capacidad: string | null
  readonly destinatario: string | null
}

export interface AdmissionResultWire {
  readonly outcome: AdmissionOutcome
  readonly solicitud: SolicitudWire
  readonly causa: string | null
  readonly [extension: string]: unknown
}

export interface ResolvedConsumerWire {
  readonly identificador: string
  readonly estado: ConsumerState
  readonly [extension: string]: unknown
}

export interface ConsumerResolutionWire {
  readonly outcome: ConsumerResolutionOutcome
  readonly causa: string | null
  readonly consumidor: ResolvedConsumerWire | null
  readonly [extension: string]: unknown
}

export interface IdentityAffirmationWire {
  readonly estado: IdentityState
  readonly referencia: string | null
  readonly causa: string | null
  readonly [extension: string]: unknown
}

export interface BuiltContextWire {
  readonly identificador: string
  readonly consumidor: ResolvedConsumerWire
  readonly identidad: IdentityAffirmationWire
  readonly [extension: string]: unknown
}

export interface ContextResolutionWire {
  readonly outcome: ContextOutcome
  readonly causa: string | null
  readonly contexto: BuiltContextWire | null
  readonly [extension: string]: unknown
}

export interface AuthorizationDecisionWire {
  readonly outcome: AuthorizationOutcome
  readonly causa: string
  readonly referencia: string
  readonly contexto: JsonObject | null
  readonly [extension: string]: unknown
}

export interface ResolvedCapabilityWire {
  readonly identificador: string
  readonly version: string
  readonly estado: CapabilityState
  readonly [extension: string]: unknown
}

export interface CapabilityResolutionWire {
  readonly outcome: CapabilityOutcome
  readonly causa: string
  readonly referencia: string
  readonly capacidad: ResolvedCapabilityWire | null
  readonly [extension: string]: unknown
}

export interface AuditEvidenceWire {
  readonly identificador: string
  readonly tipo: string
  readonly causa: string
  readonly resultado: string
  readonly referencia: string
  readonly momento: number
  readonly estado: AuditEvidenceState
  readonly [extension: string]: unknown
}

export interface AuditResolutionWire {
  readonly outcome: AuditOutcome
  readonly causa: string | null
  readonly evidencia: AuditEvidenceWire | null
  readonly [extension: string]: unknown
}

export interface NotificationWire {
  readonly identificador: string
  readonly origen: string
  readonly hecho_disparador: string
  readonly categoria: NotificationCategory
  readonly contenido: string
  readonly destinatario: string
  readonly estado: NotificationState
  readonly version: string
  readonly [extension: string]: unknown
}

export interface NotificationResolutionWire {
  readonly outcome: NotificationOutcome
  readonly causa: string | null
  readonly notificacion: NotificationWire | null
  readonly [extension: string]: unknown
}

export interface ExecutionResultWire {
  readonly referencia_ejecucion: string
  readonly admision: AdmissionResultWire
  readonly consumo: ConsumerResolutionWire | null
  readonly identidad: IdentityAffirmationWire | null
  readonly contexto: ContextResolutionWire | null
  readonly decision: AuthorizationDecisionWire | null
  readonly capacidad: CapabilityResolutionWire | null
  readonly detencion: ExecutionStage | null
  readonly constancias: readonly AuditResolutionWire[]
  readonly comunicacion: NotificationResolutionWire | null
  readonly [extension: string]: unknown
}

export class CoreWireValidationError extends Error {
  constructor(
    readonly path: string,
    message: string,
    readonly code: CoreWireErrorCode = 'INVALID_STRUCTURE',
  ) {
    super(`${path}: ${message}`)
    this.name = 'CoreWireValidationError'
  }
}

export type CoreWireErrorCode =
  | 'INVALID_STRUCTURE'
  | 'INVALID_JSON'
  | 'JSON_UNSUPPORTED_VALUE'
  | 'JSON_CYCLE'
  | 'JSON_DEPTH_LIMIT'
  | 'JSON_NON_FINITE_NUMBER'
  | 'JSON_NUMBER_NOT_PRESERVED'
  | 'JSON_UNSAFE_INTEGER'
  | 'JSON_PROPERTY'

type UnknownRecord = Record<string, unknown>
type ValueValidator = (value: unknown, path: string) => void
const MAX_JSON_DEPTH = 64

function fail(
  path: string,
  message: string,
  code: CoreWireErrorCode = 'INVALID_STRUCTURE',
): never {
  throw new CoreWireValidationError(path, message, code)
}

function record(
  value: unknown,
  path: string,
  invalidObjectCode: CoreWireErrorCode = 'INVALID_STRUCTURE',
): UnknownRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return fail(path, 'expected object', invalidObjectCode)
  }

  const prototype = Object.getPrototypeOf(value)
  if (prototype !== Object.prototype && prototype !== null) {
    return fail(path, 'expected plain JSON object', invalidObjectCode)
  }

  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== 'string') {
      return fail(path, 'symbol keys are not JSON properties', 'JSON_PROPERTY')
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, key)
    if (descriptor === undefined || !descriptor.enumerable || !('value' in descriptor)) {
      return fail(`${path}.${key}`, 'expected enumerable data property', 'JSON_PROPERTY')
    }
  }

  return value as UnknownRecord
}

function required(recordValue: UnknownRecord, key: string, path: string): unknown {
  if (!Object.prototype.hasOwnProperty.call(recordValue, key)) {
    return fail(`${path}.${key}`, 'required property is absent')
  }
  return recordValue[key]
}

function exactKeys(recordValue: UnknownRecord, keys: readonly string[], path: string): void {
  const actual = Object.keys(recordValue)
  if (actual.length !== keys.length || keys.some((key) => !actual.includes(key))) {
    return fail(path, `expected exactly these properties: ${keys.join(', ')}`)
  }
}

function stringValue(value: unknown, path: string): void {
  if (typeof value !== 'string') return fail(path, 'expected string')
}

function nullableString(value: unknown, path: string): void {
  if (value !== null) stringValue(value, path)
}

function numberValue(value: unknown, path: string): void {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return fail(path, 'expected safe integer')
  }
  if (!Number.isSafeInteger(value)) {
    return fail(
      path,
      'JSON integer exceeds the exact JavaScript number range',
      'JSON_UNSAFE_INTEGER',
    )
  }
}

function enumValue(value: unknown, path: string): void {
  stringValue(value, path)
}

function nullableObject(
  value: unknown,
  path: string,
  validator: (value: unknown, path: string) => void,
): void {
  if (value !== null) validator(value, path)
}

function requiredFields(
  value: unknown,
  path: string,
  fields: Readonly<Record<string, ValueValidator>>,
): UnknownRecord {
  const object = record(value, path)
  for (const [key, validator] of Object.entries(fields)) {
    validator(required(object, key, path), `${path}.${key}`)
  }
  return object
}

function jsonValue(
  value: unknown,
  path: string,
  ancestors = new Set<object>(),
  depth = 0,
): void {
  if (depth > MAX_JSON_DEPTH) {
    return fail(path, `JSON nesting exceeds the maximum depth of ${MAX_JSON_DEPTH}`, 'JSON_DEPTH_LIMIT')
  }
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return fail(path, 'JSON numbers must be finite', 'JSON_NON_FINITE_NUMBER')
    }
    if (Object.is(value, -0)) {
      return fail(path, 'negative zero is not preserved by JSON.stringify', 'JSON_NUMBER_NOT_PRESERVED')
    }
    if (Number.isInteger(value) && !Number.isSafeInteger(value)) {
      return fail(
        path,
        'JSON integer exceeds the exact JavaScript number range',
        'JSON_UNSAFE_INTEGER',
      )
    }
    return
  }
  if (typeof value !== 'object') {
    return fail(path, 'value is not JSON-compatible', 'JSON_UNSUPPORTED_VALUE')
  }
  if (ancestors.has(value)) {
    return fail(path, 'cyclic value is not JSON-compatible', 'JSON_CYCLE')
  }
  ancestors.add(value)

  if (Array.isArray(value)) {
    if (Object.getPrototypeOf(value) !== Array.prototype) {
      return fail(path, 'expected a plain JSON array', 'JSON_PROPERTY')
    }
    const ownKeys = Reflect.ownKeys(value)
    if (ownKeys.some((key) => key !== 'length' && (
      typeof key !== 'string' || !/^(0|[1-9]\d*)$/.test(key) || Number(key) >= value.length
    ))) {
      return fail(path, 'arrays may only contain indexed JSON values', 'JSON_PROPERTY')
    }
    for (let index = 0; index < value.length; index += 1) {
      if (!Object.prototype.hasOwnProperty.call(value, index)) {
        return fail(`${path}[${index}]`, 'sparse arrays are not JSON-compatible')
      }
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index))
      if (descriptor === undefined || !descriptor.enumerable || !('value' in descriptor)) {
        return fail(`${path}[${index}]`, 'expected enumerable data property')
      }
      jsonValue(descriptor.value, `${path}[${index}]`, ancestors, depth + 1)
    }
  } else {
    const object = record(value, path)
    for (const [key, entry] of Object.entries(object)) {
      jsonValue(entry, `${path}.${key}`, ancestors, depth + 1)
    }
  }

  ancestors.delete(value)
}

function jsonObjectValue(value: unknown, path: string): void {
  const object = record(value, path, 'JSON_UNSUPPORTED_VALUE')
  jsonValue(object, path)
}

function solicitudValue(value: unknown, path: string, strict: boolean): void {
  const object = record(value, path, 'JSON_UNSUPPORTED_VALUE')
  if (strict) exactKeys(object, ['cuerpo', 'referencia'], path)
  jsonObjectValue(required(object, 'cuerpo', path), `${path}.cuerpo`)
  nullableString(required(object, 'referencia', path), `${path}.referencia`)
}

function admissionResultValue(value: unknown, path: string): void {
  requiredFields(value, path, {
    outcome: enumValue,
    solicitud: (entry, fieldPath) => solicitudValue(entry, fieldPath, false),
    causa: nullableString,
  })
}

function resolvedConsumerValue(value: unknown, path: string): void {
  requiredFields(value, path, {
    identificador: stringValue,
    estado: enumValue,
  })
}

function consumerResolutionValue(value: unknown, path: string): void {
  requiredFields(value, path, {
    outcome: enumValue,
    causa: nullableString,
    consumidor: (entry, fieldPath) => nullableObject(entry, fieldPath, resolvedConsumerValue),
  })
}

function identityAffirmationValue(value: unknown, path: string): void {
  requiredFields(value, path, {
    estado: enumValue,
    referencia: nullableString,
    causa: nullableString,
  })
}

function builtContextValue(value: unknown, path: string): void {
  requiredFields(value, path, {
    identificador: stringValue,
    consumidor: resolvedConsumerValue,
    identidad: identityAffirmationValue,
  })
}

function contextResolutionValue(value: unknown, path: string): void {
  requiredFields(value, path, {
    outcome: enumValue,
    causa: nullableString,
    contexto: (entry, fieldPath) => nullableObject(entry, fieldPath, builtContextValue),
  })
}

function authorizationDecisionValue(value: unknown, path: string): void {
  requiredFields(value, path, {
    outcome: enumValue,
    causa: stringValue,
    referencia: stringValue,
    contexto: (entry, fieldPath) => {
      if (entry !== null) jsonObjectValue(entry, fieldPath)
    },
  })
}

function resolvedCapabilityValue(value: unknown, path: string): void {
  requiredFields(value, path, {
    identificador: stringValue,
    version: stringValue,
    estado: enumValue,
  })
}

function capabilityResolutionValue(value: unknown, path: string): void {
  requiredFields(value, path, {
    outcome: enumValue,
    causa: stringValue,
    referencia: stringValue,
    capacidad: (entry, fieldPath) => nullableObject(entry, fieldPath, resolvedCapabilityValue),
  })
}

function auditEvidenceValue(value: unknown, path: string): void {
  requiredFields(value, path, {
    identificador: stringValue,
    tipo: stringValue,
    causa: stringValue,
    resultado: stringValue,
    referencia: stringValue,
    momento: numberValue,
    estado: enumValue,
  })
}

function auditResolutionValue(value: unknown, path: string): void {
  requiredFields(value, path, {
    outcome: enumValue,
    causa: nullableString,
    evidencia: (entry, fieldPath) => nullableObject(entry, fieldPath, auditEvidenceValue),
  })
}

function notificationValue(value: unknown, path: string): void {
  requiredFields(value, path, {
    identificador: stringValue,
    origen: stringValue,
    hecho_disparador: stringValue,
    categoria: enumValue,
    contenido: stringValue,
    destinatario: stringValue,
    estado: enumValue,
    version: stringValue,
  })
}

function notificationResolutionValue(value: unknown, path: string): void {
  requiredFields(value, path, {
    outcome: enumValue,
    causa: nullableString,
    notificacion: (entry, fieldPath) => nullableObject(entry, fieldPath, notificationValue),
  })
}

function executionResultValue(value: unknown, path: string): void {
  requiredFields(value, path, {
    referencia_ejecucion: stringValue,
    admision: admissionResultValue,
    consumo: (entry, fieldPath) => nullableObject(entry, fieldPath, consumerResolutionValue),
    identidad: (entry, fieldPath) => nullableObject(entry, fieldPath, identityAffirmationValue),
    contexto: (entry, fieldPath) => nullableObject(entry, fieldPath, contextResolutionValue),
    decision: (entry, fieldPath) => nullableObject(entry, fieldPath, authorizationDecisionValue),
    capacidad: (entry, fieldPath) => nullableObject(entry, fieldPath, capabilityResolutionValue),
    detencion: nullableString,
    constancias: (entry, fieldPath) => {
      if (!Array.isArray(entry)) return fail(fieldPath, 'expected array')
      entry.forEach((item, index) => auditResolutionValue(item, `${fieldPath}[${index}]`))
    },
    comunicacion: (entry, fieldPath) => nullableObject(entry, fieldPath, notificationResolutionValue),
  })
}

export function serializeExecutionRequest(request: ExecutionRequestWire): string {
  const object = record(request, '$')
  exactKeys(object, [
    'solicitud',
    'referencia_consumidor',
    'referencia_identidad',
    'accion',
    'capacidad',
    'destinatario',
  ], '$')

  const solicitud = required(object, 'solicitud', '$')
  if (solicitud !== null) solicitudValue(solicitud, '$.solicitud', true)
  for (const key of [
    'referencia_consumidor',
    'referencia_identidad',
    'accion',
    'capacidad',
    'destinatario',
  ]) {
    nullableString(required(object, key, '$'), `$.${key}`)
  }

  jsonValue(request, '$')
  const serialized = JSON.stringify(request)
  if (serialized === undefined) {
    return fail('$', 'request could not be serialized as JSON', 'JSON_UNSUPPORTED_VALUE')
  }
  return serialized
}

export function parseExecutionResult(value: unknown): ExecutionResultWire {
  jsonValue(value, '$')
  executionResultValue(value, '$')
  return value as ExecutionResultWire
}

function rejectUnsafeIntegerTokens(json: string): void {
  const withoutStrings = json.replace(/"(?:\\.|[^"\\])*"/g, '""')
  const numberTokens = withoutStrings.match(
    /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/g,
  ) ?? []
  for (const token of numberTokens) {
    if (/[.eE]/.test(token)) continue
    const integer = BigInt(token)
    if (integer > BigInt(Number.MAX_SAFE_INTEGER) || integer < BigInt(Number.MIN_SAFE_INTEGER)) {
      return fail(
        '$',
        'JSON integer exceeds the exact JavaScript number range',
        'JSON_UNSAFE_INTEGER',
      )
    }
  }
}

export function deserializeExecutionResult(json: string): ExecutionResultWire {
  if (typeof json !== 'string') {
    return fail('$', 'expected JSON string', 'INVALID_JSON')
  }
  let value: unknown
  try {
    rejectUnsafeIntegerTokens(json)
    value = JSON.parse(json) as unknown
  } catch (error) {
    if (error instanceof CoreWireValidationError) throw error
    const detail = error instanceof Error ? error.message : 'invalid JSON'
    return fail('$', `invalid ExecutionResult JSON: ${detail}`, 'INVALID_JSON')
  }
  return parseExecutionResult(value)
}
