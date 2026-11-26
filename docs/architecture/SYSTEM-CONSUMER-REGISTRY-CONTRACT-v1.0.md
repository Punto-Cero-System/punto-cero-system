# SYSTEM CONSUMER REGISTRY CONTRACT v1.0

**Estado:** Contrato arquitectónico conceptual. No define APIs, tablas ni implementación operativa.
**Owner:** System / System Core L1
**Versión del contrato:** 1.0

## 1. Propósito

El Consumer Registry es el catálogo gobernado de aplicaciones, servicios y sistemas que se integran con Punto Cero System. Permite a System identificar qué consumer solicita una interacción, qué adapter y contrato utiliza, qué capabilities técnicas declara y qué versión de integración tiene aprobada.

El registro aporta identidad y elegibilidad de integración para aplicaciones, no autenticación o autorización de usuarios. System Core L1 mantiene la autoridad de identidad y acceso humano, así como la decisión final de autorización para cada operación.

La existencia de este contrato no significa que el registro, el proceso de aprobación o una integración estén implementados o certificados en producción.

## 2. Posición dentro de la arquitectura

```text
Usuario
   |
   v
Universal Access Layer
   |
   v
System Core L1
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

El diagrama es una vista lógica: la identidad, sesión y autorización de un usuario pasan por el Universal Access Layer y System Core L1. Core consulta el registro para validar la identidad de la aplicación, su integración y el contrato correspondiente. Después, Universal Adapter media el intercambio con el consumer usando únicamente contexto/capacidades autorizados.

El Consumer Registry:

- pertenece al dominio System y está sujeto a gobernanza System;
- no es una función del Universal Access Layer;
- no es una vertical adapter ni sustituye al Universal Adapter Layer;
- no concede acceso a usuarios por el hecho de que una aplicación esté registrada.

## 3. Definición de Consumer

Un **consumer** representa una aplicación, servicio o sistema que está gobernado y aprobado para interactuar con contratos/capacidades de System. Tiene una identidad de aplicación separada de las identidades de personas que lo utilizan.

Ejemplos:

- `puntocero-legal-web`
- `medical-platform`
- `business-workspace`
- `system-ai-runtime`
- una aplicación System/One que consuma capacidades publicadas

Un consumer **no** representa:

- un usuario humano, como Darwin Gómez;
- un cliente final, organización cliente o empleado;
- una membresía, rol, licencia o workspace;
- una identidad autenticada de usuario.

La identidad de una aplicación o workload puede requerir credenciales técnicas propias, según el protocolo aprobado. Estas credenciales identifican al consumer o workload, no sustituyen la identidad humana ni autorizan por sí solas la acción de un usuario.

## 4. Modelo conceptual del Consumer

El registro puede representar conceptualmente estos atributos:

| Atributo | Significado |
|---|---|
| `consumer_id` | Referencia estable y única del consumer en System. |
| `name` | Nombre legible del sistema/aplicación. |
| `type` | Categoría, por ejemplo `web_application`, `service`, `runtime` o `ai_system`. El vocabulario requiere gobernanza System. |
| `owner` | Equipo o entidad responsable del ciclo de vida y contacto operacional. |
| `status` | Estado gobernado del registro, como propuesto, activo, suspendido, deprecado o retirado. La transición de estados la aprueba System. |
| `version` | Versión del consumer o release identificable; no sustituye la versión contractual. |
| `adapter_reference` | Referencia al Universal Adapter o al adapter de consumidor aprobado que participa en la integración. |
| `contract_version` | Versión del contrato de integración que el consumer implementa y tiene aprobada. |
| `allowed_capabilities` | Capabilities técnicas declaradas y aprobadas como solicitables por esta aplicación. No son permisos concedidos a sus usuarios. |

Este es un modelo conceptual, no un esquema de base de datos ni una interfaz de código. Los campos obligatorios, valores permitidos, metadatos de seguridad y almacenamiento deben definirse en una especificación de implementación posterior.

## 5. Relación Consumer ↔ Adapter

El Consumer Registry asocia la identidad registrada del consumer con la integración y versiones aprobadas. Universal Adapter usa esa asociación para reconocer la integración, aplicar el contrato correcto y mediar el tráfico. El adapter de consumidor, si existe, pertenece al límite de integración del propio consumer.

```text
Consumer Registry
        |
        v
Universal Adapter Layer
        |
        v
Legal Adapter (consumer-owned boundary)
        |
        v
Punto Cero Legal
```

Ejemplo:

```text
puntocero-legal-web
        |
        v
legal-adapter
        |
        v
Punto Cero Legal
```

El nombre, ubicación y owner de cada adapter deben estar vinculados a un contrato aprobado. Una referencia de adapter no significa que el adapter esté disponible, sano, certificado o autorizado para todas las operaciones.

## 6. Relación Consumer ↔ System Core L1

System Core usa el Consumer Registry para determinar, de acuerdo con los contratos vigentes:

- qué aplicación, servicio o workload origina una solicitud;
- si esa identidad de aplicación está registrada y en estado utilizable;
- qué adapter y contrato corresponden a esa integración;
- qué versión de contrato/capability declara y tiene aprobada;
- si la integración satisface los requisitos técnicos previos para procesar la solicitud.

El Registry no decide si una persona puede realizar una operación. La decisión corresponde a Core Authorization y se evalúa para el principal y contexto pertinentes, incluyendo según la política: identidad, organización, membresía, workspace, licencia, entitlement, capability, acción y evidencia aplicable.

Por tanto:

```text
Consumer registrado
    != usuario autorizado
    != permiso concedido
    != licencia activa
    != autorización de una acción
```

Si la identidad de aplicación no se puede validar, su registro está suspendido o la versión contractual no está admitida, System debe rechazar la integración. Si Core deniega al usuario, el Registry y el Adapter no pueden cambiar esa decisión.

## 7. Relación con Capabilities

Un consumer puede declarar las capabilities que su aplicación sabe solicitar o procesar. System revisa y aprueba esa declaración como parte de la gobernanza de la integración.

Ejemplo conceptual:

```text
Consumer: puntocero-legal-web

Capabilities técnicas aprobadas para solicitar:
- legal.workspace.access
- legal.case.manage
```

La declaración significa que la aplicación puede presentar solicitudes de esas capabilities dentro del contrato aprobado. **No significa que todos sus usuarios tengan esas capabilities ni que cada solicitud deba ser permitida.**

La autorización efectiva depende de la decisión de Core para la solicitud concreta y de la evidencia y políticas vigentes, como:

- identidad autenticada;
- organización y workspace;
- membresía y su vigencia;
- licencia y entitlement;
- consumer assignment cuando aplique;
- capability, acción, scopes y policy;
- estado, vigencia e integridad de la evidencia.

Las capabilities declaradas por el consumer deben limitarse al catálogo y versiones gobernados por System. El consumer no puede autoaprobar nuevas capabilities ni ampliar el alcance de una autorización.

## 8. Relación con System AI

System AI debe registrarse como consumer independiente, por ejemplo:

```text
consumer_id: system-ai-runtime
```

Según su aprobación, puede consumir:

- contexto autorizado y minimizado por Core;
- eventos publicados dentro de scopes permitidos;
- capabilities asignadas y autorizadas para su principal y propósito.

System AI no puede:

- consultar directamente bases de datos Legal, Medical o Business;
- saltarse Core, Universal Access Layer cuando aplique, o Universal Adapter;
- crear identidades, permisos, licencias o entitlements;
- inferir acceso a partir de prompts, respuestas del modelo o una capability declarada;
- tratar el registro como permiso para leer todo el ecosistema.

Una operación iniciada por AI debe ser atribuible a su principal humano, de servicio o de agente según el diseño de Core y volver a pasar por la autorización correspondiente.

## 9. Versionamiento de contratos

Cada consumer tiene una relación explícita con las versiones de contratos y adapters que implementa y tiene aprobadas. La versión de la aplicación no equivale necesariamente a la versión contractual.

Ejemplos:

```text
adapter-contract-v1
adapter-contract-v2
```

Reglas conceptuales:

- Los cambios compatibles pueden extender el contrato sin cambiar la semántica de autorización o ampliar el acceso de manera implícita.
- Cambios incompatibles requieren una nueva versión mayor, periodo de coexistencia aprobado cuando sea viable, plan de migración y fecha de deprecación/retiro.
- El Registry debe indicar qué versión está activa y cuál está en proceso de migración; no asumir compatibilidad por similitud de nombres.
- Versiones desconocidas, retiradas o no aprobadas se rechazan explícitamente.
- Una actualización de contrato/capability requiere revisión System y evaluación del impacto en los consumers afectados.
- No debe haber fallback automático a una versión más permisiva.

## 10. Seguridad y gobernanza

El Consumer Registry reduce el riesgo de:

- integraciones desconocidas o no atribuibles;
- uso de adapters no aprobados;
- contratos/versiones incompatibles o fuera de soporte;
- confusión entre identidad de aplicación e identidad humana;
- duplicación de autoridad de Core en una vertical;
- solicitudes de capabilities no declaradas o no aprobadas.

Controles conceptuales:

- Alta, cambio de owner, capability, adapter, contrato y estado requieren aprobación gobernada por System; una vertical no puede registrarse a sí misma sin esa aprobación.
- La autenticación de la aplicación/workload es independiente de la autenticación del usuario y se verifica según el mecanismo aprobado.
- El Registry informa si una integración es elegible; Core Authorization decide el acceso del usuario y la acción.
- Universal Adapter valida contrato, consumer, contexto/evidencia y bindings antes de mediar una solicitud, sin convertir esa validación en autorización propia.
- Los datos y credenciales de un consumer no otorgan acceso directo a almacenamiento de otros consumidores.
- Eventos de alta, aprobación, modificación, suspensión, deprecación y retiro deben dejar trazabilidad conforme a la política de auditoría System.
- El estado de registro no sustituye health checks, certificación operativa ni evidencia de producción.

## 11. Flujo conceptual completo

Ejemplo: un usuario entra a Legal desde una aplicación registrada.

1. Universal Access Layer autentica al usuario y establece la sesión conforme al contrato de System.
2. System Core L1 valida la identidad canónica y construye el contexto pertinente.
3. Core identifica la aplicación/workload solicitante y consulta el Consumer Registry.
4. El Registry confirma, como datos de integración, que `puntocero-legal-web` está aprobado, usa `legal-adapter` y tiene autorizado `adapter-contract-v1`, junto con la declaración aprobada de capabilities.
5. Core Authorization evalúa separadamente si el usuario puede acceder al workspace y ejecutar la capability/acción solicitada. El Registry no realiza esta evaluación.
6. Si Core autoriza, Universal Adapter valida los bindings del contexto y contrato y entrega a `legal-adapter` solo el contexto/capability permitido.
7. El Legal Adapter traduce al límite de Legal OS; Legal opera sobre su dominio y datos propios, aplicando además restricciones de negocio locales.
8. La respuesta vuelve por el límite contractual acordado con correlación y manejo de errores. Una denegación de Core no se convierte en éxito.

La secuencia puede representarse así:

```text
Usuario
  -> Universal Access Layer: autenticación y sesión
  -> System Core L1: identidad/contexto y autorización
  -> Consumer Registry: verificar consumer + adapter + contrato aprobado
  -> Universal Adapter Layer: mediar contexto autorizado
  -> Legal Adapter: traducir al límite del producto
  -> Legal OS: ejecutar operación de dominio permitida
```

La consulta al Registry responde “¿qué integración está aprobada?”, no “¿qué puede hacer este usuario?”.

## 12. Reglas futuras

### Alta de consumidores

- El equipo owner presenta propósito, ámbito, entorno, identidad de aplicación, adapter, contratos/versiones, capabilities técnicas, scopes/datos requeridos, dependencias y contacto responsable.
- System revisa arquitectura, seguridad, privacidad, aislamiento, autorización, versionamiento y estrategia operativa.
- Solo una aprobación explícita System permite activar el consumer. Un consumer no puede autoaprobarse ni activar producción por completar un formulario/registro.
- Aprobación de registro, aprobación de contrato y autorización de usuario son decisiones distintas.

### Auditoría y cambios

- Cada cambio relevante identifica actor/owner, fecha, objeto/versiones afectadas, motivo y resultado de aprobación.
- Las revisiones incluyen consumers y contratos afectados; cambios incompatibles requieren plan de migración y comunicación a owners.
- Los incidentes o incumplimientos pueden activar suspensión inmediata conforme a la autoridad operativa System.

### Suspensión y retiro

- Un consumer suspendido no inicia nuevas operaciones mediadas; la revocación de sesiones, credenciales o assignments relacionados sigue las políticas de Core.
- La deprecación establece periodo, versión sucesora, acciones de migración y fecha límite.
- El retiro deshabilita la integración y elimina la elegibilidad de registro. La retención/eliminación de auditoría y datos se rige por políticas aplicables, no por el estado de Registry.

### Decisiones que requieren aprobación específica

- Taxonomía definitiva de tipos y estados de consumer.
- Proceso y roles de aprobación para desarrollo, staging y producción.
- Si las capabilities se aprueban por consumer global, entorno, workspace/assignment u otra granularidad.
- Protocolo de identidad de aplicación/workload y rotación/revocación de credenciales.
- Reglas de coexistencia, soporte, deprecación y retiro de versiones.
- Owner operativo y política de auditoría, disponibilidad y recuperación del Registry.

## Referencias arquitectónicas

- [Universal Access Layer and Universal Adapter Layer](./UNIVERSAL-ACCESS-AND-ADAPTER-LAYERS.md)
- [Universal Adapter Contract v1.0](./UNIVERSAL-ADAPTER-CONTRACT-v1.0.md)
- [Vertical Integration Rules](./VERTICAL-INTEGRATION-RULES.md)
- [System Constitution](../governance/SYSTEM-CONSTITUTION.md)
- [System Core Foundation Architecture Decision](../governance/SYSTEM-CORE-FOUNDATION-ARCHITECTURE-DECISION.md)
