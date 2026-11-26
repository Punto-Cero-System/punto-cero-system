# SYSTEM-RC-2 — AUTHORIZATION FOUNDATION IMPLEMENTATION ROADMAP

## FASE 1 — Implementación de Authorization Contracts

- [ ] Definir AuthorizationRequest interface v1.0
- [ ] Definir AuthorizationDecision interface v1.0
- [ ] Definir PolicyEvaluation interface v1.0
- [ ] Definir AuthorizationResult interface v1.0
- [ ] Integrar con contracts 1.0.0
- [ ] Documentar breaking changes (si los hay)
- [ ] Probar type check y build

### Dependencias:
- G1: Contract Version Alignment completada

### Criterios de aceptación:
- [ ] Los 4 interfaces de Authorization definidos y documentados
- [ ] typecheck pass
- [ ] build pass
- [ ] Sin cambios en consumidores One, Legal, Medical, Business, System AI

---

## FASE 2 — Capability Integration

- [ ] Conectar Capability → Authorization en universal-adapter
- [ ] Implementar PolicyEvaluation logic
- [ ] Probar capability gating con cada consumidor: Business, Medical, Legal, One
- [ ] Documentar resultados y riesgos

### Dependencias:
- G1: Authorization Contracts definidos
- G2: Foundation stage detection implementada

### Criterios de aceptación:
- [ ] Capability → Authorization flow probado
- [ ] foundation stage detection implementada
- [ ] Sin breaking changes en consumidores existentes

---

## FASE 3 — Context Integration

- [ ] Integrar Context en AuthorizationDecision
- [ ] Validar workspace, tenant, environment, execution context
- [ ] Probar con cada consumidor: Business, Medical, Legal, One
- [ ] Documentar resultados y riesgos

### Dependencias:
- G2: Authorization Contracts definidos
- G3: Licensing Foundation (LicensePlan, LicenseLimits, LicenseStatus)

### Criterios de aceptación:
- [ ] Context integration probado con Business piloto
- [ ] foundation stage detection funcional
- [ ] Sin breaking changes en consumidores existentes

---

## FASE 3 — Universal Adapter Update

- [ ] Actualizar checkAuthorization para incluir foundation stage detection
- [ ] Actualizar context handling
- [ ] Actualizar capability handling
- [ ] Probar fail-closed behavior mantención
- [ ] Documentar cambios en flujo de ejecución

### Dependencias:
- G1: Authorization Contracts definidos
- G2: Capability Integration completada
- G3: Licensing Foundation integration

### Criterios de aceptación:
- [ ] checkAuthorization actualizado con foundation stage detection
- [ ] fail-closed behavior mantención (deny con reason informativo)
- [ ] Context handling actualizado
- [ ] Capability handling actualizado
- [ ] Sin breaking changes en consumidores existentes

---

## FASE 4 — Tests y Validación

- [ ] Probar allowed authorization
- [ ] Probar denied authorization
- [ ] Probar missing capability
- [ ] Probar invalid context
- [ ] Probar unknown consumer
- [ ] typecheck pass
- [ ] build pass
- [ ] tests pass

### Dependencias:
- Todas las fases anteriores (G1-G4) completadas

### Criterios de aceptación:
- [ ] typecheck: pass
- [ ] build: pass
- [ ] tests: pass (5 test cases mínimamente cubiertos)
- [ ] Sin breaking changes en consumidores

---

## FASE 5 — Validación Final y Roadmap

### Checklist de validación final:

- [ ] Authorization Foundation funcional
- [ ] Capability integrado
- [ ] Context integrado
- [ ] Adapter actualizado
- [ ] Consumidores intactos
- [ ] Core preparado para Licensing

### Roadmap completado:

- [ ] Fase 1: Authorization Contracts definidos
- [ ] Fase 2: Capability Integration completada
- [ ] Fase 3: Context Integration completada
- [ ] Fase 3: Universal Adapter actualizado
- [ ] Fase 5: Tests y validación completados

### Riesgos identificados y mitigados:

- [ ] Fallo-closed behavior mantención documentada
- [ ] Sin breaking changes no documentados
- [ ] TypeScript/Python unification considerations
- [ ] Sin breaking changes en consumidores

### Próxima fase después de RC-2:
- **SYSTEM-RC-3: Licensing Foundation Implementation** (solo después de aprobación explícita)

---

## Validación final

Confirmar:

✅ Authorization Foundation funcional
✅ Capability integrado
✅ Context integrado
✅ Adapter actualizado
✅ Consumidores intactos
✅ Core preparado para Licensing

NO iniciar RC-3 Licensing hasta aprobación explícita.