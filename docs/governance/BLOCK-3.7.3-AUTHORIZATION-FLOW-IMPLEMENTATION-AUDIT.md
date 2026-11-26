# Block 3.7.3 — Authorization Flow Implementation Audit

**Fecha:** 2026-11-04  
**Base de datos de validación:** `punto_cero_system`, PostgreSQL 16, contenedor `punto-cero-postgres`.

## 1. Estado y matriz de flujo

| Flujo | Existe tras esta implementación | Falta / limitación |
|---|---|---|
| Identity | `findByUserIdCore` resuelve identidad y estado desde PostgreSQL; se conserva el UUID interno para auditoría. | No hay `provider_reference` en la tabla `identities`; el resolver usa el `user_id_core` como referencia estable. Identidad inexistente puede producir grant DENY, pero no audit event: `audit_events.aggregate_id` requiere un UUID de identidad válido. |
| Organization | `findByReference`; se verifica estado activo. | No se agrega otro origen de ownership ni se cambia el modelo existente. |
| Workspace | `findByReference`; se verifica estado activo y asociación con la organización solicitada. | Ninguna para esta consulta. |
| Membership | Se buscan memberships de organización y workspace por identidad; se exigen ambas y se pasan scope, roles y vigencia al engine. | La asignación de workspace falta en los fixtures actuales; Block 3.8 debe contar con datos válidos. |
| License | Se buscan licencias de la organización y se requiere la capability antes de continuar. | Las licencias múltiples se toman por primera coincidencia; el engine valida estado y vigencia. |
| Entitlement | Se consulta por workspace/capability y se filtra por license. | El repository no filtra license en SQL; el resolver realiza el filtro en memoria. |
| Consumer | Se resuelve por `consumer_id`, se valida estado/tipo y se registra en el `ConsumerRegistry` utilizado por el engine. | El fixture actual `test.consumer.2` tiene `consumer_type = '1.0.0'`, inválido como tipo de consumer; el E2E lo normaliza solo dentro de una transacción revertida. |
| Grant | El resultado `allowed/denied` se persiste usando `GrantRepository.insert` como `ALLOW/DENY`. | `policy_id` del esquema es UUID con FK autorreferente, pero `AuthorizationEngine.policyId` es una referencia de política; se guarda `null` para no insertar un ID incompatible. El `grant_id` generado no forma parte del output público existente. |
| Audit | Los resultados con identidad resuelta se escriben en `audit_events` como `event_type = authorization`, con decisión y contexto no sensible en metadata. | No se escribe audit event para identidad desconocida, porque no existe `aggregate_id` UUID que satisfaga la FK. La inserción de grant y audit no está envuelta por el resolver en una transacción; si la segunda escritura falla, el error se propaga. |

## 2. Integración y comportamiento

- `PostgresAuthorizationResolver` usa los métodos existentes de los repositories mediante dependencias inyectadas; no se añadieron módulos ni métodos a repositorios.
- La evidencia se mapea a `CoreAuthorizationInput` y se envía a `AuthorizationEngine.authorizeCore()`. El resolver traduce `policyId` a la propiedad de salida existente `policy_id`.
- Para conservar la interfaz de entrada existente, `action` se deriva del último segmento de `capability_reference` (por ejemplo, `system.context.read` → `read`); el resolver genera `request_id`, usa `{}` como payload y asigna timestamp actual. Este convenio no sustituye un request completo si el dominio necesita acción/payload explícitos.
- La autorización se mantiene fail-closed: faltan dependencias, membresías, licencia, entitlement, consumidor o assignment ⇒ DENY. Errores SQL/persistencia se propagan; no se convierten en éxito.
- Sin `ConsumerAssignmentResolver` configurado no se permite el ALLOW. La regla de autorización también debe estar configurada explícitamente en el `AuthorizationEngine`; no se crea una regla implícita.

## 3. Archivos modificados

- [PostgresAuthorizationResolver.ts](../../packages/consumer-registry/src/authorization/PostgresAuthorizationResolver.ts): integración con repositories, mapeo de evidencia a `authorizeCore`, cierre seguro y persistencia de grant/audit.
- [e2e-authorization-certification.test.ts](../../packages/infrastructure/postgres/tests/e2e-authorization-certification.test.ts): se creó la prueba de integración PostgreSQL.
- [BLOCK-3.7.3-AUTHORIZATION-FLOW-IMPLEMENTATION-AUDIT.md](./BLOCK-3.7.3-AUTHORIZATION-FLOW-IMPLEMENTATION-AUDIT.md): este reporte.

No se modificaron AuthorizationEngine, contratos, Core Engine, migraciones, seeds, verticales ni aplicaciones.

## 4. Validaciones ejecutadas

1. **TypeScript targeted check** (`tsc --noEmit --target ES2022 --module commonjs --moduleResolution node --strict --esModuleInterop --skipLibCheck` sobre resolver y E2E): PASS, exit code 0.
2. **Connection test** (`packages/infrastructure/postgres/node_modules/.bin/vitest.cmd run packages/infrastructure/postgres/tests/connection.test.ts`): PASS, 1 archivo y 5/5 tests, exit code 0.
3. **Authorization E2E** (`packages/infrastructure/postgres/node_modules/.bin/vitest.cmd run packages/infrastructure/postgres/tests/e2e-authorization-certification.test.ts`): PASS, 1 archivo y 5/5 tests, exit code 0. Se ejecutó solo después de pasar connection test.
4. El E2E usa una política explícita y un `ConsumerAssignmentResolver` de prueba en memoria. Identity, organization, workspace, memberships, license, entitlement, consumer, grant y audit se consultan/escriben contra PostgreSQL. Las correcciones temporales de consumer type/roles y la membership de workspace se hicieron dentro de una transacción revertida.
5. Se verificó después de las pruebas que `consumer_type` volvió a `1.0.0`, los roles volvieron a `[]`, no quedaron memberships temporales, grants ALLOW ni audit events de prueba.

## 5. Riesgos pendientes

- Las migraciones 001–013 no persisten una asignación de consumer-workspace ni reglas explícitas de autorización. Por lo tanto, el ALLOW de la prueba no certifica una cadena de autorización íntegramente respaldada por PostgreSQL: usa esas dos dependencias inyectadas.
- El fixture de consumer requiere corregir su semilla en una tarea autorizada; no se cambió la seed.
- La ausencia de identidad impide guardar `audit_events` con el esquema actual.
- `action` y payload no forman parte del input público existente del resolver; `action` se deriva de la capability y payload se deja vacío.
- Las escrituras de grant y audit no son atómicas dentro del resolver.

## Clasificación final

**BLOCKED_BY_MISSING_REPOSITORY**

La integración y el E2E de este bloque están implementados y pasan, pero falta una fuente persistente para `ConsumerAssignment` (y una fuente durable/configurada para las reglas de política). El E2E demuestra la ruta de resolución PostgreSQL y el fail-closed, no una certificación completa del runtime con todas las autoridades persistidas. No declarar `READY_FOR_BLOCK_3.8` hasta resolver este bloqueo dentro de las restricciones de arquitectura y contratos.
