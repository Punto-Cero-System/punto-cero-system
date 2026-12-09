# Base de despliegue staging - System Runtime L2

## Alcance

Definición de referencia para desplegar `apps/system-runtime` en un entorno Docker staging.

Esta definición no modifica Runtime, Core L1, contratos ni componentes existentes.

No contiene certificados, claves, credenciales ni valores de entorno reales.

## Plataforma detectada

No se encontró:

- Kubernetes;
- Docker Compose;
- Render;
- Fly.io;
- Railway;
- Azure Container Apps/AKS;
- Helm;
- manifiestos staging.

Solo existe:

- `apps/system-runtime/Dockerfile`;
- configuración Vercel exclusiva de `apps/portal/vercel.json`;
- scripts npm/pnpm del Runtime.

Por ahora, la plataforma base recomendada es **Docker staging**.

Debe reemplazarse por el runtime de plataforma elegido más adelante sin cambiar el contenedor ni el diseño del Runtime.

## Imagen

El nombre esperado de la imagen debe ser un nombre configurable del staging:

```text
<registry>/<organization>/punto-cero-system-runtime:<version>
```

Ejemplos conceptuales:

```text
punto-cero-system-runtime:staging
punto-cero-system-runtime:<git-sha>
```

El repositorio no define actualmente un registry ni tag oficial.

La imagen debe construirse desde la raíz del workspace:

```powershell
docker build `
  -f apps/system-runtime/Dockerfile `
  -t punto-cero-system-runtime:staging `
  .
```

Este comando no se ejecutó durante esta preparación.

## Puertos

| Puerto | Uso |
|---|---|
| `3456` | HTTP Runtime L2 |

Rutas:

| Ruta | Método | Uso |
|---|---|---|
| `/health/live` | GET | Liveness |
| `/health/ready` | GET | Readiness |
| `/runtime/execute` | POST | Ejecución Runtime |

## Arquitectura de staging

```text
Consumidor
  |
  v
System Runtime L2
  |
  v
Runtime Application
  |
  v
Runtime Bridge
  |
  v
Universal Adapter
  |
  v
Core Client
  |
  v
Core L1 staging HTTPS/mTLS
```

El contenedor Runtime no debe hospedar Core L1 ni actuar como gateway por consumidor.

## Variables públicas

Estas variables no contienen secretos:

| Variable | Valor staging esperado |
|---|---|
| `NODE_ENV` | `production` |
| `RUNTIME_HOST` | `0.0.0.0` |
| `RUNTIME_PORT` | `3456` |
| `CORE_HTTP_VERSION` | Versión de transporte aprobada |
| `CORE_HTTP_TIMEOUT` | Deadline de conexión/respuesta |
| `CORE_HTTP_ENVIRONMENT` | `production` |
| `CORE_HTTP_ALLOW_INSECURE_LOOPBACK` | `false` |
| `CORE_TLS_SERVER_NAME` | SAN/hostname Core staging |

Valores definidos por infraestructura staging:

| Variable | Tipo |
|---|---|
| `CORE_HTTP_ENDPOINT` | URL pública HTTPS del Core staging |
| `CORE_TLS_CA_FILE` | Ruta a CA montada |
| `CORE_TLS_CLIENT_CERT_FILE` | Ruta opcional a certificado Runtime |
| `CORE_TLS_CLIENT_KEY_FILE` | Ruta opcional a clave Runtime |

`CORE_TLS_CLIENT_CERT_FILE` y `CORE_TLS_CLIENT_KEY_FILE` deben configurarse juntas.

No deben copiarse secretos dentro de la imagen.

## Secretos requeridos

| Secreto externo | Propósito | Destino recomendado |
|---|---|---|
| CA Core | Verificar servidor Core | `/run/secrets/core-ca.pem` |
| Certificado Runtime | Identidad cliente mTLS | `/run/secrets/runtime-client.pem` |
| Clave privada Runtime | Autenticación de identidad cliente | `/run/secrets/runtime-client-key.pem` |

El volumen o Secret Manager debe montarlos como archivos legibles por el usuario `node`.

No se deben agregar archivos PEM al Docker build context ni al repositorio.

## Probes

### Liveness

```text
GET /health/live
```

Respuesta esperada:

- proceso HTTP vivo;
- no valida Core;
- estado mínimo `200`.

### Readiness

```text
GET /health/ready
```

Debe devolver `200` únicamente cuando:

- composición Runtime inicializada;
- Core endpoint configurado;
- HTTPS habilitado;
- CA disponible;
- server name disponible;
- certificado/key mTLS válidos si mTLS está activo;
- Core staging accesible;
- gates gubernamentales restantes disponibles.

Debe devolver `503` mientras falte cualquier condición.

Mientras no exista bootstrap gobernado, `/health/ready` debe permanecer bloqueado.

## Dockerfile

Estado actual:

- define puerto;
- define usuario no root;
- compila workspace;
- ejecuta `pnpm --filter punto-cero-system-runtime start`;
- no define healthcheck;
- no monta secretos;
- no define variables TLS;
- no usa endpoint Core externo;
- no restringe recursos.

No debe modificarse en esta fase sin una decisión de staging.

## Comando staging

Ejemplo conceptual:

```powershell
docker run --rm `
  --name punto-cero-system-runtime `
  --read-only `
  -p 3456:3456 `
  -e NODE_ENV=production `
  -e RUNTIME_HOST=0.0.0.0 `
  -e RUNTIME_PORT=3456 `
  -e CORE_HTTP_ENDPOINT=https://core-staging.example.com `
  -e CORE_HTTP_VERSION=1 `
  -e CORE_HTTP_TIMEOUT=3000 `
  -e CORE_HTTP_ENVIRONMENT=production `
  -e CORE_HTTP_ALLOW_INSECURE_LOOPBACK=false `
  -e CORE_TLS_CA_FILE=/run/secrets/core-ca.pem `
  -e CORE_TLS_SERVER_NAME=core-staging.example.com `
  -e CORE_TLS_CLIENT_CERT_FILE=/run/secrets/runtime-client.pem `
  -e CORE_TLS_CLIENT_KEY_FILE=/run/secrets/runtime-client-key.pem `
  -v /staging/secrets/core-ca.pem:/run/secrets/core-ca.pem:ro `
  -v /staging/secrets/runtime-client.pem:/run/secrets/runtime-client.pem:ro `
  -v /staging/secrets/runtime-client-key.pem:/run/secrets/runtime-client-key.pem:ro `
  punto-cero-system-runtime:staging
```

Los valores son placeholders; no representan endpoints ni secretos reales.

## Orden de despliegue

1. Aprobar Core staging.
2. Configurar DNS y HTTPS Core.
3. Emitir e instalar CA Core.
4. Emitir certificado Runtime.
5. Montar secretos fuera del repositorio.
6. Configurar variables públicas.
7. Desplegar Runtime.
8. Validar liveness.
9. Validar readiness.
10. Validar handshake mTLS.
11. Ejecutar una solicitud controlada `POST /runtime/execute`.
12. Confirmar respuesta Core sin ambigüedad.
13. Revisar logs y correlación.

No desplegar Runtime como ready si el handshake no fue probado.

## Bloqueadores externos

- No existe plataforma staging seleccionada.
- No existe Docker registry confirmado.
- No existe DNS Core staging.
- No existe endpoint Core HTTPS.
- No existen secretos externos.
- No existe certificado Runtime.
- No existe trust bundle real.
- No existe identidad Runtime aprobada en Core.
- No existe health ready gobernado.
- No existe manifiesto CI/CD staging.
- No existe observabilidad staging.

## Resultado

La base Docker de staging está documentada, pero el despliegue no puede considerarse preparado hasta cerrar trust, Core staging y readiness gobernado.
