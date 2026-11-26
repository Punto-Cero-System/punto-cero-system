# SYSTEM-G1 — RELEASE COMPATIBILITY MATRIX

## Formato de matriz:

| Package | Current | Target | Risk | Action |
|---------|---------|--------|------|--------|
| contracts | 0.1.0 | 1.0.0 | 🔴 HIGH | Resolver placeholders, estabilizar interfaces, documentar breaking changes |
| core-client | 0.2.0-next | 1.0.0 | 🔴 HIGH | Cerrar gap version, alinear exports/imports con contracts 1.0.0 |
| universal-adapter | 0.1.0 | 1.0.0 | 🟡 MEDIUM | Usar interfaces contracts 1.0.0, actualizar checkAuthorization |
| consumer-registry | 0.1.0 | 1.0.0 | 🟡 MEDIUM | Consolidar modelos Consumer/ConsumerIdentity, completar validación |
| system-runtime | 0.1.0 | 1.0.0 | 🟡 MEDIUM | Unificar TypeScript/Python, probar execution flow end-to-end |

### Leyenda de riesgo:

- 🔴 **CRITICAL**: Breaking changes no documentados, riesgo de ruptura de arquitectura
- 🟡 **HIGH**: Problemas significativos que requieren plan de migración cuidadoso
- 🟢 **LOW**: Mejoras menores, compatibilidad hacia atrás mantenida

### Acción requerida por paquete:

#### contracts (0.1.0 → 1.0.0):

- [ ] Resolver placeholders `%type%`, `%itype%`, `%status%` con enums/types concretos
- [ ] Estabilizar interfaces públicas: Consumer, Context, Capability, ContractMetadata, Workspace, CoreContractReference
- [ ] Documentar todos breaking changes
- [ ] Actualizar exports en src/index.ts
- [ ] Actualizar tipos en types/

#### core-client (0.2.0-next → 1.0.0):

- [ ] Cerrar gap version: ajustar versión a 1.0.0
- [ ] Actualizar exports/imports para consumir contracts 1.0.0
- [ ] Verificar compatibilidad con adapter modelos
- [ ] Actualizar documentación de cliente TypeScript

#### universal-adapter (0.1.0 → 1.0.0):

- [ ] Usar interfaces contracts 1.0.0 en lugar de placeholders
- [ ] Actualizar checkAuthorization para decisión informada (no fail-closed)
- [ ] Configurar RuntimeBridgeClient placeholder (opcional, sin romper API)
- [ ] Probar validación de consumer + contexto + authorization flow
- [ ] Actualizar AdapterRequest/AdapterModels.ts si es necesario

#### consumer-registry (0.1.0 → 1.0.0):

- [ ] Consolidar modelos: Consumer, ConsumerIdentity
- [ ] Completar flujo de validación end-to-end
- [ ] Documentar patterns para cada consumidor: Business, Medical, Legal, One
- [ ] Actualizar src/index.ts exports
- [ ] Actualizar tipos y interfaces

#### system-runtime (0.1.0 → 1.0.0):

- [ ] Unificar TypeScript/Python: definir interfaces compartidas
- [ ] Completar todos los módulos: contract, runtime, authentication, capability, context, gateway, identity, integration, notification
- [ ] Probar execution flow: adapter → bridge → runtime → response
- [ ] Mantener fail-closed durante transición
- [ ] Actualizar documentación interna

### Criterios de aceptación G1:

- [ ] Todos los packages tienen versión target definida (1.0.0)
- [ ] Matriz de compatibilidad completada para todos los packages
- [ ] Acciones identificadas y asignadas
- [ ] Criterios de aceptación G1 verificados
- [ ] Plan de rollback documentado
- [ ] Sin commits sin aprobación
- [ ] Arquitectura preservada: Core gobierna, verticales consumen