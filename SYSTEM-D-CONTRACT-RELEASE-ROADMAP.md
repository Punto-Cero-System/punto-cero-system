# SYSTEM-D — CONTRACT RELEASE ROADMAP v1.0

## Objetivo

Preparar contratos System Core para publicación oficial a consumidores:
- Punto Cero One
- Punto Cero Legal
- Punto Cero Medical
- Punto Cero Business
- Punto Cero System AI

## Orden Recomendado

### Fase 1: Estabilización de Contratos Base (Current - Completed)

- [x] Definir Identity Contract enums v1.0 (resolver placeholders %type%, %itype%)
- [x] Estabilizar Context Contract types
- [x] Capability Contract types confirmados
- [ ] License Contract types v1.0 (definir plans y limits)

### Fase 2: Authorization Contract v1.0 (Bloqueante)

- [ ] Definir AuthorizationDecision interface
- [ ] Definir AuthorizationPolicy interface
- [ ] Implementar foundation stage detection
- [ ] Cambiar fail-closed a decisión informada
- [ ] Mapear capability → authorization decision

### Fase 3: Licensing Contract v1.0 (Bloqueante)

- [ ] Definir LicensePlan interface
- [ ] Definir LicenseLimits por plan (open/pro/enterprise/custom)
- [ ] Implementar LicenseStatus tracking (consumed/remaining)
- [ ] Validar límites por vertical (Legal/Medical/Business/One)
- [ ] Reportes de consumo y quota

### Fase 4: Runtime Bridge Configuration

- [ ] Configurar RuntimeBridgeClient en universal-adapter
- [ ] Unificar TypeScript ↔ Python types
- [ ] Implementar execution flow: adapter → bridge → runtime → response
- [ ] Health check y status monitoring

### Fase 5: Consumer Onboarding

- [ ] Onboard Punto Cero One
- [ ] Onboard Punto Cero Legal
- [ ] Onboard Punto Cero Medical
- [ ] Onboard Punto Cero Business
- [ ] Onboard Punto Cero System AI
- [ ] Validar flujo completo end-to-end

---

## Dependencias Críticas

| Tarea | Bloquea | Dependencias |
|-------|---------|--------------|
| AuthorizationDecision interface | Consumer execution | Foundation stage detection |
| LicensePlan types | License limits validation | Plan definitions |
| RuntimeBridgeClient | Capability execution | Adapter structure |
| Vertical limit validation | Consumer onboarding | License limits defined |

---

## Checklist v1.0 Release

### Contratos Stabilizados ✅

- [x] Identity Contract: enums definidos (pending - placeholders)
- [x] Context Contract: types stabilizados
- [x] Capability Contract: types confirmados

### Authorization Ready ⏳

- [ ] AuthorizationDecision interface definida
- [ ] AuthorizationPolicy interface definida
- [ ] Foundation stage detection implementada
- [ ] Fail-closed → decisión informada cambiada

### Licensing Ready ⏳

- [ ] LicensePlan interface definida
- [ ] LicenseLimits por plan definidas
- [ ] LicenseStatus tracking implementado
- [ ] Límites por vertical validadas

### Runtime Bridge ⏳

- [ ] RuntimeBridgeClient configurado
- [ ] TypeScript-Python unification completa
- [ ] Execution flow probado

### Lista Completa v1.0 ✅

- [ ] Todos los contratos definidos y tipados
- [ ] Authorization flow informado (no fail-closed)
- [ ] Licensing con límites y quotas definidos
- [ ] Runtime Bridge configurado y health-checked
- [ ] Consumidores One, Legal, Medical, Business onboarded
- [ ] Ruta de publicación documentada

---

## Ruta para Habilitar Consumidores

1. **Autorización primero** - Definir policies explícitas (bloqueante)
2. **Licensing segundo** - Definir planes y límites (bloqueante)
3. **Bridge tercero** - Configurar Runtime Bridge client (habilitador)
4. **Consumidores cuarto** - Onboard One, Legal, Medical, Business (resultado)

### Estimación de Esfuerzo:

- Authorization v1.0: 2 sprints
- Licensing v1.0: 2 sprints
- Runtime Bridge: 1 sprint
- Consumer onboarding: 2 sprints
- **Total estimado: 7 sprints para v1.0 release ready**

### Riesgos de Timeline:

- 🔲 Authorization foundation stage - riesgo alto de bloqueo
- 🟡 License limits definition - riesgo medio (puede iterar)
- 🟡 Type placeholder resolution - riesgo medio
- 🟢 Runtime Bridge config - riesgo bajo (estructura existe)