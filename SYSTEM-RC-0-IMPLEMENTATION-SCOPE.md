# SYSTEM-RC-0 — IMPLEMENTATION SCOPE

## RC-1 Contract Stabilization

### Objetivos:

- **Contracts 1.0**: Migrar placeholders %type%, %itype% a enums/types concretos
- **Resolvers de placeholders**: Actualizar todos los %type%, %itype%, %status% en contracts/types/
- **Version alignment**: Alinear contracts 0.1.0 con core-client 1.0.0

### Dependencias:

- G1: Version Alignment Audit completada
- Sin modificaciones a consumidores

### Criterios de aceptación:

- [ ] Placeholders %type%, %itype% resueltos con enums/types concretos
- [ ] Interfaces públicas estabilizadas (Consumer, Context, Capability, etc.)
- [ ] Documentación de breaking changes realizada
- [ ] core-client version alineada a 1.0.0

---

## RC-2 Authorization Foundation

### Objetivos:

- **AuthorizationRequest**: modelo definido con consumerId, consumerType, capability, context
- **PolicyEvaluation**: modelo definido con policyId, consumerType, capability, context, rulesApplied
- **AuthorizationDecision**: modelo definido con decision, reason, consumerId, capability, contextEnriched, foundationStage
- **AuthorizationResult**: modelo definido con success, authorization, consumerId, capability, traceId, executedAt

### Dependencias:

- G2: Authorization Foundation Design completada
- Sin modificaciones a consumidores

### Criterios de aceptación:

- [ ] Los 4 modelos de Authorization definidos y documentados
- [ ] Flujo Identity → Capability → Context → Authorization → Decision validado conceptualmente
- [ ] Integración con licensing foundation (G3) documentada
- [ ] Sin cambios en consumidores One, Legal, Medical, Business, System AI

---

## RC-3 Licensing Foundation

### Objetivos:

- **LicensePlan**: id (open/pro/enterprise/custom), name, tier, features, price, billingCycle
- **LicenseLimits**: maxWorkspaces, maxCapabilitiesPerWorkspace, maxConsumersPerWorkspace, quotaPerPeriod, features, aiUsageLimits?
- **LicenseStatus**: plan, status (active/trial/expired/suspended/cancelled), startedAt, expiresAt, consumed, remaining

### Dependencias:

- G3: Licensing Foundation Design completada
- Sin modificaciones a consumidores

### Criterios de aceptación:

- [ ] Los 3 interfaces (LicensePlan, LicenseLimits, LicenseStatus) definidos y documentados
- [ ] Defaults por plan definidos (open/pro/enterprise/custom)
- [ ] LicenseStatus defaults por estado definidos
- [ ] Consumer licensing flow v1.0 documentado
- [ ] Sin cambios en consumidores One, Legal, Medical, Business, System AI

---

## RC-4 Runtime Bridge

### Objetivos:

- **Adapter comunicación**: toRuntimeRequest y toAdapterResponse mapping functions implementadas
- **Runtime execution flow**: probado Business piloto
- **Error handling**: BridgeError definido y flujos de error manejados

### Dependencias:

- G4: Runtime Bridge Design completada
- RC-1: Contract Stabilization completada
- RC-2: Authorization Foundation completada
- RC-3: Licensing Foundation completada

### Criterios de aceptación:

- [ ] RuntimeBridge client placeholder configurado en universal-adapter
- [ ] toRuntimeRequest y toAdapterResponse implementadas
- [ ] Flujo end-to-end probado con Business consumidor
- [ ] Authorization integration con foundation stage detection
- [ ] Licensing integration con LicensePlan/Limits/Status check
- [ ] Sin cambios en consumidores One, Legal, Medical, Business, System AI

---

## RC-5 Business Pilot

### Objetivos:

- **Primera validación**: Punto Cero Business
- **Objetivo**: Validar flujo end-to-end Business desde licensing check → capability gating → authorization → execution
- **Alcance limitado**: Solo Business, sin Medical, Legal, One, System AI

### Dependencias:

- RC-1: Contract Stabilization completada
- RC-2: Authorization Foundation completada
- RC-3: Licensing Foundation completada
- RC-4: Runtime Bridge pilot implementado

### Criterios de aceptación:

- [ ] Flujo completo Business: licensing check → capability gating → authorization → execution probado
- [ ] Business consumidor READY estado confirmado
- [ ] Sin modificaciones a otros consumidores
- [ ] Roadmap G5-next steps documentado para Medical/Legal/One/System AI

## NO incluir:

- Medical integration
- Legal migration
- One activation
- System AI activation
"""