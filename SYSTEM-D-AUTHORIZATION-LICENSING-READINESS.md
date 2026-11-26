# SYSTEM-D — AUTHORIZATION & LICENSING READINESS v1.0

## Authorization Contract v1.0

### Estado Actual: Parcial

### Bloqueadores:

1. **Foundation stage not available** - universal-adapter retorna deny automático
2. **No policies explícitas** - fallo-cerrado cuando foundation stage ausente
3. **Consumer externo sin ruta definida** - authorization decision sin contexto informado

### Minimum v1.0 Requerido:

```typescript
export interface AuthorizationDecision {
  decision: 'allowed' | 'denied';
  reason: string;
  consumerId: string;
  capability: string;
  contextEnriched: boolean;
  foundationStage: boolean;
  policyId?: string;
}

export interface AuthorizationPolicy {
  id: string;
  name: string;
  description: string;
  effect: 'allow' | 'deny';
  condition: {
    minimumCapabilityLevel: string;
    requiredContext: Record<string, unknown>;
    excludedConsumers?: string[];
  };
  priority: number;
  version: string;
}
```

### Ruta para desbloquear:

1. Definir policies explícitas (empezar con allowlist controlado)
2. Implementar foundation stage detection en adapter
3. Mapear capability level a authorization decision
4. Enriquecer contexto antes de decisión de authorization

---

## Licensing Contract v1.0

### Estado Actual: Parcial

### Planes Definidos:

- `open` - Licencia abierta
- `pro` - Licencia Pro
- `enterprise` - Licencia Enterprise
- `custom` - Licencia Custom

### Faltantes:

- ❌ Límites explícitos de consumo por vertical
- ❌ Límites de quota por período
- ❌ Límites de features por plan
- ❌ Consumo rastreado y reportado

### Minimum v1.0 Requerido:

```typescript
export interface LicensePlan {
  id: 'open' | 'pro' | 'enterprise' | 'custom';
  name: string;
  description: string;
  price?: number;
  billingCycle: 'monthly' | 'annual';
}

export interface LicenseLimits {
  maxConsumers: number;
  maxCapabilitiesPerConsumer: number;
  quotaPerPeriod: {
    interval: 'day' | 'week' | 'month';
    limit: number;
    resetTime: string;
  };
  features: Record<string, boolean>;
}

export interface LicenseStatus {
  plan: LicensePlan;
  status: 'active' | 'expired' | 'trial' | 'suspended';
  startedAt: string;
  expiresAt?: string;
  consumed: {
    capabilities: number;
    consumers: number;
    quota: number;
  };
  remaining: {
    capabilities: number;
    consumers: number;
    quota: number;
  };
}
```

### Validación por Vertical:

- Legal: requirements documented
- Medical: requirements documented
- Business: requirements documented
- One: requirements partial

### Ruta para desbloquear:

1. Definir LicensePlan types v1.0
2. Definir LicenseLimits por plan (open/pro/enterprise/custom)
3. Implementar status tracking (consumed/remaining)
4. Validar límites por vertical (Legal/Medical/Business/One)
5. Reportes de consumo y quota