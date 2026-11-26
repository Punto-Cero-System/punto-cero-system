# SYSTEM-G2 — AUTHORIZATION FOUNDATION DESIGN AUDIT

## FASE 3 — Integración con Capability

### Relación definida:

```
Capability
      |
      ↓ (solicitud)
Authorization
      |
      ↓ (evaluación)
Decision
      |
      ↓ (resultado)
Authorization Result
```

### Validación de quién interviene:

- **Quién solicita capacidad**: Consumer (Business/Medical/Legal/One/System AI) mediante AdapterRequest
- **Quién decide**: PolicyEvaluation sistema - usa AuthorizationDecision interface
- **Quién ejecuta**: Runtime Bridge / system-runtime - ejecutaDecision si es 'allowed'

### Mapeo capability → authorization:

- **Capability available** → **AuthorizationDecision** `contextEnriched: true` cuando capability está disponible y foundation stage presente
- **Capability not available** → **AuthorizationDecision** `decision: 'denied'` con reason informativo
- **Foundation stage ausente** → **AuthorizationDecision** `decision: 'denied'` con reason: 'Authorization foundation not available' - maintain fail-closed pero con razón informativa

---

## FASE 4 — Integración con Context

### Authorization Input fórmula:

```
Identity + Workspace + License + Context = Authorization Input
```

### Componentes sin lógica vertical:

- **Identity**: identityId, consumerType (legal/medical/business/One) - definidos en contracts/types/identity.ts
- **Workspace**: workspaceId, workspaceType (development/production/staging/testing) - definidos en contracts/types/workspace.ts
- **License**: licenseType (open/pro/enterprise/custom), licenseStatus (active/expired/trial/suspended) - definidos en Licensing Foundation (SYSTEM-G3)
- **Contexto**: userId, organizationId, workspaceId, capabilities solicitadas - definidos en contracts/src/index.ts y universal-adapter/src/adapter.ts

### Sin crear lógica vertical:

- Todos los componentes son reutilizables por cualquier consumidor
- Business/Medical/Legal/One/System AI reciben el mismo Input Structure
- Lógica vertical permanece en consumidores, no en Core authorization foundation

---

## FASE 5 — Impacto consumidores

### Business:

- Necesidades: validar capability solicitud contra license plan pro/enterprise
- Authorization Decision: necesita foundation stage o bypass controlado
- Resultado esperado: decisión informada, no fail-closed deny

### Medical:

- Necesidades: validar capability solicitud contra license plan pro/enterprise + compliance policies
- Authorization Decision: necesita foundation stage + compliance check
- Resultado esperado: decisión informada con compliance flags

### Legal:

- Necesidades: validar capability solicitud contra license plan enterprise + regulatory policies
- Authorization Decision: necesita foundation stage + legal regulatory check
- Resultado esperado: decisión informada con regulatory flags

### One:

- Necesidades: foundation stage completa + capability solicitud básica
- Authorization Decision: foundation stage detection + decisión informada
- Resultado esperado: decisión informada, foundation stage completa habilita consumo

### System AI:

- Necesidades: toda la fundación completada + enterprise licensing + AI-specific rules
- Authorization Decision: foundation stage completa + AI-specific rules + license enterprise/custom
- Resultado esperado: decisión informada, toda fundación completada, licensing enterprise/custom

### Nota importante:

- Todos los consumidores reciben el mismo AuthorizationInput Structure
- Lógica de decisión puede variar por consumidor pero Input Structure es idéntico
- Fail-closed maintain durante transición, pero con razón informativa en lugar de deny genérico

---

# Documentos requeridos

## 1. SYSTEM-G2-AUTHORIZATION-AUDIT.md

- **Estado actual**: identificado (fail-closed, sin policies, sin modelo de decisión, placeholders sin resolver)
- **Problemas**: 5 items identificados
- **Riesgos**: 2 CRITICAL, 2 HIGH, 2 MEDIUM items documentados

## 2. SYSTEM-G2-AUTHORIZATION-CONTRACT-DESIGN.md

- **Modelos propuestos**: AuthorizationRequest, PolicyEvaluation, AuthorizationDecision, AuthorizationResult
- **Interfaces**: completas, definiendo decision allow/deny con reason informativo
- **Flujo**: Identity → Capability → Context → Authorization → Decision → Authorization Result

## 3. SYSTEM-G2-AUTHORIZATION-IMPLEMENTATION-ROADMAP.md

- **Fases**: G2.1 (modelos), G2.2 (integración Capability), G2.3 (integración Context), G2.4 (foundation stage), G2.5 (consumer validation)
- **Orden**: modelos primero, integración second, foundation stage tercero, validación consumidor último
- **Dependencias**: G2.1 → G2.2 → G2.3 → G2.4 → G2.5
- **Criterios de aceptación**: AuthorizationDecision interface completada, PolicyEvaluation interface completada, foundation stage detection implementada, consumer test cases definidos

# Validación final

✅ Sin cambios de código  
✅ Sin commits  
✅ Sin migraciones  
✅ Sin cambios consumidores  
✅ Core mantiene gobierno global  
✅ Verticales mantienen sus reglas de negocio  

# Resultado esperado

SYSTEM-G2 completado cuando:

✅ Authorization v1.0 esté diseñado.
✅ La relación Identity → Capability → Context → Authorization esté definida.
✅ Exista una ruta clara para implementación futura.

No implementar hasta aprobación explícita posterior.