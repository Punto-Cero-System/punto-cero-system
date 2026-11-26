# SYSTEM-RC-6 — BUSINESS PILOT ROADMAP

## FASE 3 — Roadmap de implementación

### Fase 1: Auditoría del estado actual
- [ ] Auditar packages/contracts, core-client, universal-adapter, consumer-registry, system-runtime
- [ ] Identificar dependencias y bloqueadores
- [ ] Documentar capacidades requeridas
- [ ] Documentar contratos utilizados

### Fase 2: Definición de scope
- [ ] Definir alcance exacto del piloto
- [ ] Definir qué incluye y qué NO incluye
- [ ] Definir flujo esperado: Business → Adapter → Bridge → Core
- [ ] Documentar dependencias

### Fase 3: Planificación de implementación
- [ ] Planificar fases de implementación
- [ ] Definir dependencias
- [ ] Definir criterios de aceptación
- [ ] Definir plan de pruebas
- [ ] Definir estrategia rollback

### Fase 4: Validación y preparación
- [ ] Validar arquitectura
- [ ] Validar contratos
- [ ] Validar flujo de ejecución
- [ ] Documentar riesgos
- [ ] Documentar rollback strategy

### Fase 5: Aprobación y preparación para implementación
- [ ] Revisar todos los documentos creados
- [ ] Confirmar cero cambios de código
- [ ] Confirmar cero commits
- [ ] Confirmar consumidores intactos
- [ ] Solicitar aprobación explícita para implementación

---

## Dependencias:

1. **Business → Core contracts**: Consumer, Context, Capability, ContractMetadata
2. **Business → Authorization**: AuthorizationDecision, foundation stage detection
3. **Business → Licensing**: LicensePlan, LicenseLimits, LicenseStatus
4. **Business → Runtime Bridge**: BridgeClient, RuntimeRequest, RuntimeResponse

## Riesgos:

1. 🔴 **CRITICAL**: Runtime Bridge no probado en producción
2. 🟡 **HIGH**: Diferencias futuras TypeScript/Python
3. 🟡 **HIGH**: Integraciones verticales futuras (Medical, Legal)
4. 🟡 **MEDIUM**: Evolución de contratos sin versionado estable
5. 🟢 **LOW**: Documentación adicional necesaria

## Criterios de aceptación:

- [ ] Flujo completo Business probado
- [ ] Business READY estado confirmado
- [ ] Sin modificaciones a otros consumidores
- [ ] Roadmap G5-next steps documentado para Medical/Legal/One/System AI
- [ ] Sin breaking changes no documentados
- [ ] Arquitectura Core → Consumers preservada
- [ ] Sin commits sin aprobación

## Plan de pruebas:

### Pruebas unitarias:

- Validación de identidad
- Validación de consumer registry
- Validación de capabilities
- Validación authorization
- Validación licensing
- Validación runtime flow
- Trazabilidad de ejecución

### Pruebas de integración:

- Flujo completo Business: licensing check → capability gating → authorization → execution
- Validación de límites por plan (open/pro/enterprise/custom)
- Validación de estados de licencia (active/trial/expired/suspended)
- Validación de foundation stage detection

### Pruebas de regresión:

- Verificar que no se rompen consumidores existentes
- Verificar que no se introducen breaking changes no documentados
- Verificar que la arquitectura Core → Consumers se preserva

## Estrategia rollback:

Si el piloto falla:

1. Mantener Core intacto.
2. Deshabilitar conexión Business.
3. Mantener contratos versionados.
4. Revisar Runtime Bridge.
5. No afectar consumidores existentes.

### Rollback por fase:

- **Fase 1**: Revertir auditoría, mantener estado anterior
- **Fase 2**: Revertir definición de scope, mantener estado anterior
- **Fase 3**: Revertir planificación, mantener estado anterior
- **Fase 4**: Revertir validación, mantener estado anterior
- **Fase 5**: Revertir aprobación, mantener estado anterior

### Criterios de rollback:

- Fallo en cualquier fase de implementación
- Breaking changes no documentados
- Modificación no autorizada de consumidores
- Violación de arquitectura Core → Consumers

## Recomendación final:

**Aprobar inicio RC-6 Business Pilot Implementation** para validar el flujo completo Core → Business en escenario real, manteniendo el orden de consumidores (Business→Medical→Legal→One→System AI) y sin modificar consumidores.

**No iniciar implementación sin aprobación explícita.**