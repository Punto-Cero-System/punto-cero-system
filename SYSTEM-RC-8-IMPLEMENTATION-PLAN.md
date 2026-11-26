# SYSTEM-RC-8 — BUSINESS PILOT FIRST FUNCTIONAL IMPLEMENTATION
## FASE 3: OBJETIVOS TÉCNICOS

### RC-7.1 — Consumer Registration

#### Implementar/verificar:
- Business como consumer registrado
- Consumer metadata validada
- Capability requirements documentadas

### RC-7.2 — Adapter Flow

#### Implementar/verificar:
- Entrada Business → Universal Adapter
- Creación de RuntimeRequest
- Conversión Adapter Request → Core Request

### RC-7.3 — Authorization Validation

#### Integrar:
- AuthorizationRequest
- AuthorizationDecision
- PolicyEvaluation
- AuthorizationResult

#### Casos mínimos:
1. Consumer autorizado ✅
2. Consumer rechazado ✅
3. Capability inexistente ✅
4. Context inválido ✅

### RC-7.4 — Licensing Validation

#### Validar:
- LicensePlan
- LicenseStatus
- LicenseLimits
- Capability availability

#### Casos mínimos:
1. Licencia activa ✅
2. Licencia expirada ✅
3. Capability no incluida ✅
4. Límite excedido ✅

### RC-7.5 — Runtime Bridge Execution

#### Implementar/verificar:
- RuntimeRequest
- RuntimeResponse
- BridgeClient
- ExecutionContext

#### Validar flujo completo:
Business request → Adapter → Authorization → Licensing → Runtime → Response

---

## FASE 4: TESTING OBLIGATORIO

### Ejecutar:
- typecheck
- build
- tests existentes
- nuevos tests RC-7

### No crear consumidores nuevos.

---

## FASE 5: DOCUMENTACIÓN FINAL

### Crear:
SYSTEM-RC-8-IMPLEMENTATION-REPORT.md

#### Debe incluir:
1. Estado inicial
2. Archivos modificados
3. Cambios realizados
4. Tests ejecutados
5. Resultados
6. Riesgos
7. Rollback
8. Impacto consumidores

---

## FASE 6: GOBERNANZA

### NO hacer:
- commits automáticos
- push
- migraciones
- cambios fuera del alcance

### Al finalizar entregar:
1. Lista exacta de archivos modificados
2. Diff resumido
3. Tests ejecutados
4. Estado Git
5. Confirmación:
   - Business integrado correctamente
   - Medical intacto
   - Legal intacto
   - One intacto
   - System AI intacto

### Si aparece un bloqueo arquitectónico:
DETENER implementación y crear reporte antes de continuar.

### OBJETIVO FINAL:
Demostrar que Punto Cero Business puede consumir System Core mediante contratos oficiales sin duplicar infraestructura y manteniendo la arquitectura:

CORE → ADAPTER → CONSUMERS.

## FASE 1 — Auditoría del estado actual

### Estado inicial validado:

#### git status:
```
On branch migration/legal-to-system
Untracked files:
  (use "git add <file>..." to include in what will be committed)
    BLOQUE-15-IMPLEMENTATION-REPORT.md
    ... (otros archivos no relacionados)
nothing added to commit but untracked files present (use "git add" to track)
```

#### Versiones actuales:
- packages/contracts: 1.0.0
- packages/core-client: 1.0.0
- packages/universal-adapter: 0.1.0
- packages/consumer-registry: 0.1.0
- packages/system-runtime: 0.1.0

#### estructura de packages revisada:
- packages/contracts: src/, types/
- packages/core-client: src/client/, src/types/, src/validators/
- packages/universal-adapter: src/adapter/, src/models/, src/transport/
- packages/consumer-registry: src/models/, src/registry/
- packages/system-runtime: src/system_runtime/

#### Dependencias identificadas:
- contracts → core-client (exports consumidos)
- contracts + core-client → universal-adapter
- universal-adapter → consumer-registry
- universal-adapter → system-runtime (opcional, via Bridge Client)

---

## FASE 2: ARCHIVOS EXACTOS A MODIFICAR

### packages/contracts:

#### src/index.ts
- **Razón**: Exportar tipos estabilizados para consumers
- **Dependencias**: Ninguna (base)
- **Riesgo**: Bajo - solo exports

#### types/identity.ts
- **Razón**: Resolver placeholders %type%, %itype%, %status%
- **Dependencias**: Ninguna (base)
- **Riesgo**: Alto - breaking changes si consumidores dependen

#### types/capability.ts
- **Razón**: Estabilizar capability types
- **Dependencias**: identity.ts
- **Riesgo**: Medio - cambios en interface Capability

#### types/consumer.ts
- **Razón**: Definir consumerType: 'legal' | 'medical' | 'business' | 'One'
- **Dependencias**: identity.ts
- **Riesgo**: Medio - cambios en interface Consumer

#### types/workspace.ts
- **Razón**: Completar license field y workspace types
- **Dependencias**: identity.ts
- **Riesgo**: Medio - cambios en interface Workspace

#### package.json
- **Razón**: Actualizar versión 0.1.0 → 1.0.0
- **Dependencias**: Ninguna
- **Riesgo**: Bajo - solo version

### packages/core-client:

#### src/index.ts
- **Razón**: Actualizar imports/exports para consumir contracts 1.0.0
- **Dependencias**: contracts/src/index.ts
- **Riesgo**: Medio - cambios en exports

#### src/types/index.ts
- **Razón**: Alinear types con contracts 1.0.0
- **Dependencias**: contracts/types/*
- **Riesgo**: Medio - cambios en shared types

#### package.json
- **Razón**: Actualizar versión 0.2.0-next → 1.0.0
- **Dependencias**: Ninguna
- **Riesgo**: Bajo - solo version

### packages/universal-adapter:

#### src/adapter.ts
- **Razón**: Actualizar checkAuthorization para incluir foundation stage detection
- **Dependencias**: contracts, core-client, consumer-registry
- **Riesgo**: Alto - cambios en authorization flow

#### src/models/AdapterModels.ts
- **Razón**: Actualizar AdapterRequest/AdapterResponse para consistencia con contracts v1.0
- **Dependencias**: contracts/types/*
- **Riesgo**: Medio - cambios en request/response interfaces

### packages/consumer-registry:

#### src/models/Consumer.ts
- **Razón**: Actualizar consumerType field
- **Dependencias**: Ninguna
- **Riesgo**: Bajo - solo field update

#### src/models/ConsumerIdentity.ts
- **Razón**: Actualizar fields según sea necesario
- **Dependencias**: Consumer.ts
- **Riesgo**: Bajo - solo fields update

#### src/registry/index.ts
- **Razón**: Actualizar exports y validaciones
- **Dependencias**: Consumer.ts, ConsumerIdentity.ts
- **Riesgo**: Medio - cambios en registry exports

### packages/system-runtime:

#### src/system_runtime/contract.py
- **Razón**: Unificar TypeScript/Python types
- **Dependencias**: Ninguna
- **Riesgo**: Medio - cambios en contract definitions

#### src/system_runtime/runtime.py
- **Razón**: Actualizar execution flow
- **Dependencias**: contract.py
- **Riesgo**: Medio - cambios en runtime execution