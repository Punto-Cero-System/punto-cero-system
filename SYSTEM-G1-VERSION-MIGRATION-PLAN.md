# SYSTEM-G1 — VERSION MIGRATION PLAN

## Objetivo

Definir la estrategia de migración de versiones desde versiones actuales hasta System Core RC 1.0.

### Versiones actuales:

| Paquete | Versión Actual |
|---------|---------------|
| contracts | 0.1.0 |
| core-client | 0.2.0-next |
| universal-adapter | 0.1.0 |
| consumer-registry | 0.1.0 |
| system-runtime | 0.1.0 |

### Versión objetivo: 1.0.0 consistente

### Estrategia de migración:

#### Fase 1: Contratos (contracts)

- Mover placeholders `%type%`, `%itype%`, `%status%` a enums/types concretos
- Estabilizar interfaces públicas Consumer, Context, Capability, ContractMetadata, Workspace, CoreContractReference
- Documentar cambios breaking
- Version: 0.1.0 → 1.0.0

#### Fase 2: Core-client (core-client)

- Cerrar gap version: 0.2.0-next → 1.0.0
- Ajustar imports/exports para consumir contracts 1.0.0
- Verificar compatibilidad con adapter modelos
- Version: 0.2.0-next → 1.0.0

#### Fase 3: Universal-adapter (universal-adapter)

- Usar interfaces contracts 1.0.0
- Actualizar checkAuthorization para decisión informada (no fail-closed)
- Configurar RuntimeBridgeClient placeholder
- Version: 0.1.0 → 1.0.0

#### Fase 4: Consumer-registry (consumer-registry)

- Consolidar modelos Consumer, ConsumerIdentity
- Completar flujo de validación
- Documentar patterns para One, Legal, Medical, Business
- Version: 0.1.0 → 1.0.0

#### Fase 5: System-runtime (system-runtime)

- Unificar TypeScript/Python modules
- Completar módulos: contract, runtime, authentication, capability, context, gateway, identity, integration, notification
- Probar execution flow end-to-end
- Version: 0.1.0 → 1.0.0

### Dependencias de migración:

1. Contracts 1.0.0 obligatorio antes que core-client 1.0.0
2. Core-client 1.0.0 obligatorio antes que universal-adapter 1.0.0
3. Universal-adapter 1.0.0 obligatorio antes que consumer-registry 1.0.0 completada
4. Consumer-registry 1.0.0 completado antes que system-runtime 1.0.0 execution flow probado

### Rollback plan:

- Si falla migración en algún paso, revertir a versiones anteriores
- Contracts: volver a 0.1.0
- Core-client: volver a 0.2.0-next
- Universal-adapter: volver a 0.1.0 con flag fail-closed mantenido
- Consumer-registry: volver a modelos 0.1.0
- System-runtime: volver a implementación Python original

### Criterios de éxito:

- Todos los packages en versión 1.0.0 consistente
- Sin breaking changes no documentados
- Consumer enablement ordering preservado (Business→Medical→Legal→One→System AI)
- Arquitectura preservada: Core gobierna, verticales consumen
- Sin commits sin aprobación

### Riesgos de migración:

- 🔴 CRITICAL: Placeholders sin resolver en contracts types
- 🔴 CRITICAL: Version gap core-client vs contracts no cerrado
- 🟡 HIGH: Fail-closed authorization no migrado a decisión informada
- 🟡 HIGH: Runtime Bridge no configurado post-migración
- 🟡 MEDIUM: TypeScript/Python unification incompleta
- 🟡 MEDIUM: License limits undefined post-migración