# A.5 — Contrato Semantico Core ↔ System

**Estado:** PROPUESTA DE DISENO — No aprobado  
**Version:** 0.3.0  
**Fecha:** 2026-12-01  
**Alcance:** Diseno conceptual del contrato de integracion entre System Runtime (TypeScript) y System Core L1 (Python) via HTTP interno.  
**Restriccion:** Este documento no autoriza implementacion. Toda decision marcada PENDIENTE requiere aprobacion explicita antes de codificar.

---

## 1. Modelo Semantico General

La comunicacion Core ↔ System se organiza alrededor de la **trayectoria determinante** del Core: una sucesion de 6 etapas donde cada modulo titular emite una determinacion inmutable. La integracion no introduce modulo nuevo ni responsabilidad nueva: solo declara la peticion de ejecucion y recibe el resultado completo que la sucesion de contratos deja disponible.

Cada determinacion se conserva tal como fue emitida por su modulo titular, sin traduccion ni reinterpretacion (S5.9 §4.8).

### 1.1 Solicitud de Admision

**Estado de implementacion:** EXISTENTE en Core. INCOMPATIBLE en System.

**Significado:** La presentacion ante la frontera unica del Core (Gateway). Es la forma mas simple del sistema: un contenedor opaco.

**Contrato Core (fuente: `core/gateway/contract.py`):**
```python
@dataclass(frozen=True)
class Solicitud:
    cuerpo: Mapping[str, Any]       # Contenido opaco. Core no impone esquema.
    referencia: Optional[str] = None # Referencia opaca del solicitante.
```

**Contrato System existente:**
```typescript
// packages/runtime-contracts/src/runtime/RuntimeRequest.ts
interface RuntimeRequest<TPayload = unknown> {
  requestId: string        // Obligatorio.
  consumerId?: string      // Opcional.
  timestamp: string        // Obligatorio.
  payload: TPayload        // Generico.
}
```

**Diferencias verificadas:**
- `Solicitud.cuerpo` es un `Mapping[str, Any]` opaco. `RuntimeRequest.payload` es generico tipado.
- `Solicitud.referencia` es `Optional[str]`. `RuntimeRequest.requestId` es `string` obligatorio.
- `RuntimeRequest` incluye `consumerId` y `timestamp` que no existen en `Solicitud`.
- `Solicitud` no tiene campos de consumidor, identidad, accion ni capacidad — esos viajan en `ExecutionRequest`.

### 1.2 Admision

**Estado de implementacion:** EXISTENTE en Core. NO EXISTE en System.

**Contrato Core (fuente: `core/gateway/contract.py`):**
```python
class AdmissionOutcome(Enum):
    ADMITTED = "admitted"      # Valor serializado: "admitted"
    REJECTED = "rejected"      # Valor serializado: "rejected"

@dataclass(frozen=True)
class AdmitedSolicitud:
    solicitud: Solicitud       # Obligatorio.
    marca_admision: str        # Obligatorio.

@dataclass(frozen=True)
class AdmissionResult:
    outcome: AdmissionOutcome  # Obligatorio.
    solicitud: Solicitud       # Obligatorio. La solicitud evaluada.
    causa: Optional[str] = None # Solo para REJECTED.
```

**Propiedades derivadas:** `admitida: bool`, `rechazada: bool`.  
**Principio:** Sin admision no hay ejecucion (GLOB-01). `AdmitedSolicitud` es prueba de que el flujo atraveso la frontera unica.

### 1.3 Peticion de Ejecucion

**Estado de implementacion:** EXISTENTE en Core. NO EXISTE en System.

**Contrato Core (fuente: `core/integration/contract.py`):**
```python
@dataclass(frozen=True)
class ExecutionRequest:
    solicitud: Optional[Solicitud]          # None = fail-closed de Gateway.
    referencia_consumidor: Optional[str] = None  # Identificador opaco.
    referencia_identidad: Optional[str] = None   # Referencia opaca.
    accion: Optional[str] = None                 # Referencia opaca del acto.
    capacidad: Optional[str] = None              # Referencia opaca.
    destinatario: Optional[str] = None           # Posicion logica.
```

**Principios:**
- Core no inventa ni completa ningun campo.
- Lo ausente se determina fail-closed por el modulo titular correspondiente.
- Todos los campos excepto `solicitud` tienen default `None`.
- `solicitud` es el primer argumento posicional (obligatorio en la firma, pero acepta `None`).

### 1.4 Resultado de Ejecucion

**Estado de implementacion:** EXISTENTE en Core. INCOMPATIBLE en System.

**Contrato Core (fuente: `core/integration/contract.py`):**
```python
@dataclass(frozen=True)
class ExecutionResult:
    referencia_ejecucion: str                            # Obligatorio.
    admision: AdmissionResult                            # Obligatorio (GLOB-01).
    consumo: Optional[ConsumerResolution] = None
    identidad: Optional[IdentityAffirmation] = None
    contexto: Optional[ContextResolution] = None
    decision: Optional[AuthorizationDecision] = None
    capacidad: Optional[CapabilityResolution] = None
    detencion: Optional[ExecutionStage] = None
    constancias: Tuple[AuditResolution, ...] = ()        # Tupla, puede estar vacia.
    comunicacion: Optional[NotificationResolution] = None
```

**Campos obligatorios:** `referencia_ejecucion` (str), `admision` (AdmissionResult).  
**Campos opcionales con default None:** `consumo`, `identidad`, `contexto`, `decision`, `capacidad`, `detencion`, `comunicacion`.  
**Coleccion con default vacio:** `constancias` (tupla vacia).

**Propiedades derivadas:**
- `completada`: `self.detencion is None and self.capacidad is not None`
- `resuelta`: `self.capacidad is not None and self.capacidad.resuelta`

**Contrato System existente:**
```typescript
// packages/runtime-contracts/src/runtime/RuntimeResponse.ts
interface RuntimeResponse<TData = unknown> {
  success: boolean    // Reduce toda determinacion a un booleano.
  data: TData
  error?: string      // Reduce errores estructurados a un string.
  timestamp: string
}
```

**Incompatibilidades verificadas:**
- `RuntimeResponse.success` pierde la distincion entre DENIED, INVALID, INDETERMINATE, UNKNOWN, UNAVAILABLE, INCOMPLETE, INCONSISTENT.
- `RuntimeResponse.error` pierde la causa estructurada de cada determinacion.
- No hay campo para `detencion`, `constancias`, `comunicacion`, ni las determinaciones intermedias.
- No hay campo para `referencia_ejecucion`.

### 1.5 Contrato de Orquestacion

**Estado de implementacion:** EXISTENTE en Core. NO EXISTE en System.

**Contrato Core (fuente: `core/integration/contract.py`):**
```python
class CoreRuntimeContract(Protocol):
    def ejecutar(self, peticion: Optional[ExecutionRequest]) -> ExecutionResult: ...
```

**Principio:** Operacion unica. El orquestador no produce determinaciones propias: sucede las de los modulos titulares en el orden de la trayectoria.

### 1.6 Consumidor

**Estado de implementacion:** EXISTENTE en Core. EXISTENTE en System con vocabulario distinto.

**Contrato Core (fuente: `core/consumer_registry/contract.py`):**
```python
class ConsumerState(Enum):
    HABILITADO = "habilitado"          # Valor serializado: "habilitado"
    NO_HABILITADO = "no_habilitado"    # Valor serializado: "no_habilitado"

class ConsumerResolutionOutcome(Enum):
    RESOLVED = "resolved"       # Valor serializado: "resolved"
    UNKNOWN = "unknown"         # Valor serializado: "unknown"
    UNAVAILABLE = "unavailable" # Valor serializado: "unavailable"
    INVALID = "invalid"         # Valor serializado: "invalid"

@dataclass(frozen=True)
class ResolvedConsumer:
    identificador: str         # Obligatorio.
    estado: ConsumerState      # Obligatorio.

@dataclass(frozen=True)
class ConsumerResolution:
    outcome: ConsumerResolutionOutcome  # Obligatorio.
    causa: Optional[str] = None         # Solo para outcomes no RESOLVED.
    consumidor: Optional[ResolvedConsumer] = None  # Solo para RESOLVED.
```

**Contrato System existente:**
```typescript
// packages/runtime-contracts/src/resolution/ConsumerResolution.ts
interface ConsumerResolution {
  consumerId: string
  status: Consumer['status']   // 'active' | 'inactive' | 'pending' | 'deprecated'
  resolved: boolean
  reason?: string
}
```

**Incompatibilidades verificadas:**
- Core usa 2 estados (`ConsumerState`): "habilitado", "no_habilitado". System usa 4 estados: active, inactive, pending, deprecated.
- Core distingue 4 outcomes (`ConsumerResolutionOutcome`). System reduce a `resolved: boolean`.
- Core produce `causa` textual. System tiene `reason` opcional.
- No existe una tabla de traduccion aprobada entre los vocabularios.

**Precondicion en Core:** Requiere `AdmitedSolicitud` como prueba de admision de Gateway. Sin ella, Consumer Registry emite `INVALID` (bypass detection integrado).

### 1.7 Identidad

**Estado de implementacion:** EXISTENTE en Core. NO EXISTE en System.

**Contrato Core (fuente: `core/identity/contract.py`):**
```python
class IdentityState(Enum):
    IDENTIFIED = "IDENTIFIED"      # Valor serializado: "IDENTIFIED"
    UNKNOWN = "UNKNOWN"            # Valor serializado: "UNKNOWN"
    INVALID = "INVALID"            # Valor serializado: "INVALID"
    UNAVAILABLE = "UNAVAILABLE"    # Valor serializado: "UNAVAILABLE"

@dataclass(frozen=True)
class IdentityReference:
    referencia: str                # Obligatorio.
    habilitado: bool = True        # Default True.

@dataclass(frozen=True)
class IdentityAffirmation:
    estado: IdentityState          # Obligatorio.
    referencia: Optional[str] = None  # Tipo: Optional[str], NO Optional[IdentityReference].
    causa: Optional[str] = None
```

**Nota critica:** `IdentityAffirmation.referencia` es `Optional[str]`, no un objeto `IdentityReference`. `IdentityReference` es un tipo separado que se usa como entrada al modulo Identity, no como campo de la afirmacion de salida.

**Propiedad derivada:** `identificada: bool` — `self.estado is IdentityState.IDENTIFIED`

**Contrato System existente:** No existe tipo equivalente. `RuntimeRequest` no lleva referencia de identidad.

### 1.8 Contexto

**Estado de implementacion:** EXISTENTE en Core. PARCIAL en System.

**Contrato Core (fuente: `core/context/contract.py`):**
```python
class ContextOutcome(Enum):
    READY = "READY"                # Valor serializado: "READY"
    INVALID = "INVALID"            # Valor serializado: "INVALID"
    INCOMPLETE = "INCOMPLETE"      # Valor serializado: "INCOMPLETE"
    INCONSISTENT = "INCONSISTENT"  # Valor serializado: "INCONSISTENT"

@dataclass(frozen=True)
class BuiltContext:
    identificador: str         # Obligatorio.
    consumidor: object         # ResolvedConsumer, conservado sin modificar.
    identidad: object          # IdentityAffirmation, conservada sin modificar.

@dataclass(frozen=True)
class ContextResolution:
    outcome: ContextOutcome          # Obligatorio.
    causa: Optional[str] = None      # Solo para outcomes no READY.
    contexto: Optional[BuiltContext] = None  # Solo para READY.
```

**Portador interno (no expuesto en integracion):**
```python
@dataclass(frozen=True)
class ContextoEnTrayectoria:
    consumo: object      # Determinacion de Consumer Registry (duck-typed).
    identidad: object    # Determinacion de Identity (duck-typed).
```

**Contrato System existente:**
```typescript
// packages/runtime-contracts/src/runtime/ContextEnvelope.ts
interface ContextEnvelope<TSystemContext, TCapabilityContext = unknown> {
  systemContext: TSystemContext
  capabilityContext?: TCapabilityContext
}
```

**Diferencias:** `BuiltContext` compone consumidor + identidad. `ContextEnvelope` es un contenedor generico sin estructura de consumidor ni identidad.

### 1.9 Autorizacion

**Estado de implementacion:** EXISTENTE en Core. EXISTENTE en System con modelo incompatible.

**Contrato Core (fuente: `core/authorization/contract.py`):**
```python
class AuthorizationOutcome(Enum):
    AUTHORIZED = "authorized"        # Valor serializado: "authorized"
    DENIED = "denied"                # Valor serializado: "denied"
    INVALID = "invalid"              # Valor serializado: "invalid"
    INDETERMINATE = "indeterminate"  # Valor serializado: "indeterminate"

@dataclass(frozen=True)
class AuthorizationRequest:
    accion: Optional[str]    # Referencia opaca del acto a juzgar.
    contexto: object         # Contexto READY (duck-typed). No se modifica.

@dataclass(frozen=True)
class AuthorizationDecision:
    outcome: AuthorizationOutcome   # Obligatorio.
    causa: str                      # OBLIGATORIO (str, no Optional).
    referencia: str                 # OBLIGATORIO (str, no Optional).
    contexto: Optional[object] = None  # None en INVALID.
```

**Nota critica:** `causa` y `referencia` son campos **obligatorios** tipo `str` en `AuthorizationDecision`. Una decision sin causa "no sostiene el flujo". Una decision sin referencia no cumple el requisito de auditoria (S5.5 §10).

**Contrato System existente:**
```typescript
// packages/runtime-contracts/src/resolution/AuthorizationResolution.ts
interface AuthorizationContext {
  contextId: string
  identityId: string
  tenantId: string
  consumerId?: string
  workspaceId?: string
}

interface AuthorizationRequest {
  context: AuthorizationContext
  capability: string            // No existe en Core's AuthorizationRequest.
  resource: string              // No existe en Core's AuthorizationRequest.
}

type AuthorizationDecision =
  | { decision: 'allowed'; reason?: string }
  | { decision: 'denied'; reason: string }
```

**Incompatibilidades verificadas:**
- Core usa `accion: Optional[str]` (opaca). System usa `capability: string` + `resource: string`. No hay equivalencia demostrada.
- Core produce 4 outcomes. System reduce a 2 (`allowed`/`denied`). Se pierden `INVALID` e `INDETERMINATE`.
- Core exige `causa: str` y `referencia: str` obligatorios. System tiene `reason` opcional.
- Core usa `contexto: object` (duck-typed). System usa `AuthorizationContext` con campos fijos (`contextId`, `identityId`, `tenantId`).
- El nombre `AuthorizationDecision` existe en ambos con significado distinto.

### 1.10 Capacidad

**Estado de implementacion:** EXISTENTE en Core. EXISTENTE en System con modelo simplificado.

**Contrato Core (fuente: `core/capability/contract.py`):**
```python
class CapabilityState(Enum):
    DECLARADA = "declarada"           # Valor serializado: "declarada"
    VIGENTE = "vigente"               # Valor serializado: "vigente"
    EN_TRANSICION = "en_transicion"   # Valor serializado: "en_transicion"
    RETIRADA = "retirada"             # Valor serializado: "retirada"

class CapabilityOutcome(Enum):
    RESOLVED = "resolved"             # Valor serializado: "resolved"
    UNKNOWN = "unknown"               # Valor serializado: "unknown"
    UNAVAILABLE = "unavailable"       # Valor serializado: "unavailable"
    INDETERMINATE = "indeterminate"   # Valor serializado: "indeterminate"
    INVALID = "invalid"               # Valor serializado: "invalid"

@dataclass(frozen=True)
class RegisteredCapability:
    identificador: str
    version: str
    estado: CapabilityState
    nombre: Optional[str] = None      # OPCIONAL.

@dataclass(frozen=True)
class ResolvedCapability:
    identificador: str
    version: str
    estado: CapabilityState

@dataclass(frozen=True)
class CapabilityResolution:
    outcome: CapabilityOutcome     # Obligatorio.
    causa: str                     # OBLIGATORIO (str, no Optional).
    referencia: str                # OBLIGATORIO (str, no Optional).
    capacidad: Optional[ResolvedCapability] = None  # Solo para RESOLVED.
```

**Nota critica:** Al igual que `AuthorizationDecision`, `CapabilityResolution.causa` y `referencia` son **obligatorios** (`str`, no `Optional[str]`).

**Contrato System existente:**
```typescript
// packages/runtime-contracts/src/resolution/CapabilityResolution.ts
interface CapabilityResolution {
  capabilityId: string
  enabled: boolean          // Reduce 5 outcomes a boolean.
  reason?: string
}
```

**Incompatibilidades verificadas:**
- Core distingue 5 outcomes. System reduce a `enabled: boolean`.
- Core produce `causa: str` obligatoria. System tiene `reason` opcional.
- Core produce `referencia: str` obligatoria. System no tiene campo equivalente.
- Core produce `capacidad: ResolvedCapability` con `identificador`, `version`, `estado`. System solo tiene `capabilityId`.
- Core distingue 4 estados de registro (`CapabilityState`). System no tiene concepto equivalente.

### 1.11 Workspace

**Estado de implementacion:** EXISTENTE en Core. EXISTENTE en System con modelo simplificado.

**Contrato Core (fuente: `core/workspace/contract.py`):**
```python
class WorkspaceState(Enum):
    ACTIVE = "active"
    SUSPENDED = "suspended"
    ARCHIVED = "archived"

class MembershipState(Enum):
    ACTIVE = "active"       # El vinculo esta vigente.
    REVOKED = "revoked"     # El vinculo fue retirado.

@dataclass(frozen=True)
class Workspace:
    identificador: str                       # Obligatorio.
    organizacion: str                        # Obligatorio. Referencia opaca.
    nombre: str                              # Obligatorio.
    propietario: Optional[str] = None        # OPCIONAL.
    estado: WorkspaceState = WorkspaceState.ACTIVE
    etiquetas: tuple = ()
    capacidades_asociadas: tuple = ()

@dataclass(frozen=True)
class WorkspaceMembership:
    workspace: str                            # Obligatorio.
    identidad: str                            # Obligatorio.
    relacion: str = "member"                  # Default "member".
    estado: MembershipState = MembershipState.ACTIVE
```

**Contrato System existente:**
```typescript
// packages/runtime-contracts/src/resolution/WorkspaceResolution.ts
interface WorkspaceResolution {
  workspaceId: string
  resolved: boolean
  reason?: string
}
```

### 1.12 Licencia

**Estado de implementacion:** EXISTENTE en Core. EXISTENTE en System con modelo simplificado.

**Contrato Core (fuente: `core/license/contract.py`):**
```python
class LicenseState(Enum):
    ACTIVE = "active"
    SUSPENDED = "suspended"
    EXPIRED = "expired"
    REVOKED = "revoked"

class LicenseType(Enum):
    ORGANIZATION = "organization"
    WORKSPACE = "workspace"

@dataclass(frozen=True)
class LicenseRestriction:
    clase: str                    # Obligatorio.
    valor: Optional[str] = None

@dataclass(frozen=True)
class License:
    identificador: str                           # Obligatorio.
    tipo: LicenseType                            # Obligatorio.
    plan: Optional[str] = None
    organizacion: Optional[str] = None
    workspace: Optional[str] = None
    inicio_vigencia: str = ""                    # Obligatorio (validado no vacio).
    fin_vigencia: Optional[str] = None
    estado: LicenseState = LicenseState.ACTIVE
    capacidades_habilitadas: tuple = ()
    restricciones: tuple = ()                    # Tuple[LicenseRestriction, ...]
```

**Contrato System existente:**
```typescript
// packages/runtime-contracts/src/resolution/LicenseResolution.ts
interface LicenseResolution {
  licenseId: string
  state: string
  active: boolean
}
```

### 1.13 Organizacion

**Estado de implementacion:** EXISTENTE en Core. NO EXISTE en System.

**Contrato Core (fuente: `core/organization/contract.py`):**
```python
class OrganizationState(Enum):
    ACTIVE = "active"
    SUSPENDED = "suspended"
    ARCHIVED = "archived"

@dataclass(frozen=True)
class Organization:
    identificador: str                # Obligatorio.
    nombre: str                       # Obligatorio.
    estado: OrganizationState = OrganizationState.ACTIVE
    pais: Optional[str] = None
    workspaces: tuple = ()
    licencias: tuple = ()
    miembros: tuple = ()
    propietario: Optional[str] = None
```

### 1.14 Auditoria (transversal)

**Estado de implementacion:** EXISTENTE en Core. NO EXISTE en System.

**Contrato Core (fuente: `core/audit/contract.py`):**
```python
class AuditOutcome(Enum):
    REGISTERED = "registered"
    INVALID = "invalid"

@dataclass(frozen=True)
class AuditEvent:
    tipo: str           # Obligatorio.
    causa: str          # Obligatorio.
    resultado: str      # Obligatorio.
    referencia: str     # Obligatorio.
    momento: int        # Obligatorio. Momento logico (secuencia, no fecha).

@dataclass(frozen=True)
class AuditEvidence:
    identificador: str
    tipo: str
    causa: str
    resultado: str
    referencia: str
    momento: int
    estado: AuditEvidenceState   # CONFORMADA | VALIDADA | DISPONIBLE

@dataclass(frozen=True)
class AuditResolution:
    outcome: AuditOutcome              # Obligatorio.
    causa: Optional[str] = None
    evidencia: Optional[AuditEvidence] = None  # Solo para REGISTERED.
```

**Principio:** Audit es transversal. Constata hechos ya determinados sin participar en ellos. No decide, no autoriza, no resuelve. `ExecutionResult.constancias` es una tupla de `AuditResolution`, una por hecho determinado mas el cierre.

### 1.15 Notificacion (transversal)

**Estado de implementacion:** EXISTENTE en Core. NO EXISTE en System.

**Contrato Core (fuente: `core/notification/contract.py`):**
```python
class NotificationOutcome(Enum):
    EMITTED = "emitted"
    NOT_EMITTED = "not_emitted"
    DUPLICATE = "duplicate"
    INVALID = "invalid"

@dataclass(frozen=True)
class NotificationResolution:
    outcome: NotificationOutcome       # Obligatorio.
    causa: Optional[str] = None
    notificacion: Optional[Notification] = None  # Solo para EMITTED/DUPLICATE.
```

`Notification` incluye: `identificador`, `origen`, `hecho_disparador`, `categoria` (NotificationCategory), `contenido`, `destinatario`, `estado` (NotificationState), `version`.

**Principio:** Notification es transversal. Comunica hechos determinados sin decidir. Su ciclo es propio e independiente del flujo.

### 1.16 Trayectoria Determinante

**Estado de implementacion:** EXISTENTE en Core. NO EXISTE en System.

**Contrato Core (fuente: `core/integration/contract.py`):**
```python
class ExecutionStage(Enum):
    GATEWAY = "gateway"                     # Valor: "gateway"
    CONSUMER_REGISTRY = "consumer_registry" # Valor: "consumer_registry"
    IDENTITY = "identity"                   # Valor: "identity"
    CONTEXT = "context"                     # Valor: "context"
    AUTHORIZATION = "authorization"         # Valor: "authorization"
    CAPABILITY = "capability"              # Valor: "capability"
```

**Secuencia:** GATEWAY → CONSUMER_REGISTRY → IDENTITY → CONTEXT → AUTHORIZATION → CAPABILITY

**Transversales (no son etapas):** Audit, Notification.

**Principio de detencion:** La detencion la determina el modulo titular, no la etapa. `ExecutionResult.detencion` nombra la etapa donde se detuvo; `None` si la trayectoria alcanzo la resolucion de capacidad.

---

## 2. Glosario Oficial de Conceptos

Todos los nombres Core son los nombres reales de los tipos Python. Todos los nombres System son los nombres reales de los tipos TypeScript. Los valores de enums son los valores literales de serializacion.

| Concepto | Nombre Core (Python) | Nombre System (TypeScript) | Estado |
|----------|---------------------|---------------------------|--------|
| Solicitud de admision | `Solicitud(cuerpo, referencia)` | `RuntimeRequest<TPayload>` | Ambos existen, modelos distintos |
| Resultado de admision | `AdmissionResult(outcome, solicitud, causa)` | — | Core solamente |
| Peticion de ejecucion | `ExecutionRequest(solicitud, referencia_consumidor, ...)` | — | Core solamente |
| Resultado de ejecucion | `ExecutionResult(referencia_ejecucion, admision, ...)` | `RuntimeResponse<TData>` | Ambos existen, System degrada |
| Contrato de orquestacion | `CoreRuntimeContract.ejecutar()` | — | Core solamente |
| Consumidor resuelto | `ResolvedConsumer(identificador, estado)` | — | Core solamente |
| Resolucion de consumidor | `ConsumerResolution(outcome, causa, consumidor)` | `ConsumerResolution(consumerId, status, resolved, reason)` | Ambos existen, modelos distintos |
| Referencia de identidad | `IdentityReference(referencia, habilitado)` | — | Core solamente |
| Afirmacion de identidad | `IdentityAffirmation(estado, referencia: Optional[str], causa)` | — | Core solamente |
| Contexto construido | `BuiltContext(identificador, consumidor, identidad)` | — | Core solamente |
| Resolucion de contexto | `ContextResolution(outcome, causa, contexto)` | `ContextEnvelope<TSystemContext>` | Ambos existen, modelos distintos |
| Solicitud de autorizacion | `AuthorizationRequest(accion, contexto)` | `AuthorizationRequest(context, capability, resource)` | Ambos existen, **semanticamente incompatibles** |
| Decision de autorizacion | `AuthorizationDecision(outcome, causa, referencia, contexto)` | `AuthorizationDecision({decision, reason})` | Ambos existen, **semanticamente incompatibles** |
| Capacidad registrada | `RegisteredCapability(identificador, version, estado, nombre?)` | — | Core solamente |
| Capacidad resuelta | `ResolvedCapability(identificador, version, estado)` | — | Core solamente |
| Resolucion de capacidad | `CapabilityResolution(outcome, causa, referencia, capacidad)` | `CapabilityResolution(capabilityId, enabled, reason)` | Ambos existen, System reduce a boolean |
| Workspace | `Workspace(identificador, organizacion, nombre, ...)` | `WorkspaceResolution(workspaceId, resolved, reason)` | Ambos existen, modelos distintos |
| Membresia | `WorkspaceMembership(workspace, identidad, relacion, estado)` | — | Core solamente |
| Licencia | `License(identificador, tipo, plan, estado, ...)` | `LicenseResolution(licenseId, state, active)` | Ambos existen, System reduce |
| Organizacion | `Organization(identificador, nombre, estado, ...)` | — | Core solamente |
| Etapa de ejecucion | `ExecutionStage` (6 valores) | — | Core solamente |
| Constancia auditada | `AuditResolution(outcome, causa, evidencia)` | — | Core solamente |
| Comunicacion | `NotificationResolution(outcome, causa, notificacion)` | — | Core solamente |

---

## 3. Matriz de Responsabilidades

| Responsabilidad | Core L1 | System Runtime | Frontera de integracion |
|----------------|---------|---------------|------------------------|
| Admision de solicitud | AUTORIDAD (Gateway) | Proporciona contenido | `ExecutionRequest.solicitud` |
| Resolucion de consumidor | AUTORIDAD (Consumer Registry) | Proporciona referencia opaca | `ExecutionRequest.referencia_consumidor` |
| Afirmacion de identidad | AUTORIDAD (Identity) | Proporciona referencia opaca | `ExecutionRequest.referencia_identidad` |
| Construccion de contexto | AUTORIDAD (Context) | No participa | Interno a Core |
| Evaluacion de autorizacion | AUTORIDAD (Authorization) | Proporciona referencia de accion | `ExecutionRequest.accion` |
| Resolucion de capacidad | AUTORIDAD (Capability) | Proporciona referencia de capacidad | `ExecutionRequest.capacidad` |
| Constancia auditada | AUTORIDAD (Audit, transversal) | Recibe en resultado | `ExecutionResult.constancias` |
| Comunicacion gobernada | AUTORIDAD (Notification, transversal) | Recibe en resultado | `ExecutionResult.comunicacion` |
| Orquestacion de trayectoria | AUTORIDAD (`CoreRuntimeContract`) | Invoca operacion unica | `ejecutar(peticion)` |
| Construccion de la peticion | Recibe y procesa | PROPUESTA: Construye | Adaptador no implementado |
| Recepcion del resultado | Produce | PROPUESTA: Recibe y traduce | Adaptador no implementado |
| Errores de transporte | No participa | PROPUESTA: Gestiona | Politica no definida |

---

## 4. Matriz de Procedencia y Validacion de Datos

| Dato | Productor | Validador | Forma Core (verificada) | Forma System (verificada) | Traduccion |
|------|-----------|-----------|------------------------|--------------------------|------------|
| Contenido de solicitud | System | Core (Gateway) | `Solicitud.cuerpo: Mapping[str, Any]` | `RuntimeRequest.payload: TPayload` | DECISION PENDIENTE: como serializar payload a Mapping |
| Referencia de solicitud | System | Core (Gateway) | `Solicitud.referencia: Optional[str]` | `RuntimeRequest.requestId: string` | Rename, pero requestId es obligatorio y referencia es opcional |
| Referencia consumidor | System | Core (Consumer Registry) | `ExecutionRequest.referencia_consumidor: Optional[str]` | `RuntimeRequest.consumerId?: string` | Rename. DECISION PENDIENTE: origen confiable |
| Referencia identidad | System | Core (Identity) | `ExecutionRequest.referencia_identidad: Optional[str]` | No existe en System | DECISION PENDIENTE: origen y construccion |
| Accion solicitada | System | Core (Authorization) | `ExecutionRequest.accion: Optional[str]` | No existe en System | DECISION PENDIENTE: como determina System la accion |
| Capacidad consultada | System | Core (Capability) | `ExecutionRequest.capacidad: Optional[str]` | No existe como campo unico equivalente | DECISION PENDIENTE: como mapear |
| Destinatario | System | Core (Notification) | `ExecutionRequest.destinatario: Optional[str]` | No existe en System | DECISION PENDIENTE |
| Resultado admision | Core | Core | `AdmissionResult(outcome, solicitud, causa)` | No existe | System recibe integramente |
| Consumidor resuelto | Core | Core | `ResolvedConsumer(identificador, estado: ConsumerState)` | No existe como tipo separado | System recibe integramente |
| Identidad afirmada | Core | Core | `IdentityAffirmation(estado: IdentityState, referencia: Optional[str], causa)` | No existe | System recibe integramente |
| Contexto construido | Core | Core | `BuiltContext(identificador, consumidor: object, identidad: object)` | No existe | System recibe integramente |
| Decision autorizacion | Core | Core | `AuthorizationDecision(outcome, causa: str, referencia: str, contexto)` | No existe como tipo compatible | System recibe integramente |
| Capacidad resuelta | Core | Core | `CapabilityResolution(outcome, causa: str, referencia: str, capacidad)` | No existe como tipo compatible | System recibe integramente |
| Etapa de detencion | Core | Core | `ExecutionResult.detencion: Optional[ExecutionStage]` | No existe | System recibe integramente |
| Constancias | Core (Audit) | Core | `Tuple[AuditResolution, ...]` | No existe | System recibe integramente, opaco |
| Comunicacion | Core (Notification) | Core | `Optional[NotificationResolution]` | No existe | System recibe integramente, opaco |

---

## 5. Representacion HTTP

### 5.1 Principio

La representacion HTTP es una **representacion de transporte** de los contratos propietarios de Core. No es una nueva autoridad semantica. Los tipos de Core (`ExecutionRequest`, `ExecutionResult`) son la unica autoridad; el JSON los refleja sin reinterpretar.

La serializacion JSON de dataclasses Python no es automatica. Requiere un componente explicito (Core HTTP Host, no implementado) que convierta entre objetos Python y JSON siguiendo estas reglas.

### 5.2 Reglas de serializacion

**Dataclasses anidados:** Cada dataclass se serializa como un objeto JSON con sus campos como claves. Los campos conservan sus nombres Python.

**Valores de enums:** Se serializan como el `.value` del enum (string). Los valores literales son los que constan en el codigo fuente de Core:

| Enum | Valores literales |
|------|------------------|
| `AdmissionOutcome` | `"admitted"`, `"rejected"` |
| `ConsumerState` | `"habilitado"`, `"no_habilitado"` |
| `ConsumerResolutionOutcome` | `"resolved"`, `"unknown"`, `"unavailable"`, `"invalid"` |
| `IdentityState` | `"IDENTIFIED"`, `"UNKNOWN"`, `"INVALID"`, `"UNAVAILABLE"` |
| `ContextOutcome` | `"READY"`, `"INVALID"`, `"INCOMPLETE"`, `"INCONSISTENT"` |
| `AuthorizationOutcome` | `"authorized"`, `"denied"`, `"invalid"`, `"indeterminate"` |
| `CapabilityState` | `"declarada"`, `"vigente"`, `"en_transicion"`, `"retirada"` |
| `CapabilityOutcome` | `"resolved"`, `"unknown"`, `"unavailable"`, `"indeterminate"`, `"invalid"` |
| `ExecutionStage` | `"gateway"`, `"consumer_registry"`, `"identity"`, `"context"`, `"authorization"`, `"capability"` |
| `WorkspaceState` | `"active"`, `"suspended"`, `"archived"` |
| `MembershipState` | `"active"`, `"revoked"` |
| `LicenseState` | `"active"`, `"suspended"`, `"expired"`, `"revoked"` |
| `LicenseType` | `"organization"`, `"workspace"` |
| `AuditOutcome` | `"registered"`, `"invalid"` |
| `NotificationOutcome` | `"emitted"`, `"not_emitted"`, `"duplicate"`, `"invalid"` |

**Nota:** La casing es inconsistente en Core. `IdentityState` y `ContextOutcome` usan MAYUSCULAS. El resto usa minusculas. La serializacion preserva los valores literales tal como estan definidos en Core.

**Campos obligatorios:** Los campos sin default en el dataclass son obligatorios en el JSON. Su ausencia es un error de validacion.

| Tipo | Campos obligatorios |
|------|-------------------|
| `Solicitud` | `cuerpo` |
| `AdmissionResult` | `outcome`, `solicitud` |
| `ExecutionRequest` | `solicitud` (posicional, pero acepta null) |
| `ExecutionResult` | `referencia_ejecucion`, `admision` |
| `ResolvedConsumer` | `identificador`, `estado` |
| `ConsumerResolution` | `outcome` |
| `IdentityAffirmation` | `estado` |
| `BuiltContext` | `identificador`, `consumidor`, `identidad` |
| `ContextResolution` | `outcome` |
| `AuthorizationDecision` | `outcome`, `causa`, `referencia` |
| `CapabilityResolution` | `outcome`, `causa`, `referencia` |
| `ResolvedCapability` | `identificador`, `version`, `estado` |

**Campos opcionales:** Los campos con `= None` en el dataclass se representan como `null` en JSON cuando estan ausentes. Diferencia entre `null` y campo ausente: ambos son aceptables para campos opcionales. El deserializador debe tratar campo ausente como `None`.

**Colecciones:** `tuple` se serializa como JSON array. Una tupla vacia `()` se serializa como `[]`. Los elementos de la tupla se serializan recursivamente.

**`Solicitud.cuerpo`:** Acepta cualquier tipo JSON valido como valores del mapeo: strings, numbers, booleans, null, arrays, objects anidados. Core no impone esquema sobre el contenido.

**`object` (duck-typed):** Los campos tipados como `object` en Core (`BuiltContext.consumidor`, `BuiltContext.identidad`, `AuthorizationDecision.contexto`, `CapabilityRequest.decision`) se serializan como el JSON del objeto real que contienen. El receptor debe saber que tipo esperar por contexto.

**Campos desconocidos:** El receptor DEBE ignorar campos JSON desconocidos (forward compatibility). No debe rechazar una respuesta que contenga campos adicionales.

**Valores de enum desconocidos:** El receptor DEBE aceptar valores de enum no reconocidos sin fallar. Puede tratarlos como un quinto outcome / cuarto estado no evaluable, pero no debe rechazar el mensaje completo. Esto permite que Core agregue nuevos valores sin romper el consumidor.

### 5.3 Errores de validacion

Un JSON que viole las reglas de serializacion produce un error de validacion, no una determinacion Core. Categorias:

| Error | Causa | HTTP Status propuesto | Es determinacion Core? |
|-------|-------|----------------------|----------------------|
| Campo obligatorio ausente | JSON incompleto | 400 | No |
| Tipo de valor incorrecto | String donde se espera objeto | 400 | No |
| Valor de enum no reconocido por el emisor | Valor no validado antes de enviar | 400 | No |
| JSON malformado | Sintaxis invalida | 400 | No |

Los errores de validacion son distintos de las determinaciones desfavorables de Core (seccion 7).

### 5.4 Ejemplo de peticion (ExecutionRequest como JSON)

```json
{
  "solicitud": {
    "cuerpo": {
      "expediente_id": "EXP-2024-001",
      "tipo_consulta": "completa"
    },
    "referencia": "req-abc-123"
  },
  "referencia_consumidor": "consumer-legal-01",
  "referencia_identidad": "identity-ref-xyz",
  "accion": "consultar_expediente",
  "capacidad": "cap-legal-consulta-v1",
  "destinatario": null
}
```

**Nota:** Este ejemplo ilustra la forma JSON. Los valores de los campos son ilustrativos. La procedencia real de cada valor (como determina System `referencia_identidad`, `accion`, etc.) es una DECISION PENDIENTE (seccion 11).

### 5.5 Ejemplo de respuesta (ExecutionResult como JSON — trayectoria completa)

```json
{
  "referencia_ejecucion": "req-abc-123",
  "admision": {
    "outcome": "admitted",
    "solicitud": {
      "cuerpo": { "expediente_id": "EXP-2024-001", "tipo_consulta": "completa" },
      "referencia": "req-abc-123"
    },
    "causa": null
  },
  "consumo": {
    "outcome": "resolved",
    "causa": null,
    "consumidor": {
      "identificador": "consumer-legal-01",
      "estado": "habilitado"
    }
  },
  "identidad": {
    "estado": "IDENTIFIED",
    "referencia": "identity-ref-xyz",
    "causa": null
  },
  "contexto": {
    "outcome": "READY",
    "causa": null,
    "contexto": {
      "identificador": "ctx-20261201-001",
      "consumidor": {
        "identificador": "consumer-legal-01",
        "estado": "habilitado"
      },
      "identidad": {
        "estado": "IDENTIFIED",
        "referencia": "identity-ref-xyz",
        "causa": null
      }
    }
  },
  "decision": {
    "outcome": "authorized",
    "causa": "regla-consulta-expediente-v1",
    "referencia": "ctx-20261201-001",
    "contexto": {
      "identificador": "ctx-20261201-001",
      "consumidor": { "identificador": "consumer-legal-01", "estado": "habilitado" },
      "identidad": { "estado": "IDENTIFIED", "referencia": "identity-ref-xyz", "causa": null }
    }
  },
  "capacidad": {
    "outcome": "resolved",
    "causa": "capacidad-vigente-encontrada",
    "referencia": "ctx-20261201-001",
    "capacidad": {
      "identificador": "cap-legal-consulta-v1",
      "version": "1.0",
      "estado": "vigente"
    }
  },
  "detencion": null,
  "constancias": [
    {
      "outcome": "registered",
      "causa": null,
      "evidencia": {
        "identificador": "aud-001",
        "tipo": "admision",
        "causa": "solicitud admitida",
        "resultado": "admitted",
        "referencia": "req-abc-123",
        "momento": 1,
        "estado": "disponible"
      }
    }
  ],
  "comunicacion": null
}
```

### 5.6 Ejemplo de respuesta (trayectoria detenida en consumer_registry)

```json
{
  "referencia_ejecucion": "req-abc-456",
  "admision": {
    "outcome": "admitted",
    "solicitud": {
      "cuerpo": { "tipo_consulta": "completa" },
      "referencia": "req-abc-456"
    },
    "causa": null
  },
  "consumo": {
    "outcome": "unknown",
    "causa": "Consumidor no registrado",
    "consumidor": null
  },
  "identidad": null,
  "contexto": null,
  "decision": null,
  "capacidad": null,
  "detencion": "consumer_registry",
  "constancias": [],
  "comunicacion": null
}
```

### 5.7 Versionado

La version del contrato HTTP se declara en el path del endpoint (propuesta: `/api/v1/ejecutar`). No se incluye en el body.

| Cambio | Efecto | Accion |
|--------|--------|--------|
| Core agrega campo opcional a un dataclass | Compatible | System ignora campos desconocidos |
| Core agrega nuevo valor a un enum | Compatible | System tolera valores desconocidos |
| Core elimina campo de un dataclass | ROMPE | Requiere nueva version de path |
| Core cambia tipo de campo existente | ROMPE | Requiere nueva version de path |
| Core cambia valor literal de un enum | ROMPE | Requiere nueva version de path |

---

## 6. Separacion: Operaciones Runtime vs. Trayectoria Core

### 6.1 Trayectoria Core

Core expone una unica operacion de integracion: `CoreRuntimeContract.ejecutar(peticion)`. Esta operacion ejecuta la **trayectoria completa**: Gateway → Consumer Registry → Identity → Context → Authorization → Capability, con Audit y Notification como transversales. El resultado preserva todas las determinaciones.

Una invocacion HTTP a Core ejecuta esta trayectoria. No existe "llamar solo a Consumer Registry" o "llamar solo a Authorization" a traves del contrato de integracion. La trayectoria es atomica.

### 6.2 Operaciones Runtime

System Runtime organiza su funcionalidad en 6 operaciones (tipo `RuntimeApplicationOperation` en `runtime-application`):

```typescript
type RuntimeApplicationOperation =
  | { kind: 'consumer-context'; request: RuntimeRequest<{ consumerId: string }> }
  | { kind: 'workspace-context'; request: RuntimeRequest<{ workspaceId: string }> }
  | { kind: 'capabilities'; request: RuntimeRequest<{ capabilityIds: string[] }> }
  | { kind: 'license-context'; request: RuntimeRequest<{ licenseId: string }> }
  | { kind: 'provisioning'; request: RuntimeRequest<WorkspaceProvisioningRequest> }
  | { kind: 'authorization'; request: RuntimeRequest<AuthorizationRequest> }
```

### 6.3 No son equivalentes

Una operacion Runtime (`kind: 'consumer-context'`) NO es equivalente a una ejecucion de la trayectoria Core. La trayectoria Core siempre recorre las 6 etapas (o se detiene en alguna). Las operaciones Runtime fueron disenadas para resolver consultas parciales a traves de proveedores locales (in-memory o simulados).

**No se ha demostrado** que cada operacion Runtime pueda mapearse a una invocacion de `CoreRuntimeContract.ejecutar()`. Las siguientes preguntas estan abiertas:

| Operacion Runtime | Pregunta abierta |
|-------------------|-----------------|
| `consumer-context` | Que valores de `accion` y `capacidad` se envian cuando el proposito es solo resolver un consumidor? |
| `workspace-context` | La trayectoria Core no tiene etapa de workspace. Como se obtiene informacion de workspace a traves de `ejecutar()`? |
| `capabilities` | El campo `ExecutionRequest.capacidad` es singular (`Optional[str]`). La operacion Runtime acepta `capabilityIds: string[]` (plural). Como se reconcilia? |
| `license-context` | La trayectoria Core no tiene etapa de licencia. Como se obtiene informacion de licencia a traves de `ejecutar()`? |
| `provisioning` | No existe concepto de provisioning en la trayectoria Core. Es una operacion fuera del alcance de `ejecutar()`? |
| `authorization` | La operacion Runtime usa `AuthorizationRequest(context, capability, resource)`. Core usa `AuthorizationRequest(accion, contexto)`. Son semanticamente incompatibles. |

### 6.4 Candidatas a integracion

Las operaciones Runtime que son **candidatas** a mapearse a la trayectoria Core son aquellas cuya semantica es compatible con "ejecutar la trayectoria completa y observar el resultado en la etapa relevante":

- **`consumer-context`:** Candidata. Podria invocar `ejecutar()` y observar `resultado.consumo` y `resultado.contexto`. Requiere definir que valores usar para los campos no relevantes.
- **`authorization`:** Candidata parcial. Requiere resolver la incompatibilidad semantica entre los dos modelos de `AuthorizationRequest`.
- **`capabilities`:** Candidata parcial. Requiere definir como manejar la diferencia singular/plural.

Las demas operaciones (`workspace-context`, `license-context`, `provisioning`) podrian requerir endpoints Core separados o una reformulacion de como System las aborda. Esta es una **DECISION PENDIENTE**.

---

## 7. Modelo de Resultados

### 7.1 Tres niveles de resultado

| Nivel | Descripcion | Responsable | Ejemplo |
|-------|-------------|-------------|---------|
| Resultado de transporte | El intercambio HTTP se completo o no | Infraestructura de red | Timeout, conexion rechazada, 502, 503 |
| Resultado de validacion | El JSON es valido y conforme al contrato | Core HTTP Host | Campo obligatorio ausente, tipo incorrecto |
| Resultado de ejecucion | La trayectoria Core produjo determinaciones | Core L1 (modulos titulares) | `ExecutionResult` con sus determinaciones |

Estos tres niveles NO deben mezclarse:

- Un **timeout de transporte** NO es una determinacion Core. No debe representarse como `success: false` ni como `AuthorizationDecision.outcome = "denied"`. Es una incertidumbre: la peticion pudo haber sido procesada o no.
- Un **error de validacion** (HTTP 400) NO es una determinacion Core. Es un fallo en la construccion de la peticion.
- Una **determinacion desfavorable** (outcome `"denied"`, `"unknown"`, `"invalid"`, etc.) NO es un error. Es el resultado legitimo del modulo titular, con causa y referencia.

### 7.2 Determinaciones Core por etapa

Cada determinacion tiene su propio conjunto de outcomes. Ninguna se reduce a boolean.

| Etapa | Tipo determinacion | Outcomes favorables | Outcomes desfavorables |
|-------|-------------------|--------------------|-----------------------|
| Gateway | `AdmissionResult` | `"admitted"` | `"rejected"` |
| Consumer Registry | `ConsumerResolution` | `"resolved"` | `"unknown"`, `"unavailable"`, `"invalid"` |
| Identity | `IdentityAffirmation` | `"IDENTIFIED"` | `"UNKNOWN"`, `"INVALID"`, `"UNAVAILABLE"` |
| Context | `ContextResolution` | `"READY"` | `"INVALID"`, `"INCOMPLETE"`, `"INCONSISTENT"` |
| Authorization | `AuthorizationDecision` | `"authorized"` | `"denied"`, `"invalid"`, `"indeterminate"` |
| Capability | `CapabilityResolution` | `"resolved"` | `"unknown"`, `"unavailable"`, `"indeterminate"`, `"invalid"` |

### 7.3 Requisitos de preservacion

System DEBE preservar integra cada determinacion recibida de Core. En particular:

- NO convertir outcomes a `boolean`. Un `"indeterminate"` no es ni true ni false.
- NO descartar `causa`. Toda determinacion tiene causa (obligatoria en `AuthorizationDecision` y `CapabilityResolution`; contextual en las demas).
- NO descartar `referencia`. `AuthorizationDecision.referencia` y `CapabilityResolution.referencia` son obligatorias y necesarias para auditoria.
- NO descartar `detencion`. La etapa donde se detuvo la trayectoria es informacion critica de diagnostico.
- NO descartar `constancias` ni `comunicacion`. Son determinaciones transversales emitidas por Audit y Notification.

### 7.4 Lo que System hace con los resultados: DECISION PENDIENTE

Como traduce System las determinaciones Core a sus tipos Runtime actuales (`RuntimeResponse`, `ConsumerResolution`, `CapabilityResolution`, etc.) es una decision pendiente. Las opciones incluyen:

- (a) Crear nuevos tipos Runtime que reflejen fielmente las determinaciones Core.
- (b) Extender `RuntimeResponse` con un campo opcional para la determinacion completa.
- (c) Crear un modelo intermedio en `runtime-infrastructure`.

Ninguna esta aprobada.

---

## 8. Reglas de Seguridad

| Regla | Estado | Descripcion |
|-------|--------|-------------|
| System no autentica actores | PROPUESTA | La autenticacion ocurre en un gateway externo. System recibe una referencia opaca. No esta definido como. |
| System no autoriza operaciones | VERIFICADO en Core | La autorizacion es responsabilidad exclusiva de Core (`AuthorizationDecision`). |
| Core no confia en System | VERIFICADO en Core | Core re-valida todo. `referencia_identidad` es una referencia opaca; Core la resuelve. Fail-closed ante ausencia. |
| Referencias son opacas | VERIFICADO en Core | Todos los campos de `ExecutionRequest` son strings opacos. Core no impone formato. |
| Inmutabilidad de determinaciones | VERIFICADO en Core | Toda determinacion de Core es `@dataclass(frozen=True)`. |
| Bypass detection | VERIFICADO en Core | Consumer Registry requiere `AdmitedSolicitud` como prueba de admision. No se puede saltar Gateway. |
| Secretos no cruzan la frontera | PROPUESTA — no implementado | Tokens, credenciales y secretos no deben incluirse en `Solicitud.cuerpo`. Mecanismo de proteccion no definido. |

---

## 9. Reglas de Trazabilidad

### 9.1 Referencias existentes

| Referencia | Generador | Inmutable | Proposito | Estado |
|-----------|-----------|-----------|-----------|--------|
| `Solicitud.referencia` | Invocante | Si | Referencia opaca de la presentacion | Existente en Core |
| `ExecutionResult.referencia_ejecucion` | Core | Si | Referencia de la ejecucion | Existente en Core |
| `RuntimeRequest.requestId` | System | Si | Identifica la solicitud en System | Existente en System |
| `constancias[].evidencia.referencia` | Core (Audit) | Si | Vinculo con la ejecucion | Existente en Core |

### 9.2 Correlacion propuesta

**DECISION PENDIENTE:** Como se correlacionan las referencias de System (`requestId`) con las de Core (`referencia_ejecucion`).

**Opcion candidata:** Usar `RuntimeRequest.requestId` como `Solicitud.referencia`, de modo que `ExecutionResult.referencia_ejecucion` sea el mismo valor (o un derivado). No ha sido validada.

### 9.3 Idempotencia

**DECISION PENDIENTE.** Core no garantiza idempotencia por contrato. `CoreRuntimeContract.ejecutar()` no documenta comportamiento ante peticiones duplicadas. Implementar cache de idempotencia requiere:

- Definir la clave de duplicacion (referencia? hash del contenido?).
- Definir el TTL.
- Definir el comportamiento ante colision.
- Validar que Core produzca resultados deterministas para la misma entrada.

No se aprueba implementacion de cache de idempotencia en esta fase.

---

## 10. Identidad y Autenticacion

### 10.1 Decisiones pendientes

| Aspecto | Estado | Descripcion |
|---------|--------|-------------|
| Origen de `referencia_consumidor` | PENDIENTE | Que sistema produce este valor y como se acredita que es confiable. `RuntimeRequest.consumerId` existe como campo opcional, pero nada demuestra que un consumerId declarado por el llamante sea el consumidor real. |
| Origen de `referencia_identidad` | PENDIENTE | No existe en System. Quien la produce, como llega al adaptador, y que garantiza su autenticidad. |
| Relacion actor-servicio-consumidor | PENDIENTE | Un actor autenticado (humano), un servicio llamante (aplicacion L2), y un consumidor registrado (Core) son tres conceptos distintos. No esta definido como se relacionan. |
| Autenticacion servicio-a-servicio | PENDIENTE | Como se autentica System ante Core. Opciones (API key, mTLS, JWT) no evaluadas. |
| Proteccion de credenciales | PENDIENTE | Almacenamiento, rotacion, revocacion de las credenciales de autenticacion System↔Core. |
| API key ≠ identidad del actor | RESTRICCION | Una API key de servicio NO acredita la identidad del actor humano ni del consumidor. No usar `X-System-Auth` como prueba de identidad ante Core. |

### 10.2 Lo que NO se debe asumir

- Que `consumerId` en `RuntimeRequest` demuestra que el llamante es ese consumidor.
- Que una API key acredita al actor ante Core.
- Que `referencia_identidad` puede generarse automaticamente sin un origen confiable.
- Que System puede derivar la identidad del consumidor de la autenticacion del servicio.

---

## 11. Estado Real de Implementacion

### 11.1 Contratos existentes en Core (verificados)

| Componente | Ubicacion | Estado |
|-----------|-----------|--------|
| `Solicitud`, `AdmissionResult` | `core/gateway/contract.py` | Implementado, con tests |
| `ConsumerResolution`, `ResolvedConsumer` | `core/consumer_registry/contract.py` | Implementado, con tests |
| `IdentityAffirmation`, `IdentityReference` | `core/identity/contract.py` | Implementado, con tests |
| `ContextResolution`, `BuiltContext` | `core/context/contract.py` | Implementado, con tests |
| `AuthorizationDecision`, `AuthorizationRequest` | `core/authorization/contract.py` | Implementado, con tests |
| `CapabilityResolution`, `RegisteredCapability` | `core/capability/contract.py` | Implementado, con tests |
| `ExecutionRequest`, `ExecutionResult` | `core/integration/contract.py` | Implementado, con tests |
| `CoreRuntimeContract` | `core/integration/contract.py` | Protocolo definido |
| `AuditResolution`, `AuditEvidence` | `core/audit/contract.py` | Implementado, con tests |
| `NotificationResolution`, `Notification` | `core/notification/contract.py` | Implementado, con tests |
| `Workspace`, `WorkspaceMembership` | `core/workspace/contract.py` | Implementado, con tests |
| `License`, `LicenseRestriction` | `core/license/contract.py` | Implementado, con tests |
| `Organization` | `core/organization/contract.py` | Implementado, con tests |

### 11.2 Contratos existentes en System Runtime (verificados)

| Componente | Ubicacion | Estado |
|-----------|-----------|--------|
| `RuntimeRequest` | `runtime-contracts/src/runtime/RuntimeRequest.ts` | Implementado |
| `RuntimeResponse` | `runtime-contracts/src/runtime/RuntimeResponse.ts` | Implementado |
| `ContextEnvelope` | `runtime-contracts/src/runtime/ContextEnvelope.ts` | Implementado |
| `ConsumerResolution` | `runtime-contracts/src/resolution/ConsumerResolution.ts` | Implementado |
| `CapabilityResolution` | `runtime-contracts/src/resolution/CapabilityResolution.ts` | Implementado |
| `WorkspaceResolution` | `runtime-contracts/src/resolution/WorkspaceResolution.ts` | Implementado |
| `LicenseResolution` | `runtime-contracts/src/resolution/LicenseResolution.ts` | Implementado |
| `AuthorizationRequest`, `AuthorizationDecision` | `runtime-contracts/src/resolution/AuthorizationResolution.ts` | Implementado, **incompatible con Core** |
| `RuntimeApplicationOperation` | `runtime-application/src/di/RuntimeApplicationDependencies.ts` | Implementado |

### 11.3 Componentes simulados (stubs)

| Componente | Ubicacion | Evidencia |
|-----------|-----------|-----------|
| `ConsumerRegistryAdapter` | `runtime-infrastructure/src/adapters/consumer-registry/` | Metodos `throw new Error('Consumer Registry authority is not implemented')` |
| `WorkspaceAuthorityAdapter` | `runtime-infrastructure/src/adapters/workspace/` | Interface sin implementacion productiva |
| `CapabilityRegistryAdapter` | `runtime-infrastructure/src/adapters/capability/` | Interface sin implementacion productiva |
| `CoreAuthorizationAdapter` | `runtime-infrastructure/src/adapters/authorization/` | Es solo `type CoreAuthorizationAdapter = AuthorizationService` — alias de tipo, sin implementacion HTTP |
| `ProvisioningAuthorityAdapter` | `runtime-infrastructure/src/adapters/provisioning/` | Interface sin implementacion productiva |

Ninguno de estos componentes realiza comunicacion HTTP con Core. Son interfaces o stubs que definen el contrato de los futuros adaptadores.

### 11.4 Componentes no implementados

| Componente | Responsabilidad | Estado |
|-----------|----------------|--------|
| Core HTTP Host | Recibir JSON, deserializar a `ExecutionRequest`, invocar `ejecutar()`, serializar `ExecutionResult` a JSON | No existe |
| Core HTTP Client (en System) | Enviar JSON a Core Host, recibir respuesta, gestionar errores de transporte | No existe |
| Core Execution Adapter (en System) | Traducir operaciones System a `ExecutionRequest` JSON y traducir `ExecutionResult` JSON a tipos System | No existe |
| Traductor de determinaciones | Mapear las determinaciones Core a tipos Runtime preservando su riqueza | No existe |
| Mecanismo de autenticacion S2S | Autenticar System ante Core | No existe |
| Politica de reintentos | Definir cuando y como reintentar ante errores de transporte | No existe |

---

## 12. Decisiones Pendientes y Criterio de Salida

### 12.1 Matriz de decisiones

| # | Decision | Evidencia disponible | Riesgo de asumirla | Responsable | Bloquea |
|---|----------|--------------------|--------------------|-------------|---------|
| D1 | Origen confiable de `referencia_consumidor` | `RuntimeRequest.consumerId` existe como campo opcional. No hay validacion de que el llamante sea el consumidor declarado. | Asumir que el llamante es el consumidor sin verificacion permite suplantacion de identidad de consumidor. | Arquitectura | Implementacion de Core Execution Adapter |
| D2 | Origen confiable de `referencia_identidad` | No existe campo en System. `IdentityReference` en Core es un tipo separado con `referencia: str` y `habilitado: bool`. | Inventar una referencia de identidad sin origen confiable invalida toda la cadena de determinaciones posteriores (Identity, Context, Authorization, Capability). | Arquitectura + Seguridad | Implementacion de cualquier integracion con Core |
| D3 | Como determina System la `accion` para `ExecutionRequest` | No existe campo `accion` en `RuntimeRequest` ni en `RuntimeApplicationOperation`. Core's `AuthorizationRequest.accion` es `Optional[str]` opaco. | Enviar `accion: null` produce `INDETERMINATE` en Authorization. Inventar acciones sin registro gobernado en Core produce `DENIED` o `INDETERMINATE`. | Arquitectura | Integracion de autorizacion |
| D4 | Como mapear operaciones Runtime a `ejecutar()` | 6 operaciones Runtime (seccion 6.2). Solo `ejecutar()` como operacion Core. No todas las operaciones Runtime son compatibles con la trayectoria (seccion 6.3). | Asumir que toda operacion Runtime se mapea a `ejecutar()` puede producir ejecuciones sin sentido semantico (workspace, license, provisioning no tienen etapa en la trayectoria). | Arquitectura | Diseno del Core Execution Adapter |
| D5 | Autenticacion servicio-a-servicio | No hay implementacion. Opciones: API key, mTLS, JWT. | Sin autenticacion, cualquier servicio con acceso de red puede invocar Core. API key sin rotacion es una vulnerabilidad. | Seguridad + Infraestructura | Despliegue productivo |
| D6 | Endpoint HTTP: unificado o por operacion | Core expone `ejecutar()` como operacion unica. `ExecutionRequest` lo porta todo. | Endpoint unificado es consistente con el modelo de Core. Endpoints separados requieren fragmentar la trayectoria, que Core no soporta. | Arquitectura | Diseno del Core HTTP Host |
| D7 | Politica de reintentos ante errores de transporte | No hay politica definida. Un timeout no garantiza que la peticion no fue procesada. | Reintentar una peticion que ya fue procesada puede producir efectos duplicados si Core no es idempotente. | Arquitectura + Operaciones | Produccion |
| D8 | Que hace System con `constancias` y `comunicacion` | No hay tipos Runtime para Audit ni Notification. | Descartar las constancias pierde trazabilidad auditada. Almacenarlas requiere definir un modelo de persistencia. | Arquitectura | Observabilidad |
| D9 | Como preservar las determinaciones en tipos Runtime | `RuntimeResponse.success: boolean` pierde toda la riqueza. Las opciones son crear nuevos tipos, extender los existentes, o crear un modelo intermedio. | Usar `success: boolean` como unico resultado propaga degradacion a SDK, portal, y consumidores L2. | Arquitectura | Diseno del traductor de determinaciones |
| D10 | Traduccion de vocabularios de estado | Core usa `ConsumerState.HABILITADO/NO_HABILITADO`. System usa `active/inactive/pending/deprecated`. No existe tabla de traduccion aprobada. | Traduccion incorrecta produce resoluciones falsas. Traduccion parcial pierde estados. | Arquitectura | Implementacion del consumidor adapter |
| D11 | Singular vs plural en capacidades | `ExecutionRequest.capacidad` es `Optional[str]` (singular). `RuntimeApplicationOperation` `capabilities` usa `capabilityIds: string[]` (plural). | Enviar solo `capabilityIds[0]` descarta las demas sin politica. Invocar `ejecutar()` N veces tiene costo de N trayectorias completas. | Arquitectura | Implementacion del capability adapter |

### 12.2 Criterio de salida

Este documento NO autoriza la implementacion del contrato de integracion. Para avanzar a implementacion se requiere:

1. **Aprobacion de las decisiones D1–D11** con evidencia documentada.
2. **Acuerdo sobre el modelo de preservacion de determinaciones** (D9) — bloquea todo el diseno del lado System.
3. **Acuerdo sobre autenticacion S2S** (D5) — bloquea el despliegue.
4. **Acuerdo sobre el mapeo operaciones Runtime ↔ trayectoria Core** (D4) — bloquea el diseno del adaptador.
5. **Validacion de los ejemplos JSON** (secciones 5.4–5.6) contra un prototipo de serializacion en Python.

---

*Este documento es una propuesta de diseno. No ha sido aprobado. No modifica ningun contrato existente. No autoriza implementacion. Toda decision marcada PENDIENTE requiere aprobacion explicita.*
