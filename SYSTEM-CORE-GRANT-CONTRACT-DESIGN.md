# System Core Grant Contract Design

## 1. Resumen ejecutivo

Este documento define el diseño conceptual de `ExecutionGrant`, el permiso firmado que System Core emite después de resolver Identity, Organization, Workspace, License, Capability y Authorization. Runtime recibe el grant, verifica su origen e integridad y ejecuta exactamente la acción y el contexto indicados. Runtime Bridge lo transporta opacamente.

No existe actualmente un contrato de grant, firma, emisor ni verificador. Los contratos actuales representan requests, context, identity, capability y decisiones/estados, pero no vinculan una decisión ALLOW autenticada a un request concreto. Este documento es diseño solamente: no se implementó código ni se cambiaron los paquetes auditados.

## 2. Principios

1. **Una autoridad decisora:** System Core emite la única decisión de autorización para cada request.
2. **Un grant equivale a ALLOW acotado:** no se emite grant para DENY, UNKNOWN, resolución incompleta o licencia/capability no válida.
3. **Vinculación exacta:** el grant cubre un request, principal, organización, workspace, consumer, capability, acción y audiencia Runtime específicos.
4. **Verificación separada de autorización:** Runtime comprueba firma, validez temporal, audiencia, binding y replay. No vuelve a aplicar políticas ni toma otra decisión de permiso.
5. **Transporte neutral:** Runtime Bridge no modifica, amplía ni interpreta los permisos contenidos en el grant.
6. **Fail closed:** campo requerido ausente, referencia inconsistente, versión no soportada, firma inválida o grant expirado implica rechazo sin ejecución.
7. **Sin defaults de seguridad:** no se derivan identity, workspace, license ni context a partir del consumer o de valores `default`.
8. **Menor privilegio y duración:** cada grant autoriza una acción/capability, en un scope y audiencia, por una ventana corta.
9. **Evidencia:** Core registra decisión y emisión; Runtime registra verificación y resultado, correlacionados por `request_id` y `grant_id`.

## 3. Auditoría de contratos existentes

| Área | Contrato/implementación encontrada | Límite actual frente a ExecutionGrant |
|---|---|---|
| Request | `RuntimeRequest` TypeScript/Python y `runtime-request.schema.json` | Incluye versión, request, consumer, identity reference, capability, action, payload y timestamp. No incluye organization/workspace/license/context/grant firmado. |
| Response | `RuntimeResponse` TypeScript/Python y schema | Incluye execution ID, success/state y campos opcionales de identity/context/authorization/capability/audit/notification. No es credencial de autorización. |
| Capability | `RuntimeCapability` referencia, estado y `allowed`; `ConsumerUniversal.capabilities` declara capacidades | La declaración del consumer no prueba entitlement ni autorización. No se encontró grant que la haga ejecutable. |
| Authorization | `RuntimeAuthorization` contiene decision/scopes/roles/enforced; `AuthorizationEngine` TypeScript y `AuthorizationRuntime` Python emiten decisiones | No hay firma ni binding de esa decisión a Runtime. Existen dos motores con semánticas distintas. |
| Runtime execution | `RuntimeExecution` contiene execution reference/stage/status | Describe ejecución/resultado, no permiso previo. |
| Consumer identity | `ConsumerIdentity` y `ConsumerUniversal`; `RuntimeRequest.identity_reference` | Consumer (aplicación L2) e identidad (principal) son conceptos distintos. El mapper actual deriva identity reference del consumer ID. |
| Context | `RuntimeContext` contiene tenant/workspace/organization/vertical/environment; `SystemContext` y modelos de Context Engine | Son referencias/contexto estructural. No tienen firma/grant ni prueban provisioning. |
| Bridge | `BridgeRequest` requiere contract version, request ID, execution reference y payload; `BridgeResponse` devuelve success/state/error | No tiene grant/issuer/firma/audience. `HTTPTransport` convierte el body al sobre mínimo. |
| Transport security | `ProductionHTTPTransport` verifica versión, rate limit, tamaño, JSON y TLS cuando se habilita | No valida una firma de autorización ni es una autoridad de permisos. `X-Contract-Version` solo identifica el contrato. |
| Public contracts | `packages/contracts` define Consumer/Context/Capability/Workspace conceptuales; `types/identity.ts` tiene fragmentos y marcadores textuales | No constituyen un contrato de grant ejecutable. |

## 4. Contrato conceptual `ExecutionGrant`

### Estructura propuesta

```text
ExecutionGrant {
  contract_version: "1.0.0"
  grant_id: string
  request_id: string
  issuer: "system_core"
  issued_by: string
  audience: string
  identity_reference: string
  organization_reference: string
  workspace_reference: string
  consumer_reference: string
  capability_reference: string
  action: string
  license_reference: string
  context_reference: string
  decision: "ALLOW"
  policy_version: string
  issued_at: string
  expires_at: string
  key_id: string
  signature_algorithm: string
  signature: string
}
```

`signature` cubre una representación canónica/versionada de todos los claims anteriores excepto el propio valor de firma; el encabezado protegido de firma incluye como mínimo `contract_version`, `key_id` y `signature_algorithm`. El perfil criptográfico concreto y el formato wire (envelope firmado estándar o equivalente aprobado) se deben revisar antes de implementar; no se debe inventar criptografía propia.

`decision: ALLOW` es explícito para inspección y auditoría. La mera existencia del objeto no basta: Runtime solo acepta un grant cuya firma y validaciones pasen. Core nunca emite un grant con DENY/UNKNOWN.

### Campo, propósito, origen, generador, consumidor y validación

| Campo | Propósito / origen | Quién genera | Quién consume | Validación requerida |
|---|---|---|---|---|
| `contract_version` | Versión wire del grant | Core Grant Issuer | Core, Bridge opaco, Runtime verifier | Versión soportada exacta; forma parte de los bytes firmados; no inferir versión ausente |
| `grant_id` | Identificador único del permiso, clave de revocación/replay | Core Grant Issuer | Runtime, Audit, Core revocation store | No vacío, único, no reutilizable; marcar consumo/idempotencia según política |
| `request_id` | Correlaciona grant con request original | System Entry/Core | Bridge y Runtime | Coincidir exactamente con request recibido y evidencia auditada |
| `issuer` | Dominio lógico de autoridad System Core | Core Grant Issuer | Runtime verifier | Igual a una autoridad confiable configurada, no aceptar issuer aportado por vertical |
| `issued_by` | Identifica la instancia/servicio Core que tomó la decisión | Core identity/service registry | Audit y Runtime | Servicio autenticado y habilitado para emitir grants; incluir en firma |
| `audience` | Evita que un grant para otro servicio/runtime se reutilice | Core, según destino autorizado | Runtime verifier | Coincidir con el Runtime destinatario configurado |
| `identity_reference` | Principal autenticado que solicita la acción | Core Identity Provider/Resolver | Runtime para binding/audit, no para reautenticar política | Debe provenir de resolución Core; no derivar de consumer ID; dentro de la decisión auditada |
| `organization_reference` | Scope organizacional de la ejecución | Core Organization Resolver | Runtime para binding/isolation | Existir, estar activo y coincidir con request/context autorizados |
| `workspace_reference` | Scope workspace dentro de organization | Core Workspace Resolver | Runtime para binding/isolation | Pertenecer a organization del mismo grant/request; estado vigente |
| `consumer_reference` | Aplicación/consumer L2 que presenta la solicitud | Consumer Registry Core | Runtime para identificar caller lógico | Consumer registrado/habilitado y coincide con canal/request autenticado |
| `capability_reference` | Operación Core resuelta y licenciada | Core Capability Catalog | Runtime dispatcher | Existe/está disponible; coincidir con request y grant; no aceptar cambios en tránsito |
| `action` | Acción concreta amparada | Request normalizado y Core policy | Runtime executor | Coincidir con action autorizada; no tratar como texto libre de mayor privilegio |
| `license_reference` | Entitlement usado en la evaluación | Core License/Entitlement Provider | Runtime para auditoría; Core decide vigencia | Licencia activa/elegible al emitir; referenciar evaluación auditada; Runtime no reevalúa planes |
| `context_reference` | Snapshot/contexto resuelto que funda la decisión | Core Context/Workspace Resolver | Runtime para correlación/aislamiento | Referencia a snapshot inmutable/versionado asociado a los mismos identity/org/workspace |
| `decision` | Resultado único | Core Authorization Authority | Runtime verifier | Debe ser exactamente `ALLOW`; grants con otros resultados son inválidos |
| `policy_version` | Reproducibilidad de la decisión | Core Policy Registry/Engine | Audit/Core; Runtime puede registrar | Versión conocida por Core; va firmada, no es una orden para recalcular en Runtime |
| `issued_at` | Inicio de vigencia | Reloj confiable Core | Runtime verifier | Timestamp UTC válido; tolerancia de reloj limitada y documentada |
| `expires_at` | Fin de vigencia corto | Core Grant Issuer | Runtime verifier | Posterior a issued_at, dentro de TTL máximo; expirar implica no ejecutar |
| `key_id` | Selecciona clave pública verificada para issuer | Core Key Management | Runtime trust store | Key ID conocido/activo; no aceptar clave incluida por el request |
| `signature_algorithm` | Perfil de firma aprobado | Core Key Management | Runtime verifier | Allowlist local; no confiar en algoritmo elegido por el caller; rechazar `none`/desconocidos |
| `signature` | Prueba criptográfica de origen e integridad de claims | Core Signer con clave privada protegida | Runtime verifier con clave pública confiable | Verificar sobre bytes canónicos y versión; fallo siempre cierra el dispatch |

### Binding con el request

Runtime compara el grant con los datos de ejecución para `request_id`, consumer, organization, workspace, capability, action, context reference y audience. El payload también debe quedar cubierto por la firma o por un digest firmado del payload; de lo contrario, un intermediario podría sustituir el contenido bajo una acción válida. Recomendación: incluir `payload_digest` en el grant, calculado por Core sobre la codificación canónica del payload, o firmar un envelope que contenga request y grant íntegros.

Para reintentos, el par `grant_id`/`request_id` se trata idempotentemente: la misma solicitud puede devolver el resultado previo, no ejecutarse una segunda vez sin autorización Core. Un request distinto con el mismo grant se rechaza.

## 5. Flujo de autorización

```text
User Request
  ↓
Identity Resolution
  ↓
Organization Resolution
  ↓
Workspace Resolution
  ↓
License Evaluation
  ↓
Capability Resolution
  ↓
Authorization Engine (único decisor Core)
  ↓
ExecutionGrant emitido y firmado solo si ALLOW
  ↓
Runtime Bridge (transporte opaco)
  ↓
System Runtime (verifica grant; no reautoriza)
  ↓
Execution Result + correlación/audit
```

Core detiene el flujo si una resolución falla, la licencia no cubre la capability, la capability no existe o Authorization deniega/queda indeterminada. No se despacha al Bridge antes de emitir un grant íntegro.

## 6. Responsabilidades por capa

| Capa | Puede hacer | No puede hacer |
|---|---|---|
| System Core / Identity, Registry, Licensing, Capability y Authorization | Resolver y gobernar fuentes; emitir/revocar grants; definir capabilities; validar licencias; auditar decisión | Delegar la decisión final a una vertical o emitir grants incompletos/no vinculados |
| Core Grant Issuer/Signer | Firmar claims ALLOW con clave protegida y TTL/audience definidos | Firmar datos escogidos por la vertical sin evaluación Core |
| Runtime Bridge | Transportar request+grant y response, verificar protocolo/versión/transporte | Decidir permisos, cambiar claims, transformar DENY en ALLOW o emitir grants |
| System Runtime Python | Verificar firma, issuer/audience, expiración, binding/replay; ejecutar; registrar outcome y responder | Recalcular Authorization/Licensing, crear identidades, asignar licencias/capabilities o editar grant |
| Verticales | Presentar requests neutrales, consumir capabilities autorizadas y ejecutar lógica propia tras respuesta | Emitir grants globales, crear identidad Core, alterar scope/licencia, falsificar claims o evitar Core |
| System AI | Comprender y asistir; presentar propuestas/requests a System Core | Autenticar, autorizar, firmar grants, asignar licencias o ejecutar fuera de un grant |

## 7. Seguridad

- **Firma:** firma asimétrica con clave privada custodiada por Core; Runtime dispone solo de claves públicas configuradas por trust, no recibidas dentro del request. No compartir la clave privada con Runtime/Bridge/verticales.
- **Contenido firmado:** versión, issuer/issued_by, audience, request/grant IDs, identity/org/workspace/consumer, capability/action, license/context refs, decision, policy version, timestamps, nonce/ID anti-replay y digest del payload.
- **Canonicalización:** usar envelope/protocolo criptográfico estándar aprobado, versión de serialización inequívoca y orden/encoding determinista. Rechazar claims duplicados, campos críticos desconocidos, firma inválida o algoritmo no permitido.
- **TTL y reloj:** grants de vida corta; UTC y tolerancia de reloj limitada. Runtime no ejecuta después de `expires_at`.
- **Replay:** grant de una ejecución con `grant_id` único; store de consumo/idempotencia de Runtime y binding a `request_id`. La política de reintento debe devolver resultado previo o solicitar nuevo grant.
- **Revocación:** Core revoca en su ledger. Runtime consulta un estado/epoch de revocación confiable o aplica TTL corto con mecanismo acordado; la consulta solo valida revocación, no recalcula Authorization.
- **Key rotation:** `key_id`, claves actuales/retiradas con período de solapamiento, revocación por compromiso, audit de emisión/verificación. Versiones fuera de ventana fallan cerrado.
- **Minimización:** refs opacas, no tokens de usuario, email, claims innecesarios ni datos verticales dentro del grant. Payload queda firmado o su digest se firma.
- **Bridge:** rate limit, TLS, versión y tamaño protegen transporte; no reemplazan firma del grant, autenticación de servicio ni validación Runtime.

## 8. Doble autorización

### Estado encontrado

- TypeScript `AuthorizationEngine` produce `allowed/denied` basado en registro local, presencia de context/identity y capability declarada.
- Python `AuthorizationRuntime` produce determinaciones gobernadas sobre un contexto READY y reglas de acción.
- Runtime `CoreRuntime.ejecutar()` llama a `AuthorizationRuntime.autorizar()` como etapa del mismo flujo.
- Ninguno emite actualmente `ExecutionGrant` firmado; Bridge no valida ninguno.

### Propuesta única

- **Autoridad:** la autorización Core de TypeScript, elevada al pipeline de System Core que integra Identity/Organization/Workspace/License/Capability y conserva una sola salida de decisión. El `AuthorizationEngine` actual es el punto de partida, no una implementación ya suficiente para producción.
- **Python `AuthorizationRuntime`:** no debe ejecutar una segunda decisión para requests que ya llevan grant. Debe salir de esa ruta; no se debe renombrar como verificador ni convertir su outcome en “grant valid”.
- **Validador:** un componente técnico nuevo de verificación de firma/binding/expiración en System Runtime valida el grant, pero no produce `ALLOW`/`DENY` de negocio. Su salida es “grant íntegro/aplicable” o “inválido/rechazado por seguridad”.
- **Transición:** mientras `CoreRuntime` siga invocando `AuthorizationRuntime`, no se declara cerrada la autoridad única. Se debe escoger una sola ruta de ejecución y probar que el Runtime no vuelve a llamar al motor de política antes de emitir grants reales.

## 9. Versionamiento

- `contract_version` del grant es independiente de la versión de `RuntimeRequest`/Bridge. Todo grant firmado incluye su versión.
- **MAJOR:** cambio incompatible, semántica de claims, algoritmo/envelope, scope o validaciones requeridas.
- **MINOR:** claims opcionales aditivos que receptores antiguos puedan ignorar sin reducir controles. Campo crítico nuevo requiere versión mayor o indicador de criticality que el receptor viejo rechace.
- **PATCH:** correcciones documentales o de schema que no cambian los bytes/semántica de verificación.
- El verifier mantiene una allowlist explícita de versiones y perfiles de firma. No fallback a “latest”, no defaults silenciosos para claims de autoridad y no downgrade si la versión/grant no se soporta.
- En migración, Core emite grant según capacidades anunciadas por el Runtime destinatario; Runtime acepta vN y vN+1 durante una ventana acotada, ambos con validación estricta y policy equivalente. Retirar vN requiere vencimiento/revocación de grants restantes y métricas de uso.
- Contract tests TS/Python comparan canonical bytes, claims obligatorios, firma, expiración, audiencias, rechazo de versiones y errores de binding antes de activar una versión.

## 10. Riesgos

- Dos motores de autorización contradictorios dejan una ruta de bypass o denegación no reproducible.
- Grant válido reutilizado con otro payload, workspace, action, consumer o Runtime por binding incompleto.
- Robo/uso de clave Core permite grants falsos; requiere custodia, rotación y revocación.
- Licencia, workspace o identity revocados después de emisión dejan un grant activo; requiere TTL y política de revocación.
- Clock skew acepta grants caducados o rechaza grants válidos.
- `X-Contract-Version`, TLS, `RuntimeAuthorization.enforced` o response `success=true` pueden confundirse con evidencia criptográfica.
- Bridge/Runtime pueden descartar claims porque BridgeRequest actual solo modela IDs y payload; el envelope debe conservarse sin reinterpretación.
- Actual `AuthorizationEngine` tiene reglas mínimas; un grant firmado vuelve ejecutable la decisión, así que no debe conectarse antes de integrar resoluciones y policy real.
- Payload y `context_reference` pueden exponer o mezclar datos de tenants si no se ligan al grant.
- Incompatibilidad de versión y despliegues desfasados pueden generar grants que un Runtime no entiende; el comportamiento debe ser fail-closed.

## 11. Próximos pasos

1. Aprobar la autoridad propuesta y retirar la doble decisión Python del camino de ejecución con grant.
2. Acordar el perfil de firma/canonicalización, trust store, key management, audiencia, TTL, payload binding y anti-replay.
3. Resolver bloqueos previos de Identity Provider, Organization/Workspace provisioning y License Provisioning.
4. Revisar el contrato `ExecutionGrant` y su tabla campo-origen-validación con responsables Core/Runtime.
5. Después de aprobar diseño, implementar contrato y validación en test vectors; luego signer Core y verifier Runtime.
6. Conectar Core Pipeline→Grant Issuer→Bridge→Runtime y validar rechazos positivos/negativos antes de cualquier certificación.

## Bloqueos pendientes

- No existe grant/schema/signature/key management ni runtime verifier.
- No existe fuente real conectada de Identity/Organization/Workspace ni provisioning persistente de License.
- Falta aprobación del perfil criptográfico, TTL, política de revocación, replay e idempotencia.
- El Bridge transporta un BridgeRequest mínimo; su contrato debe poder transportar el grant completo sin decisión.
- El `CoreRuntime` Python todavía llama a su AuthorizationRuntime y debe salir de la ruta antes de que el modelo de autoridad única sea efectivo.
- El TypeScript AuthorizationEngine actual aún no decide sobre identity/org/workspace/license/capability resueltos.

## Decisiones propuestas

1. System Core es el único emisor de ExecutionGrant y de la decisión ALLOW.
2. TypeScript AuthorizationEngine es la autoridad de política propuesta; debe evolucionar antes de producción.
3. Python AuthorizationRuntime no vuelve a decidir en una ruta con grant; System Runtime solo verifica autenticidad/binding y ejecuta.
4. Runtime Bridge transporta un envelope firmado sin interpretar permisos.
5. Toda resolución o validación fallida detiene la cadena antes de Runtime.

No se modificaron código, Runtime Bridge, System Runtime, Universal Adapter, consumidores ni certificaciones. No hubo commits ni pushes.
