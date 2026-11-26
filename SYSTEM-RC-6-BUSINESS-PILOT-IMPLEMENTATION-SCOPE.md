# SYSTEM-RC-6 — BUSINESS PILOT IMPLEMENTATION SCOPE

## FASE 2 — Scope del piloto

### Alcance exacto del piloto:

#### INCLUYE:

- Validación de identidad
- Validación de consumer registry
- Validación de capabilities
- Validación authorization
- Validación licensing
- Validación runtime flow
- Trazabilidad de ejecución

#### NO INCLUYE:

- Cambios internos de Business
- Nuevos módulos comerciales
- Migración de datos
- Integración Medical
- Integración Legal
- Integración One
- Integración System AI

### Flujo esperado:

Business ↓ Universal Adapter ↓ Runtime Bridge ↓ Authorization ↓ Licensing ↓ System Core

### Responsabilidades:

- **Punto Cero Business**: Solicita capabilities, consume resultados
- **Universal Adapter**: Valida consumer + contexto, normalización
- **Runtime Bridge**: Transformación de requests/responses, coordinación de servicios Core
- **Authorization**: Validación de AuthorizationDecision
- **Licensing**: Validación de LicensePlan/Limits/Status
- **System Core**: Decisiones finales, ejecución

### Dependencias:

- **Business → Core contracts**: Consumer, Context, Capability, ContractMetadata
- **Business → Authorization**: AuthorizationDecision, foundation stage detection
- **Business → Licensing**: LicensePlan, LicenseLimits, LicenseStatus
- **Business → Runtime Bridge**: BridgeClient, RuntimeRequest, RuntimeResponse

### Criterios de aceptación:

- [ ] Flujo completo Business probado
- [ ] Business READY estado confirmado
- [ ] Sin modificaciones a otros consumidores
- [ ] Roadmap G5-next steps documentado para Medical/Legal/One/System AI
- [ ] Sin breaking changes no documentados
- [ ] Arquitectura Core → Consumers preservada
- [ ] Sin commits sin aprobación