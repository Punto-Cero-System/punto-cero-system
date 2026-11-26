# POSTGRESQL READINESS AUDIT — BLOQUE 1 Y BLOQUE 2

**Proyecto:** Punto Cero System  
**Repositorio:** `C:\Users\darwi\punto-cero-system`  
**Base de datos:** `punto_cero_system` (PostgreSQL 16.15 via Docker)  
**Auditoría de solo lectura — sin modificaciones a archivos, base de datos ni dependencias**

---
## 1. INSPECCIÓN DE `packages/infrastructure/postgres/

### Estructura verificada

```
packages/infrastructure/postgres/
├── migrations/          ← 11 migraciones (001–011) + índices + README
├── src/
│   ├── config.ts        ← Carga configuración desde variables de entorno
│   ├── connection.ts   ← Pool singleton pg, adquisición/liberación de clientes
│   ├── index.ts        ← Exportación de conexión, configuración y repositorios
│   └── repositories/   ← 9 repositorios PostgreSQL + base.ts
```

### Nueve repositorios identificados (exportados desde `src/repositories/index.ts`):

| Repositorio | Tabla | Interfaz Adapter |
|-------------|-------|------------------|
| **IdentityRepository** | `identities` | `findById`, `findByUserIdCore`, `exists`, `updateStatus` |
| **OrganizationRepository** | `organizations` | `findById`, `findByReference`, `findByOwner`, `exists`, `updateStatus` |
| **WorkspaceRepository** | `workspaces` | `findById`, `findByReference`, `findByOrganization`, `exists`, `updateStatus` |
| **MembershipRepository** | `memberships` | `findById`, `findByReference`, `findByIdentityAndOrganization`, `findByIdentityAndWorkspace`, `exists` |
| **LicenseRepository** | `licenses` | `findById`, `findByReference`, `findByOrganization`, `exists`, `updateStatus` |
| **EntitlementRepository** | `entitlements` | `findById`, `findByReference`, `findByWorkspaceAndCapability`, `exists` |
| **ConsumerRepository** | `consumers` | `findById`, `findByConsumerId`, `insert`, `updateStatus`, `exists`, `existsByConsumerId` |
| **GrantRepository** | `grants` | `findById`, `findByGrantId`, `insert`, `exists` |
| **AuditRepository** | `audit_events` | `insert`, `query` (with filters) |

### Base repository

`base.ts` provee `executeQuery(text, params)` y `toSnakeCase(str)`. Todos los repositorios extienden `BaseRepository` y reciben un `PoolClient` inyectado en el constructor.

### Migraciones 001–011

Todas las migraciones existen en `migrations/`:

| Migración | Tabla | Propósito |
|-----------|-------|-----------|
| 001 | identities | Identity store (base) |
| 002 | identity_providers | Links auth providers to identities |
| 003 | identity_mappings | Legacy → canonical mapping |
| 004 | organizations | Universal organizations |
| 005 | workspaces | Universal workspaces |
| 006 | memberships | Identity–org–workspace mapping |
| 007 | licenses | Org-scoped licenses |
| 008 | entitlements | Workspace+license capabilities |
| 009 | consumers | Registered consumers |
| 010 | grants | Execution grants |
| 011 | audit_events | Append-only audit trail |

**Mecanismo de ejecución documentado:** `psql -U punto_cero -d punto_cero_system -f migrations/MIGRATIONS_INDEX.sql`  
**Advertencia:** La auditoría establece que **no se ejecutarán migraciones** en esta etapa.

### Migración index (`MIGRATIONS_INDEX.sql`)

```
\\i migrations/001_create_identities.sql
\\i migrations/002_create_identity_providers.sql
...
\\i migrations/011_create_audit_events.sql
```

---
## 2. CONFIGURACIÓN DE CONEXIÓN Y VARIABLES DE ENTORNO

### `config.ts`

```typescript
export interface PostgresConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
}

export interface PostgresPoolConfig {
  max: number;
  min: number;
  idleTimeoutMillis: number;
  connectionTimeoutMillis: number;
}

export function loadPostgresConfig(): PostgresConfig {
  return {
    host: process.env.PG_HOST ?? 'localhost',
    port: parseInt(process.env.PG_PORT ?? '5432', 10),
    database: process.env.PG_DATABASE ?? 'punto_cero_system',
    user: process.env.PG_USER ?? 'punto_cero',
    password: process.env.PG_PASSWORD ?? '',
  };
}

export function loadPostgresPoolConfig(): PostgresPoolConfig {
  return {
    max: parseInt(process.env.PG_POOL_MAX ?? '10', 10),
    min: parseInt(process.env.PG_POOL_MIN ?? '2', 10),
    idleTimeoutMillis: parseInt(process.env.PG_POOL_IDLE_TIMEOUT ?? '30000', 10),
    connectionTimeoutMillis: parseInt(process.env.PG_POOL_CONNECTION_TIMEOUT ?? '5000', 10),
  };
}
```
---
## RESUMEN EJECUTIVO

| Aspecto | Veredicto |
|---------|-----------|
| Infraestructura lista | ✅ **Sí** — pool, config, repositorios, migraciones todas presentes |
| Conexión segura | ⚠️ **Parcial** — funcional via env vars, sin mecanismos de seguridad adicionales |
| Autorización conectada | ❌ **No** — `AuthorizationEngine` siempre deniega, sin injeción de repositorios PostgreSQL |
| ConsumerRegistry persistente | ❌ **No** — solo `DefaultConsumerRegistry` en-memory |
| Pruebas | ❌ **Ausentes** — ningún test unitario/infraestructura en el paquete |
| **Validación BLOQUE 1 iniciable** | ❌ **No** — pending conexión AuthorizationEngine + ConsumerRegistry backing de PostgreSQL |
| **Validación BLOQUE 2 continuable** | ❌ **No** — depende de que el BLOQUE 1 resuelva el gap de autorización |

**Siguiente paso crítico:** Conectar el `AuthorizationEngine` a los 9 repositorios PostgreSQL e inyectar evidencia resuelta en lugar de depender del `DefaultConsumerRegistry` en-memory. Sin esto, el pipeline de autorización es inutilizable y tanto el BLOQUE 1 como el BLOQUE 2 quedan bloqueados.
---
## 5. AUTORIZATIONENGINE CON REPOSITORIOS PERSISTENTES — GAP IDENTIFICADO

**Estado actual:** **Desconectado**. El `AuthorizationEngine` no está conectado a los repositorios PostgreSQL.

### `AuthorizationEngine` requisitos (desde `AuthorizationEngine.ts`)

El método `authorizeCore(input: CoreAuthorizationInput)` requiere evidencia persistente:

| Campo | Fuente en PostgreSQL | Repositorio |
|-------|----------------------|-------------|
| `identity.status` | `identities` table | `IdentityRepository` |
| `organization.status` + `owner_reference` | `organizations` table | `OrganizationRepository` |
| `workspace` reference | `workspaces` table | `WorkspaceRepository` |
| `organization_membership` + `role_references` | `memberships` table | `MembershipRepository` |
| `workspace_membership` + `role_references` | `memberships` table | `MembershipRepository` |
| `license.status` + `capability_references` | `licenses` table | `LicenseRepository` |
| `entitlement.status` + `license_reference` + `capability_reference` | `entitlements` table | `EntitlementRepository` |
| `consumer.status` + `capabilities` | `consumers` table + `registry` | `ConsumerRepository` + `ConsumerRegistry` |

### El gap crítico

`AuthorizationEngine` recibe un `ConsumerRegistry` en su constructor (actualmente `DefaultConsumerRegistry` — implementación en-memory basada en `Map`). El engine **no** inyecta ninguno de los 9 repositorios PostgreSQL. El método `authorizeCore` terminaalways deny con `'core-evidence-required'` porque no tiene acceso a los datos persistentes.

**Qué falta conectar:**

1. **Inyectar repositorios PostgreSQL** en el constructor de `AuthorizationEngine` (o crear un wrapper/service que los proporcione).
2. **Sustituir `DefaultConsumerRegistry`** por una implementación que lea de `ConsumerRepository` en la BD.
3. **Proveer evidencia resuelta** (identity, organization, workspace, memberships, licenses, entitlements, consumer) al invocar `authorizeCore()` desde el pipeline.
4. **Mapear los tipos** `IdentityReference`, `OrganizationReference`, `WorkspaceReference`, `Membership`, `LicenseReference`, `Entitlement`, `ConsumerAssignment` desde los registros de PostgreSQL.

**Riesgo de no conectar:** El `AuthorizationEngine` permanecerá en modo fail-closed (siempre DENY), haciendo imposible cualquier validación de autorización en producción. El bloqueo de validaciones del BLOQUE 1 y BLOQUE 2 se retrasará hasta que este conexión sea resuelta.

---
## 6. ¿SE PUEDE INICIAR LA VALIDACIÓN DEL BLOQUE 1?

### Evaluación actual

| Componente | Estado | Comentario |
|------------|--------|------------|
| **Infraestructura PostgreSQL** | ✅ Lista | Pool, config, 9 repositorios, 11 migraciones todos presentes |
| **Mecanismo de conexión** | ⚠️ Parcial | Pool funcional, pero sin seguridad adicional (env vars sin encriptar) |
| **Migraciones 001–011** | ✅ Presentes | Documentadas, orden indexado, sin ejecutar (restricción auditada) |
| **AuthorizationEngine conectado** | ❌ No | Siempre deniega por falta de evidencia persistente |
| **ConsumerRegistry persistente** | ❌ No | `DefaultConsumerRegistry` en-memory solo |
| **Tests** | ❌ Ausentes | Sin tests unitarios/infraestructura en el paquete |

### Determinación

**No se puede iniciar la validación real del BLOQUE 1** en el estado actual, porque:

1. El `AuthorizationEngine` no está conectado a los repositorios PostgreSQL y siempre devuelve `denied` (fail-closed por diseño al carecer de evidencia).
2. No existe un `ConsumerRegistry` backed por PostgreSQL para proveer las capacidades y estado del consumer requeridos por el engine.
3. Falta la integración de evidencia resuelta (identity, organization, workspace, memberships, licenses, entitlements, assignment) al pipeline de autorización.

**Para habilitar la validación del BLOQUE 1, se requieren estos pasos previos (fuera del scope "no modificar"):**

1. **Conectar `AuthorizationEngine` a los 9 repositorios PostgreSQL** inyectando instancias de `PoolClient` o repositorios ya inicializados.
2. **Sustituir `DefaultConsumerRegistry`** por una implementación que llame a `ConsumerRepository.findById()` / `findByConsumerId()` contra la BD.
3. **Construir el objeto `CoreAuthorizationInput`** con evidencia real traída de los repositorios antes de invocar `authorizeCore()`.
4. **Verificar que las migraciones 001–011 hayan sido aplicadas** contra la instancia Docker de PostgreSQL (comando de solo lectura: `psql -U punto_cero -d punto_cero_system -c "\dt"`).
5. **Validar que las variables de entorno PG_* apunten a la instancia Docker correcta**.

### Comandos exactos para la siguiente etapa (solo lectura, sin ejecutar):

```bash
# 1. Verificar que PostgreSQL Docker está corriendo y la BD responde
docker ps  # verificar contenedor
psql -U punto_cero -d punto_cero_system -c "SELECT current_user, current_database();"

# 2. Revisar tablas creadas (si migraciones ya fueron ejecutadas previamente)
psql -U punto_cero -d punto_cero_system -c "\dt"

# 3. Contar registros por tabla (solo lectura, verificación de integridad)
psql -U punto_cero -d punto_cero_system -c "
SELECT 'identities' AS tbl, COUNT(*) AS cnt FROM identities
UNION ALL SELECT 'organizations', COUNT(*) FROM organizations
UNION ALL SELECT 'workspaces', COUNT(*) FROM workspaces
UNION ALL SELECT 'memberships', COUNT(*) FROM memberships
UNION ALL SELECT 'licenses', COUNT(*) FROM licenses
UNION ALL SELECT 'entitlements', COUNT(*) FROM entitlements
UNION ALL SELECT 'consumers', COUNT(*) FROM consumers
UNION ALL SELECT 'grants', COUNT(*) FROM grants
UNION ALL SELECT 'audit_events', COUNT(*) FROM audit_events;
"

# 4. Verificar variables de entorno actuales
env | grep -i PG_

# 5. Validar que el pool de conexión funcione (solo prueba de ping)
psql -U punto_cero -d punto_cero_system -c "SELECT 1 AS ping;
```
```
---
## 3. MEJORAMIENTO SEGURO ENTRE INFRAESTRUCTURA Y REPOSITORIOS

**Hallazgo:** El mecanismo de conexión actual es **funcional pero no seguro por diseño**.

- Los repositorios acceden al pool a través de `BaseRepository.executeQuery()`.
- Las credenciales se leen de variables de entorno sin encriptación ni rotación.
- No hay separación de entornos (mismo usuario `punto_cero` para desarrollo/producción).
- No hay configuración de TLS/SSL en el pool de `pg`.
- No hay auditoría de acceso o rotación de credenciales.

**Recomendación:** Para producción, inyectar configuración desde un gestor de secretos (AWS Secrets Manager, HashiCorp Vault) o usar `.env` diferenciado por entorno con credenciales rotadas. **No modificar** archivos ni configuración actual en esta auditoría.

---
## 4. PRUEBAS UNITARIAS, DE INTEGRACIÓN Y POSTGRESQL

| Tipo | Estado | Ubicación / Comentario |
|------|--------|------------------------|
| **Unit tests** | ❌ Ausente | `package.json` dice `"test": "echo 'No tests yet'"`. No hay archivos de test en `packages/infrastructure/postgres/`. |
| **Integration tests** | ❌ Ausente | No hay tests de integración que conecten repositorios con la base de datos. |
| **PostgreSQL-specific** | ❌ Ausente | No hay tests que validen queries, schemas o procedimientos contra la BD real. |
| **E2E** | ❌ No verificado | Requiere que la BD esté levantada y migraciones ejecutadas (restricción de auditoría). |

**Comandos recomendados para la siguiente etapa:**

```bash
# Verificar que la BD esté respondiendo
psql -U punto_cero -d punto_cero_system -c "SELECT 1";

# Contar filas por tabla (solo lectura)
psql -U punto_cero -d punto_cero_system -c "SELECT tablename, (xpath('/row/count/text()', sqldata)/*)[1]::text::int AS row_count FROM pg_tables WHERE schemaname='public'";

# Revisar estado de migraciones pendientes (si las hubiera)
psql -U punto_cero -d punto_cero_system -c "SELECT version FROM pg_migrations; 2>/dev/null || echo 'pg_migrations no instalado';
```
```