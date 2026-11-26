# SYSTEM CONTEXT GOVERNANCE CONTRACT v1.0

**Status:** Contrato arquitectónico conceptual. No define un DTO implementado ni certifica una integración operativa.
**Owner:** System / System Core L1
**Versión del contrato:** 1.0
**Alcance:** Contexto gobernado por Core y entregado mediante Universal Adapter Layer a consumers registrados.

## 1. Purpose

Context Governance define cómo System Core L1 resuelve, limita, produce y controla el contexto que necesita un consumer para operar en Punto Cero System. Resuelve el problema de entregar a cada producto suficiente contexto autorizado sin revelar datos innecesarios, confundir contexto con permiso, ni crear autoridades paralelas en adapters, verticales o System AI.

Context Governance es una responsabilidad de System Core L1; no es una autoridad independiente ni una capa que pueda conceder acceso fuera de Core. La existencia de este contrato no significa que el modelo, su almacenamiento, transporte o ciclo de vida estén implementados.

## 2. Position in Architecture

```text
Usuario o principal
        |
        v
Universal Access Layer
        |
        v
System Core L1
        |
        v
Context Governance
        |
        v
Universal Adapter Layer
        |
        +----------------+----------------+----------------+----------------+
        |                |                |                |
        v                v                v                v
      Legal           Medical          Business           One
                         |
                         v
                     System AI
```

El diagrama es una vista lógica. System AI es un consumer independiente, no un subordinado de Medical; solo recibe contexto que Core haya autorizado para su propio principal, propósito, consumer y capability, mediante Universal Adapter o un límite contractual aprobado.

Universal Access Layer resuelve autenticación, identidad y sesión y solicita decisiones a Core. No administra ni produce contexto vertical. System Core L1 es la única autoridad que puede resolver y producir contexto autorizado. Universal Adapter transporta y traduce ese contexto conforme al contrato; no lo crea, no infiere permisos y no amplía su alcance.

## 3. Context Object Concept

El **ContextEnvelope** es un modelo conceptual del sobre de contexto autorizado que Core puede entregar a un consumer para una solicitud y propósito delimitados. No es un DTO implementado, esquema de base de datos, token, grant ni definición de serialización.

| Campo conceptual | Significado |
|---|---|
| `context_id` | Referencia opaca para correlacionar el contexto durante su ciclo de vida. No es credencial de acceso por sí misma. |
| `user_reference` | Referencia canónica del usuario o principal autenticado según corresponda. Para workloads sin usuario humano, se representa el principal de servicio/agente aprobado; no se inventa una identidad humana. |
| `organization_reference` | Referencia a la organización cuyo contexto ha resuelto Core. |
| `workspace_reference` | Referencia al workspace en el que Core autorizó operar. La referencia sola no demuestra autorización. |
| `consumer_reference` | Consumer registrado al que se destina el contexto. El contexto no puede reutilizarse libremente por otro consumer. |
| `capabilities` | Capabilities aprobadas y relevantes para la solicitud, dentro del scope y validez establecidos por Core. No son permisos del usuario. |
| `permissions` | Resultado o referencias mínimas de permisos/decisiones que Core autoriza revelar para la operación. No incluyen reglas internas de policy ni sustituyen la evaluación de Core. |
| `entitlements` | Referencias o estado resumido de entitlements pertinentes a la solicitud, sin convertirlos en una decisión de acceso. |
| `restrictions` | Límites explícitos de propósito, acción, recurso, datos, alcance o uso que el consumer debe respetar. |
| `expiration` | Límite temporal de validez definido por la política/contrato de Core. |
| `audit_reference` | Referencia de correlación para rastrear emisión y uso bajo la política de auditoría System. |

Core puede incluir otros atributos mínimos si el contrato aprobado los requiere. Ningún campo opcional debe interpretarse como autorización implícita, y un consumer no debe inferir permisos por la ausencia de restricciones.

## 4. Context Boundaries

### Puede contener

El contexto se limita a información necesaria y autorizada para el consumer, propósito, workspace y operación concretos. A modo conceptual, puede incluir:

- referencia del workspace permitido;
- referencia de organización necesaria para el aislamiento;
- referencias de identidad/principal y consumer;
- capability aprobada para la operación;
- rol contextual o permiso derivado que Core permita revelar;
- referencias/estado resumido de entitlements aplicables;
- restricciones de scope, propósito, recursos, acciones y vigencia;
- referencias de autorización/auditoría necesarias para validar o correlacionar la solicitud.

### Nunca debe contener

- contraseñas, secretos de autenticación o credenciales privadas;
- tokens privados, refresh tokens u otros secretos cuya función sea autenticar fuera del protocolo acordado;
- datos completos de clientes, pacientes, expedientes, casos u otros registros verticales por defecto;
- reglas internas completas de autorización, políticas privadas, claves de firma o lógica de decisión de Core;
- credenciales, conexiones o instrucciones para acceder directamente a tablas/bases de datos;
- contexto perteneciente a otra vertical u organización sin una autorización contractual explícita;
- datos que excedan el principio de mínimo privilegio o el propósito autorizado.

El contexto transporta referencias y resultados mínimos necesarios; no es un volcado de modelos internos ni un mecanismo de acceso a almacenamiento. Datos de dominio se obtienen por interfaces del consumer gobernadas y autorizadas, nunca leyendo directamente tablas de otra vertical.

## 5. Vertical Context Isolation

Core resuelve el contexto para el consumer y producto destinatarios; el Universal Adapter conserva el binding al consumer y no permite reutilizarlo para otro dominio.

- **Legal** recibe únicamente contexto Legal autorizado para el usuario/principal, organización, workspace, consumer y operación solicitados.
- **Medical** recibe únicamente contexto Medical autorizado para su propio scope.
- **Business** recibe únicamente contexto Business autorizado para su propio scope.
- **One** recibe solo contexto de System/One autorizado para sus operaciones.
- **System AI** recibe contexto específicamente autorizado para su principal, propósito y capabilities; no recibe acceso irrestricto a todos los contextos verticales.

Legal no puede solicitar o leer contexto Medical por el solo hecho de pertenecer al mismo ecosistema. Business no puede leer expedientes Legal. Una interacción entre verticales requiere un contrato explícito gobernado por System que defina propósito, owner, datos permitidos, scope, consumer, autorización y auditoría; sin ese contrato se deniega.

System AI no accede directamente a bases, APIs privadas o almacenes de Legal, Medical o Business para descubrir o extraer información. Cualquier dato vertical que consuma debe exponerse mediante una interfaz aprobada del consumer y un contexto/permiso autorizado por Core.

## 6. System AI Context Rules

System AI:

- es un consumer, no autoridad de identidad, contexto o autorización;
- no autentica usuarios ni crea sesiones universales;
- no decide permisos ni convierte inferencias del modelo en autorizaciones;
- no obtiene datos consultando directamente stores verticales;
- solo recibe contexto minimizado y autorizado por Core para un propósito, scope y período definidos;
- solo solicita capabilities aprobadas y asignadas a su consumer, sujetas a la decisión de Core para cada operación;
- no reutiliza contexto en otra conversación, principal, workspace o propósito si el contrato no lo permite.

Las respuestas, sugerencias o decisiones generadas por el modelo no amplían el contexto ni conceden permisos. Las acciones de System AI deben atribuirse al principal humano, servicio o agente aplicable y pasar por los controles de autorización de Core.

## 7. Adapter Responsibilities

### El Adapter debe

- transformar solicitudes y respuestas entre contratos aprobados sin alterar su semántica de autorización;
- transportar el contexto emitido por Core al consumer destinatario y preservar el binding al principal, organización, workspace, consumer, propósito, capability y validez;
- validar formato, versión, integridad estructural, expiración y correspondencia con el contrato;
- rechazar contexto incompleto, incompatible, expirado, destinado a otro consumer o cuya evidencia requerida no se pueda validar;
- conservar referencias de correlación y trazabilidad conforme a la política aprobada;
- minimizar exposición y no registrar secretos ni payloads sensibles innecesarios.

### El Adapter no debe

- decidir si el principal tiene acceso;
- crear, completar o alterar identidad o contexto autorizado;
- interpretar reglas privadas de policy ni convertir datos contextuales en una decisión propia;
- añadir capabilities, permisos, entitlements o scopes que Core no incluyó;
- saltarse Core, cambiar un `DENY` a `ALLOW` o usar fallback permisivo;
- acceder directamente a bases de datos verticales o entregarlas a System AI.

La validación de contrato del Adapter verifica la integridad de la integración; no es una autorización paralela. Ante falta de Core o evidencia, el Adapter falla cerrado.

## 8. Context Lifecycle

1. **Creación/resolución:** tras una solicitud autenticada, Core resuelve identidad, organización, workspace, consumer, capability, permiso, entitlement y restricciones aplicables. Solo Core produce el contexto autorizado.
2. **Emisión:** Core crea/emite un ContextEnvelope limitado al consumer, operación y propósito que aprobó. La forma de emisión y su integridad criptográfica quedan pendientes de contrato técnico.
3. **Consumo:** Universal Adapter valida el contrato y el binding y entrega el contexto mínimo al consumer. El consumer lo utiliza solo durante el propósito y scope autorizados.
4. **Expiración:** al vencer el límite, el contexto no se acepta para nuevas operaciones. El tiempo de expiración y la estrategia de comprobación se definen en la política de Core.
5. **Revocación:** Core puede invalidar el contexto cuando cambie la autorización, membresía, licencia, entitlement, estado del consumer o sesión. Los consumidores y adapters deben respetar el mecanismo de invalidación acordado.
6. **Auditoría:** la emisión, entrega, consumo relevante, rechazo, expiración y revocación se correlacionan mediante `audit_reference` y referencias de solicitud, según reglas de minimización y retención.

Un contexto vencido, revocado, de consumidor distinto o no verificable no se renueva ni se amplía localmente por el Adapter. Se requiere una nueva resolución autorizada por Core.

## 9. Security Principles

- **Mínimo privilegio:** entregar solo los datos y derechos necesarios para la operación autorizada.
- **Fail closed:** ante error, ambigüedad, expiración, revocación o falta de evidencia, no entregar contexto utilizable ni invocar el consumer.
- **Trazabilidad:** conservar correlación entre la decisión de Core, el contexto emitido, el consumer y la operación, sin registrar secretos o información innecesaria.
- **Separación de responsabilidades:** Core decide y produce; Adapter valida/transporta; consumer ejecuta dentro de su dominio; AI razona dentro del contexto autorizado.
- **No confiar implícitamente en consumers:** el registro, el adapter, el contexto recibido o el consumer no sustituyen la autorización de cada operación.
- **Binding:** limitar el contexto a principal, consumer, propósito, organización/workspace, capability/acción y validez establecidos por Core.
- **Aislamiento:** prohibir el cruce entre organizaciones, workspaces y verticales salvo contrato específico y autorización explícita.
- **Integridad:** cualquier firma, mecanismo anti-replay o transporte confiable debe pertenecer al contrato aprobado; no se presupone aquí un mecanismo concreto.
- **No acceso directo:** adapters y System AI no reciben credenciales ni rutas de base de datos verticales.

## 10. Governance Ownership

| Componente | Responsabilidad sobre el contexto |
|---|---|
| **System Core L1** | Autoridad única para resolver, producir y autorizar contexto; determina scope, propósito, permisos, restricciones, vigencia y revocación conforme a sus políticas. |
| **Consumer Registry** | Registra consumers aprobados, su adapter/contrato y las capabilities declaradas/aprobadas. No produce contexto ni concede permiso humano. |
| **Capability Governance** | Gobierna el catálogo y semántica de capabilities. Una capability no es permiso ni contexto por sí sola. |
| **Universal Adapter Layer** | Valida el contrato y transporta/traduce el contexto de Core sin crearlo, interpretarlo como policy ni ampliarlo. |
| **Verticales** | Ejecutan operaciones dentro de su dominio y datos propios, respetando contexto y restricciones de Core; pueden aplicar restricciones adicionales, no ampliar la autorización global. |
| **System AI** | Consume contexto minimizado y autorizado y capabilities aprobadas para su propósito; no es autoridad ni accede directamente a datos verticales. |
| **Universal Access Layer** | Establece autenticación/sesión y solicita decisiones a Core; no gobierna el catálogo ni produce contexto vertical. |

## 11. Pending Decisions

Los siguientes puntos requieren aprobación técnica/operativa y no quedan determinados por este contrato:

- formato final y campos obligatorios/opcionales del ContextEnvelope;
- serialización, canonicalización y validación de esquema;
- expiración absoluta/inactiva, renovación y frecuencia de revalidación;
- firma del contexto, claves, verificación, anti-replay y vinculación criptográfica;
- transporte entre Core, Adapter y consumers;
- versionamiento del contrato y reglas de compatibilidad/deprecación;
- mecanismo de revocación e invalidación distribuida y su latencia objetivo;
- granularidad de permisos/contexto y qué referencias mínimas pueden exponerse a cada consumer;
- política de auditoría, minimización, retención y acceso a los registros;
- protocolo para solicitar datos verticales puntuales y cuándo se requiere confirmación humana para acciones mediadas por System AI.

Hasta que se aprueben estos puntos, ninguna implementación debe asumir un formato, token, transporte o período de validez como autoridad contractual.

## Referencias arquitectónicas

- [Universal Access Layer and Universal Adapter Layer](./UNIVERSAL-ACCESS-AND-ADAPTER-LAYERS.md)
- [Universal Adapter Contract v1.0](./UNIVERSAL-ADAPTER-CONTRACT-v1.0.md)
- [System Consumer Registry Contract v1.0](./SYSTEM-CONSUMER-REGISTRY-CONTRACT-v1.0.md)
- [System Capability Governance Contract v1.0](./SYSTEM-CAPABILITY-GOVERNANCE-CONTRACT-v1.0.md)
- [Vertical Integration Rules](./VERTICAL-INTEGRATION-RULES.md)
- [System Constitution](../governance/SYSTEM-CONSTITUTION.md)
- [System Core Foundation Architecture Decision](../governance/SYSTEM-CORE-FOUNDATION-ARCHITECTURE-DECISION.md)
