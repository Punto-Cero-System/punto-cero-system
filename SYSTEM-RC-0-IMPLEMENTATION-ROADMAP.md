# SYSTEM-RC-0 — RELEASE CANDIDATE IMPLEMENTATION ROADMAP

## Fases del RC

### Fase 1: Approval Gate

- **Objetivo**: Validación final antes de iniciar implementation
- **Dependencias**: G1-G5 completados
- **Riesgos**: Aprobación ejecutiva requerida
- **Criterios de aceptación**: Decision A (Approved for RC implementation) o B (Approved with conditions)
- **Rollback strategy**: Mantener documentación G1-G5 como referencia, no revertir código (no hay código modificado)

### Fase 2: Contract Stabilization

- **Objetivo**: Contracts 1.0, resolver placeholders, version alignment
- **Dependencias**: Fase 1 aprobada, G1 completada
- **Riesgos**: Placeholders sin resolver, breaking changes no documentados
- **Criterios de aceptación**:
  - [ ] placeholders resueltos
  - [ ] Interfaces públicas estabilizadas
  - [ ] Breaking changes documentados
- **Rollback strategy**: Revertir a contracts 0.1.0 si migration falla

### Fase 3: Authorization Foundation

- **Objetivo**: AuthorizationRequest, PolicyEvaluation, AuthorizationDecision, AuthorizationResult
- **Dependencias**: G2 completada, RC-1 completada
- **Riesgos**: Authorization foundation sin implementar, fail-closed persiste
- **Criterios de aceptación**:
  - [ ] 4 modelos de Authorization definidos
  - [ ] Flujo Identity → Capability → Context → Authorization → Decision validado conceptualmente
  - [ ] Integración con licensing foundation (G3) documentada
- **Rollback strategy**: Revertir a estado G2 anterior

### Fase 4: Licensing Foundation

- **Objetivo**: LicensePlan, LicenseLimits, LicenseStatus
- **Dependencias**: G3 completada, RC-1 completada
- **Riesgos**: License limits undefined, fail-closed persiste
- **Criterios de aceptación**:
  - [ ] LicensePlan, LicenseLimits, LicenseStatus definidos
  - [ ] Defaults por plan definidos
  - [ ] Consumer licensing flow v1.0 documentado
- **Rollback strategy**: Revertir a estado G3 anterior

### Fase 5: Runtime Bridge

- **Objetivo**: Adapter → Runtime communication, error handling
- **Dependencias**: RC-1, RC-2, RC-3 completadas, G4 completada
- **Riesgos**: Runtime Bridge client no configurado, TS/Python unification pendiente
- **Criterios de aceptación**:
  - [ ] RuntimeBridge client placeholder configurado
  - [ ] toRuntimeRequest/toAdapterResponse implementadas
  - [ ] Flujo end-to-end probado con Business
  - [ ] Authorization y licensing integration
- **Rollback strategy**: Revertir a estado pre-RC-4

### Fase 6: Business Pilot Integration

- **Objetivo**: Primera validación con Punto Cero Business
- **Dependencias**: Todas las fases RC-1 a RC-4 completadas
- **Riesgos**: Business READY estado confirmado, otros consumidores bloqueados
- **Criterios de aceptación**:
  - [ ] Flujo completo Business probado
  - [ ] Business READY estado confirmado
  - [ ] Otros consumidores (Medical/Legal/One/System AI) bloqueados (esperado)
  - [ ] Roadmap G5-next steps documentado
- **Rollback strategy**: Mantener estado Business READY, mantener otros consumidores bloqueados, documentación G5 como referencia

### Rollback Strategy General:

- **Fase 1**: Mantener decisión de gate (Aprobado/Condiciones)
- **Fases 2-5**: Revertir al estado anterior de cada fase
- **Fase 6**: Mantener Business READY, mantener otros consumidores en estado anterior
- **Comunicación**: Documentar todos los cambios en G1-G5 y G4

### Gobernanza de cambios:

- **Reglas para commits**: Ningún commit sin aprobación ejecutiva después de RC-0
- **Reglas para modificaciones**: 
  - Ninguna modificación a consumidores One, Legal, Medical, System AI sin aprobación ejecutiva
  - Todas las modificaciones deben documentarse en G1-G5 y G4
  - Todo cambio debe pasar por elApproval Gate validation
- **Aprobación ejecutiva requerida para**: Cualquier cambio que afecte el estado de consumidores o versionado

### Roadmap Visual:

```
Fase 1: Approval Gate       [ ]
Fase 2: Contract Stabilization    [ ]
Fase 3: Authorization Foundation    [ ]
Fase 4: Licensing Foundation    [ ]
Fase 5: Runtime Bridge       [ ]
Fase 6: Business Pilot Integration [ ]
```

### Estado actual:

- **Fase 1**: Aprobado (Decision A)
- **Fase 2**: Pendiente de inicio
- **Fase 3**: Pendiente de inicio
- **Fase 4**: Pendiente de inicio
- **Fase 5**: Pendiente de inicio
- **Fase 6**: Pendiente de inicio (Business Pilot)

### Próxima fase autorizada después de RC-0:

**Fase 2: Contract Stabilization** (después de aprobación ejecutiva de RC-0)
"""