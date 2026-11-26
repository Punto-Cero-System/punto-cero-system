# SYSTEM CAPABILITY GOVERNANCE CONTRACT v1.0

**Estado:** Contrato arquitectónico conceptual. No define APIs, tablas ni implementación de autorización.
**Owner:** System / System Core L1
**Versión del contrato:** 1.0

## 1. Propósito

Capability Governance define cómo System reconoce, clasifica, versiona y aprueba las capacidades funcionales/técnicas que consumers pueden solicitar. Su propósito es mantener un catálogo coherente, evitar capacidades duplicadas o ambiguas y asegurar que la solicitud de una capability siempre quede sujeta a la autorización de System Core L1.

Una capability describe una operación que una aplicación o servicio puede soportar o solicitar. No es por sí misma permiso de un usuario, derecho comercial de una organización, licencia ni decisión de acceso.

Este contrato documenta el modelo objetivo. No certifica que el catálogo, sus revisiones o la autorización estén implementados u operativos.

## 2. Posición dentro de la arquitectura

```text
System Core L1
      |
      v
Capability Governance
      |
      v
Consumer Registry
      |
      v
Universal Adapter Layer
      |
      +----------------+----------------+----------------+
      |                |                |                |
      v                v                v                v
    Legal            Medical          Business        System AI
```

Capability Governance pertenece al dominio System/Core y define el catálogo, semántica, owner, estado, versión y aprobación de capabilities. Consumer Registry mantiene la declaración aprobada de qué capabilities puede solicitar cada consumer. Universal Adapter media solicitudes usando contratos y contexto permitidos. Core Authorization sigue siendo la autoridad decisora para cada operación.

Universal Access Layer gestiona el acceso del usuario —identidad, sesión y solicitud de autorización a Core—; no administra el catálogo de capabilities. El Adapter traduce/transporta capacidades autorizadas; no crea ni aprueba capabilities y no decide permisos.

## 3. Definición de Capability

Una **capability** es una capacidad funcional/técnica reconocida y gobernada por System que describe una operación que un consumer puede ofrecer, soportar o solicitar bajo un contrato definido.

Ejemplos:

- `legal.case.manage`
- `medical.appointment.manage`
- `business.customer.manage`
- `ai.workflow.suggest`

Una capability **no representa**:

- un usuario, identidad humana, rol o membresía;
- una licencia o entitlement comercial;
- un permiso final para que una persona ejecute la operación;
- una decisión `ALLOW`;
- una autorización implícita para leer o modificar todos los datos asociados a un dominio.

Una capability indica qué tipo de operación es posible dentro de una integración aprobada. Core Authorization determina si el principal específico puede usarla en el contexto, workspace, recurso, acción y propósito concretos.

## 4. Diferencia Capability vs Permission vs Entitlement

| Concepto | Responde a | Ejemplo | Autoridad |
|---|---|---|---|
| **Capability** | ¿Qué operación técnica puede soportar o solicitar una aplicación/servicio? | `legal.case.manage` está declarada y aprobada para `legal-web`. | Catálogo gobernado por System; proposal de dominio puede venir de un consumer. |
| **Permission** | ¿Qué puede hacer este principal dentro de este contexto y sobre qué recurso/acción? | Una abogada puede editar expedientes del workspace X. | System Core Authorization decide según política y evidencia. |
| **Entitlement** | ¿Qué función o alcance tiene contratado/habilitado una organización o workspace? | La organización tiene Legal Pro y entitlement de gestión de casos en el workspace X. | System Core gobierna el entitlement y su relación con licencia/workspace. |

Ejemplo combinado:

- La empresa tiene una licencia **Legal Pro** y el entitlement correspondiente habilita la gestión de casos en su workspace.
- El usuario abogado tiene membresía y permiso para editar los casos permitidos en ese workspace.
- El consumer `legal-web` declara la capability `legal.case.manage` como operación que su integración puede solicitar.
- Core evalúa la solicitud concreta y puede responder `ALLOW` o `DENY`. Ninguna de las tres condiciones aisladas concede acceso: la capability declarada no da permiso al usuario; la licencia no reemplaza la autorización; y el rol no habilita una capability no aprobada.

## 5. Modelo conceptual de Capability

El catálogo puede representar conceptualmente los siguientes atributos:

| Atributo | Significado |
|---|---|
| `capability_id` | Referencia estable de catálogo para la capability. |
| `name` | Nombre semántico canónico y legible, por ejemplo `legal.case.manage`. |
| `domain` | Dominio funcional propietario/proponente, por ejemplo `legal`, `medical`, `business`, `system` o `ai`. |
| `owner` | Owner responsable de la semántica y del ciclo de vida; las capabilities globales pertenecen a System. |
| `version` | Versión de la definición/contrato de la capability, separada de la versión de la aplicación consumer. |
| `status` | Estado gobernado, como propuesta, aprobada, activa, deprecada, suspendida o retirada. |
| `risk_level` | Clasificación de riesgo que orienta controles, revisión y evidencia requeridos; no constituye una decisión de autorización. |

Este modelo es conceptual: no define un esquema de almacenamiento, tipos de código, API ni catálogo completo de valores. Los criterios de clasificación y el proceso de cambio requieren aprobación System.

## 6. Capability Ownership

### System Core L1

- Es la autoridad final del catálogo, nomenclatura, clasificación, versionamiento, aprobación, activación, suspensión y retiro.
- Define capabilities globales de plataforma y puede aprobar capabilities propuestas por owners de dominio.
- Establece requisitos de autorización, contexto, auditoría y riesgo aplicables a las capabilities.
- Ningún consumer o vertical puede registrar, activar o modificar por cuenta propia una capability global.
- Capabilities críticas requieren revisión y aprobación explícita de gobernanza System antes de estar disponibles.

### Verticales

Legal, Medical y Business son owners proponentes de sus capacidades de dominio. Pueden describir necesidad, semántica, operación, datos/contexto requerido, impactos, riesgo y compatibilidad. System revisa y decide si la propuesta se incorpora al catálogo y bajo qué contrato, scopes y políticas.

Ejemplos de propuestas de dominio:

```text
Legal:
- legal.case.read
- legal.case.manage
- legal.document.sign

Medical:
- medical.patient.read
- medical.appointment.manage

Business:
- business.customer.manage
- business.inventory.manage
```

La propiedad de dominio no transfiere a la vertical la autoridad para definir capacidades universales, modificar políticas globales o conceder permisos. Los permisos internos del dominio pueden restringir la operación adicionalmente, nunca ampliar una autorización Core.

### System AI

System AI puede proponer o declarar capacidades propias de inteligencia, por ejemplo:

```text
ai.context.read
ai.reasoning.execute
ai.workflow.suggest
```

Estas capabilities requieren aprobación System, registro del consumer correspondiente y autorización de Core para cada principal, contexto, propósito y acción. No implican acceso libre a datos verticales, privilegios globales ni permiso para ejecutar acciones derivadas.

## 7. Relación Capability ↔ Consumer Registry

Consumer Registry declara qué capabilities técnicas aprobadas puede solicitar o soportar cada aplicación. Por ejemplo:

```text
legal-web

Capabilities aprobadas para solicitar:
- legal.workspace.access
- legal.case.manage
```

El Registry responde: **“¿Qué capabilities puede solicitar esta aplicación registrada bajo su integración y contrato?”** No responde: **“¿Qué puede hacer cada usuario de esta aplicación?”**

- Un consumer no puede autoaprobar, inventar o cambiar el estado global de una capability.
- La presencia de una capability en el catálogo o en `allowed_capabilities` no otorga acceso a usuarios.
- La ausencia de una capability aprobada impide que el Adapter procese una solicitud de esa capability para ese consumer.
- La inclusión de una capability aprobada es una condición técnica de integración, no una condición suficiente para `ALLOW`.
- La capacidad declarada por una aplicación debe estar acotada al catálogo, versión, consumer y entorno aprobados.

Consumer Registry mantiene el vínculo gobernado entre consumer, adapter, contrato y capabilities permitidas. Core Authorization resuelve la decisión de usuario/contexto; ambas responsabilidades no se deben mezclar.

## 8. Relación Capability ↔ Authorization

El flujo de decisión conceptual es:

```text
Principal solicita una acción sobre un recurso
      |
      v
Core valida identity y session
      |
      v
Core resuelve workspace y membership
      |
      v
Core verifica licencia y entitlement vigentes
      |
      v
Core verifica consumer, capability y contrato aprobados
      |
      v
Core evalúa policy, acción, scopes y evidencia aplicable
      |
      v
ALLOW / DENY
```

La evaluación depende de la solicitud concreta y de los datos/políticas definidos por Core. La existencia de una capability solo identifica la operación que se solicita. Una licencia/entitlement habilita alcance comercial, pero no sustituye membresía, permiso ni política. Un rol puede contribuir evidencia para una policy, pero no equivale por sí mismo a permiso universal.

System Core L1 emite la decisión final. En falta de evidencia, policy explícita, entitlement válido o capacidad registrada para el consumer, el resultado es denegación. Consumer Registry y Universal Adapter no pueden convertir `DENY` en `ALLOW`.

## 9. Relación con Universal Adapter

Universal Adapter:

- recibe una solicitud identificada por consumer, capability, acción y contrato;
- verifica que consumer y capability estén aprobados para esa integración;
- transporta o traduce solo el contexto/evidencia que Core autorizó y vinculó a esa solicitud;
- preserva versión, scope, expiración, identidad de consumer y correlación;
- rechaza capability desconocida/no aprobada, contrato incompatible o evidencia ausente, expirada o no coincidente.

Universal Adapter **no crea capabilities, cambia su semántica, evalúa policy humana ni modifica una decisión de autorización**. La validación de contrato y bindings por Adapter es una comprobación de integridad de integración, no una autorización paralela.

## 10. Relación con System AI

System AI es un consumer gobernado por System. Puede recibir:

- contexto permitido y minimizado para un principal, propósito y scope autorizados;
- capabilities aprobadas y asignadas a su integración;
- contratos versionados y eventos cuyo acceso haya autorizado Core.

System AI **no recibe**:

- acceso directo a bases de datos de Legal, Medical o Business;
- privilegios globales por ser una herramienta o agente de IA;
- bypass de Core Authorization o Universal Adapter;
- derecho a inferir o autoasignarse capabilities desde prompts, resultados de modelo o identidad del usuario.

Toda operación iniciada o sugerida por System AI debe evaluarse bajo la identidad/principal aplicable, la policy de Core y los límites de contexto y propósito. Si una acción requiere confirmación humana, esta condición debe estar expresada en el contrato/policy correspondiente.

## 11. Versionamiento

Cada capability tiene una referencia semántica y una versión de su definición/contrato. La versión de la aplicación consumer, la versión del adapter y la versión de capability son dimensiones distintas.

Ejemplo conceptual:

```text
name: legal.case.manage
versions:
- v1
- v2
```

La notación `legal.case.manage.v1` o `legal.case.manage.v2` puede usarse como representación de una versión cuando el catálogo la adopte, pero el formato canónico de nombre/versionado queda pendiente de decisión System.

Reglas:

- Cambios compatibles conservan la semántica de autorización, el alcance de datos y el comportamiento observable del contrato previo.
- Cambios en significado, acción, scopes, payload permitido o requisitos de autorización se tratan como incompatibles y requieren nueva versión mayor.
- Una capability deprecada no se elimina silenciosamente: se documentan reemplazo, consumidores afectados, periodo de coexistencia y fecha de retiro.
- Los consumers deben declarar qué versiones implementan; Registry permite solo combinaciones aprobadas.
- Migrar una integración de versión no habilita automáticamente permisos nuevos ni amplía entitlements.
- Versiones desconocidas, retiradas o no aprobadas se rechazan explícitamente; no hay downgrade automático a una versión más permisiva.

## 12. Seguridad y gobernanza

Capability Governance debe prevenir:

- capabilities duplicadas, ambiguas o con semántica contradictoria;
- permisos ocultos implícitos en nombres o declaraciones de capabilities;
- acceso lateral entre verticales;
- privilegios de consumer o System AI no atribuibles ni auditados;
- confusión entre identidad de aplicación, identidad humana, capability, entitlement y permission.

Controles conceptuales:

- El catálogo canónico y sus cambios pertenecen a System.
- Propuestas de verticales incluyen propósito, owner, consumidor, acciones, contexto/datos requeridos, riesgo, scopes, policy aplicable y compatibilidad.
- La criticidad guía controles y aprobación; nunca constituye por sí misma una concesión de permiso.
- El Consumer Registry vincula capabilities aprobadas a consumers y contratos; no altera decisiones de acceso.
- Core Authorization decide cada solicitud y falla cerrado ante datos incompletos o ausencia de una regla aplicable.
- Universal Adapter no procesa capacidades fuera del contrato aprobado ni amplía el contexto autorizado.
- Consumers pueden aplicar restricciones adicionales de dominio, pero no reemplazar o debilitar la autorización global de Core.
- Las altas, cambios, aprobaciones, suspensiones, deprecaciones y retiros dejan trazabilidad bajo la política de auditoría System.
- System AI utiliza capabilities explícitas con contexto mínimo y no consulta directamente stores verticales.

## 13. Flujo conceptual completo

Ejemplo: un usuario autorizado entra a Legal y solicita gestionar un caso.

1. Universal Access Layer autentica al usuario y establece la sesión; no administra el catálogo de capabilities.
2. System Core L1 resuelve la identidad canónica y el contexto del usuario.
3. Core identifica `legal-web` como el consumer que solicita la operación y consulta Consumer Registry para validar su estado, adapter, contrato y capabilities aprobadas.
4. Capability Governance confirma que `legal.case.manage` es una capability de dominio aprobada, activa y compatible con el contrato utilizado.
5. Core Authorization evalúa identity, workspace, membership, license, entitlement, capability, acción y policy para la solicitud concreta.
6. Si Core responde `ALLOW`, emite/entrega la evidencia autorizada prevista por su contrato.
7. Universal Adapter valida los bindings y traduce/transporta solo el contexto permitido a `legal-adapter`.
8. Legal ejecuta la operación dentro de su dominio y aplica cualquier restricción jurídica adicional.
9. Si Core responde `DENY`, la capability no está aprobada para `legal-web`, el entitlement no está activo o la evidencia no es válida, el Adapter no invoca Legal.

Resumen:

```text
Access Layer autentica
        |
Core identifica al usuario
        |
Consumer Registry valida legal-web + adapter + contrato
        |
Capability Governance valida legal.case.manage como capability aprobada
        |
Core Authorization evalúa contexto y decide ALLOW / DENY
        |
Universal Adapter entrega contexto permitido
        |
Legal opera dentro de su dominio
```

## 14. Reglas futuras

### Propuesta y alta de capabilities

- Cualquier consumer o vertical puede proponer una capability de dominio al owner System, pero no registrarla, activarla o modificarla directamente.
- La propuesta documenta nombre, propósito, owner de dominio, acciones, consumer(s), contexto/datos requeridos, riesgo, scopes, requisitos de policy, dependencias, versionado y compatibilidad.
- System revisa duplicidad, semántica, aislamiento, privacidad, seguridad y relación con capabilities existentes antes de aprobar, rechazar o solicitar cambios.
- Las capabilities globales, de alto riesgo o con impacto transversal requieren aprobación explícita de gobernanza System.
- Separar claramente la aprobación de catálogo de capability, la aprobación de uso por consumer, la configuración de licencia/entitlement y la autorización del usuario.

### Auditoría, versionamiento y retiro

- Cada decisión de catálogo identifica owner, revisor/aprobador System, fecha, justificación, versión, consumers afectados y resultado.
- Los cambios incompatibles incluyen migración, coexistencia cuando aplique, fecha de deprecación y retiro.
- Una capability suspendida o retirada no se acepta para nuevas solicitudes; la gestión de grants/sesiones ya emitidos sigue la política de Core.
- La auditoría de uso registra referencias de solicitud, consumer, capability/version, decisión y correlación según la política de retención y minimización de datos.
- El proceso no declara una capability operativa hasta que existan contrato aprobado, consumers/adapters compatibles y evidencia de autorización y ejecución conforme a los controles System.

### Decisiones que requieren aprobación específica

- Taxonomía, formato canónico de IDs/nombres y granularidad de versiones.
- Escala de `risk_level` y controles/revisiones asociados.
- Owners y aprobadores para capabilities globales, verticales y de IA.
- Granularidad de asignación de capability por consumer, entorno, workspace o acción.
- Proceso y criterios de deprecación, suspensión urgente y retiro.
- Política de auditoría, retención y exposición de metadatos de capabilities.

## Referencias arquitectónicas

- [Universal Access Layer and Universal Adapter Layer](./UNIVERSAL-ACCESS-AND-ADAPTER-LAYERS.md)
- [Universal Adapter Contract v1.0](./UNIVERSAL-ADAPTER-CONTRACT-v1.0.md)
- [System Consumer Registry Contract v1.0](./SYSTEM-CONSUMER-REGISTRY-CONTRACT-v1.0.md)
- [Vertical Integration Rules](./VERTICAL-INTEGRATION-RULES.md)
- [System Constitution](../governance/SYSTEM-CONSTITUTION.md)
