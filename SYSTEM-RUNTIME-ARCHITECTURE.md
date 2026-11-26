# SYSTEM RUNTIME ARCHITECTURE — Punto Cero System

> Documento de decisión arquitectónica. Sin cambios de código.
> Estado: PROPUESTA (pendiente de aprobación).

## 1. Estado actual encontrado en Legal

En `Punto Cero Legal`, los componentes del System Runtime Foundation viven bajo
`system/core/`, separados del `backend/` (congelado) y de las verticales:

```
Legal/system/core/
├── __init__.py
├── consumer_registry/
│   ├── __init__.py
│   ├── contract.py          (ConsumerRegistryContract, ConsumerResolution, ...)
│   └── registry.py          (ConsumerRegistry)
├── gateway/
│   ├── __init__.py
│   ├── contract.py          (GatewayContract, AdmissionResult, Solicitud, ...)
│   └── gateway.py           (Gateway)
├── capability/
│   ├── __init__.py
│   ├── contract.py          (CapabilityContract, CapabilityResolution, ...)
│   └── runtime.py           (CapabilityRegistry)
├── integration/
│   ├── __init__.py
│   ├── contract.py          (IntegrationContract, ...)
│   └── runtime.py           (IntegrationRuntime)
├── context/
│   ├── __init__.py
│   ├── contract.py          (ContextContract, BuiltContext, ContextResolution, ...)
│   └── runtime.py           (ContextRuntime)
├── identity/
├── authorization/
├── audit/
├── deployment/
├── health/
├── notification/
├── observability/
├── recovery/
├── release/
├── rollback/
├── runtime_configuration/
└── ... (otros dominios)
```

Propiedades comunes de estos módulos (S5.9 / S6.3):

- Agnósticos de dominio y de vertical (no importan `backend/` ni verticales).
- Sin estado entre invocaciones (fail-closed, deterministas).
- Dependencia unidireccional: solo biblioteca estándar + contratos propios (`.contract`).
- Cada dominio es un paquete con `contract.py` + implementación + tests.
- Autoridad arquitectónica: `system/runtime/` (S5.1–S5.9). Ninguna implementación
  redefine esos contratos.

En el repositorio destino `punto-cero-system`, NO existe un paquete `system/`.
La estructura actual es:

```
punto-cero-system/
├── backend/          (models/, services/, ...)   <- migración en curso
├── packages/         (TS: context-engine, consumer-registry, core-client, ...)
├── core/, gateway/, consumers/, capabilities/, contracts/, identity/, ...  (placeholders con README)
├── tests/
└── docs/
```

Los directorios top-level `core/`, `gateway/`, `consumers/`, etc. están vacíos
(solo README). No hay código Python migrado ahí.

Conclusión de auditoría: los componentes del BLOQUE 5 NO existen como
`backend/services/*.py` en Legal. Viven en `system/core/` como paquetes
independientes. Migrarlos requiere decidir dónde ubicar ese paquete en el destino.

## 2. Evaluación de opciones

### Opción A — `backend/system/core/`

Recrear `system/core/` dentro de `backend/`:

```
punto-cero-system/backend/
├── models/
├── services/
└── system/
    └── core/
        ├── consumer_registry/
        ├── gateway/
        ├── capability/
        ├── integration/
        └── context/
```

- **Ventajas:** convive con el backend existente; imports absolutos `backend.system.core.*`;
  no toca la estructura top-level del repo.
- **Desventajas:** mezcla el Core Runtime (agnóstico) con el backend de producto;
  rompe la separación `system/` vs `backend/` que Legal mantiene explícitamente;
  los módulos son agnósticos y no deberían vivir dentro de `backend/`.
- **Veredicto:** ⚠️ Funcional pero arquitectónicamente inconsistente con el origen.

### Opción B — `backend/services/` + `backend/models/` (patrón actual)

Aplanar cada paquete en dos archivos (`<dominio>_runtime.py` + `<dominio>_contract.py`)
bajo `backend/services/` y `backend/models/`:

```
punto-cero-system/backend/
├── models/
│   ├── consumer_registry_contract.py
│   ├── gateway_contract.py
│   ├── capability_contract.py
│   └── ...
└── services/
    ├── consumer_registry.py
    ├── system_gateway.py
    ├── capability_runtime.py
    └── ...
```

- **Ventajas:** reutiliza el patrón ya establecido en los 26 componentes migrados;
  imports duales `models.X` / `backend.models.X` ya probados; sin nueva estructura.
- **Desventajas:** rompe la unidad paquete/contrato/implementación; requiere reescribir
  imports relativos (`.contract`) a absolutos; mayor refactor que "verbatím".
- **Veredicto:** ⚠️ Coherente con la migración en curso, pero refactor estructural.

### Opción C — `packages/system-runtime/` (monorepo package)

Crear un paquete Python independiente en `packages/`, paralelo a `context-engine`,
`consumer-registry` (TS), `core-client`:

```
punto-cero-system/packages/system-runtime/
├── pyproject.toml
├── src/system_runtime/
│   ├── __init__.py
│   ├── consumer_registry/
│   │   ├── __init__.py
│   │   ├── contract.py
│   │   └── registry.py
│   ├── gateway/
│   │   ├── __init__.py
│   │   ├── contract.py
│   │   └── gateway.py
│   ├── capability/
│   ├── integration/
│   └── context/
└── tests/
```

- **Ventajas:** preserva la estructura de paquete del origen (1:1); los módulos son
  agnósticos y merecen ser un paquete independiente; el repo ya tiene `packages/`
  como hogar de paquetes reutilizables; evita mezclar Core Runtime con `backend/`.
- **Desventajas:** nuevo paquete Python en un monorepo mayormente TS; requiere
  configuración de build/test (pyproject, pytest) y wiring con el backend.
- **Veredicto:** ✅ Más fiel al origen y a la separación arquitectónica.

## 3. Recomendación arquitectónica

**Opción C — `packages/system-runtime/`** como paquete Python independiente.

Justificación:
1. Los módulos del System Runtime son, por definición (S5.9), agnósticos de dominio,
   de vertical y de tecnología. No pertenecen a `backend/` (que es el producto).
2. Legal los mantiene en `system/core/`, separados de `backend/`. Replicar esa
   separación en el destino preserva la autoridad arquitectónica.
3. El destino ya tiene `packages/` como hogar de paquetes reutilizables
   (`context-engine`, `consumer-registry`, `core-client`, `universal-adapter`).
   Un paquete `system-runtime` encaja sin fricción.
4. Evita contaminar `backend/services/` con runtime de Core que no es servicio de
   producto, y evita duplicar contratos.
5. Permite migración verbatím (paquete 1:1), respetando la regla "no refactorizar".

Opción A se descarta por mezclar capas. Opción B se descarta por forzar refactor
estructural y romper la unidad contrato/implementación.

## 4. Estructura propuesta de carpetas

```
punto-cero-system/
├── packages/
│   ├── system-runtime/                    <- NUEVO
│   │   ├── pyproject.toml
│   │   ├── src/
│   │   │   └── system_runtime/
│   │   │       ├── __init__.py
│   │   │       ├── consumer_registry/
│   │   │       │   ├── __init__.py
│   │   │       │   ├── contract.py
│   │   │       │   └── registry.py
│   │   │       ├── gateway/
│   │   │       │   ├── __init__.py
│   │   │       │   ├── contract.py
│   │   │       │   └── gateway.py
│   │   │       ├── capability/
│   │   │       │   ├── __init__.py
│   │   │       │   ├── contract.py
│   │   │       │   └── runtime.py
│   │   │       ├── integration/
│   │   │       │   ├── __init__.py
│   │   │       │   ├── contract.py
│   │   │       │   └── runtime.py
│   │   │       └── context/
│   │   │           ├── __init__.py
│   │   │           ├── contract.py
│   │   │           └── runtime.py
│   │   └── tests/
│   ├── context-engine/
│   ├── consumer-registry/                 (TS, existente)
│   ├── core-client/
│   └── universal-adapter/
├── backend/                               (sin cambios en esta decisión)
└── ...
```

Notas:
- Los nombres de paquetes Python usan `snake_case` (`system_runtime`).
- Cada dominio conserva su `contract.py` + implementación, migración 1:1.
- `backend/` sigue siendo el hogar de `models/` y `services/` (Core L1 / System Layer
  ya migrados). El System Runtime NO se mezcla con `backend/`.

## 5. Dependencias permitidas

### System Runtime PUEDE depender de:

- `contracts` (contratos compartidos del monorepo).
- `core-client` (cliente del Core).
- `context-engine` (motor de contexto).
- `identity` (IdentityContext, identidad universal).
- `authorization` (Authorization Foundation, Capability Registry).
- Biblioteca estándar de Python.

### System Runtime NO PUEDE depender de:

- `Legal` (ningún módulo de `backend/` de Legal ni verticales jurídicas).
- `Medical` (ninguna lógica médica).
- `Business` (ninguna lógica de negocio).
- `One` (ninguna lógica de One).
- `backend/` del producto (services/models de negocio).

Regla: si un módulo del System Runtime necesita algo de `backend/`, ese algo
debe extraerse primero a un contrato universal (en `contracts/` o en el propio
paquete) antes de importarlo. El System Runtime solo consume contratos, nunca
implementaciones de producto.

## 6. Plan de migración posterior (BLOQUE 5)

Una vez aprobada la ubicación (`packages/system-runtime/`):

1. Crear el esqueleto del paquete (`pyproject.toml`, `src/system_runtime/`, tests).
2. Migrar por dominio, en este orden (de menos a más dependencias):
   1. `gateway` (sin dependencias internas).
   2. `consumer_registry` (depende solo de su contract).
   3. `capability` (depende solo de su contract).
   4. `context` (depende de contratos de consumer_registry e identity, duck-typed).
   5. `integration` (depende de capability + context).
3. Para cada dominio:
   - Copiar `contract.py` + implementación verbatím.
   - Adaptar imports relativos (`.contract`) → absolutos (`system_runtime.<dominio>.contract`).
   - Agregar constantes de separación `CORE_*_TYPES` / `SYSTEM_*_TYPES` / `VERTICAL_*_TYPES`.
   - Agregar `__all__`.
   - Validar `py_compile`, import, instanciación, sin imports Legal.
4. Conectar el paquete con `backend/` mediante adapters (no imports directos de
   producto → System Runtime).
5. Validar el flujo completo:
   `Gateway.admitir -> ConsumerRegistry.resolver -> ContextRuntime.construir
    -> CapabilityRegistry.resolver`.

## Restricciones aplicadas en este documento

- No se movieron archivos.
- No se copió código.
- No se modificaron imports.
- No se crearon commits.
- No se creó ningún archivo de código; solo este documento de arquitectura.

## Estado

**PROPUESTA — pendiente de aprobación.**
No se ejecutará migración hasta recibir aprobación explícita de la estructura propuesta.
