# Runbook de ejecución staging - System Runtime L2

## 1. Objetivo

Preparar la ejecución real de staging de:

```text
Portal
  |
  v
System Runtime L2
  |
  v
Runtime Universal Adapter
  |
  v
Runtime Application
  |
  v
Core Client
  |
  v
HTTPS/mTLS
  |
  v
Core L1 staging
```

Este runbook no crea infraestructura, certificados, secretos, CI/CD, Kubernetes, Compose, Terraform ni despliegues.

## 2. Estado auditado

### Runtime

Existe `apps/system-runtime/Dockerfile`:

- base `node:22-alpine`;
- usuario no root `node`;
- puerto `3456`;
- build workspace pnpm;
- entrypoint `pnpm --filter punto-cero-system-runtime start`.

Scripts existentes:

- build: `pnpm --filter punto-cero-system-runtime build`;
- test: `pnpm --filter punto-cero-system-runtime test`;
- start: `pnpm --filter punto-cero-system-runtime start`.

### Health

Endpoints existentes:

- `GET /health/live`;
- `GET /health/ready`;
- `POST /runtime/execute`.

Ready permanece bloqueado si falta composición Core, TLS o confianza.

### Core Client

El Core Client admite:

- HTTPS;
- CA personalizada;
- certificado cliente;
- clave cliente;
- server name/SNI;
- rechazo de certificado TLS inválido;
- transporte loopback HTTP solo en test.

La comunicación está implementada con transporte Node HTTPS nativo y agente HTTPS.

No existe OIDC/JWKS ni identidad de usuario.

## 3. Arquitectura staging

```text
Consumer/Portal
  |
  v
Docker Runtime L2
  | 3456
  v
RuntimeUniversalAdapter
  |
  v
ConsumerRuntimeEntryAdapter
  |
  v
RuntimeApplication
  |
  v
RuntimeOrchestrator
  |
  v
RuntimeBridge
  |
  v
CoreExecutionAdapter
  |
  v
CoreHttpExecutionClient
  |
  v
HTTPS/mTLS
  |
  v
Core L1 staging
```

## 4. Variables requeridas

### Runtime

```text
NODE_ENV=production
RUNTIME_HOST=0.0.0.0
RUNTIME_PORT=3456
```

### Core HTTP

```text
CORE_HTTP_ENDPOINT=https://core-staging.example.com
CORE_HTTP_VERSION=1
CORE_HTTP_TIMEOUT=3000
CORE_HTTP_ENVIRONMENT=production
CORE_HTTP_ALLOW_INSECURE_LOOPBACK=false
```

`CORE_HTTP_ENDPOINT` debe apuntar al hostname HTTPS staging real.

No se deben usar valores `127.0.0.1`, HTTP o HTTP loopback en producción.

### TLS/mTLS

```text
CORE_TLS_CA_FILE=/run/secrets/core-ca.pem
CORE_TLS_SERVER_NAME=core-staging.example.com
CORE_TLS_CLIENT_CERT_FILE=/run/secrets/runtime-client.pem
CORE_TLS_CLIENT_KEY_FILE=/run/secrets/runtime-client-key.pem
```

La opción mTLS puede omitirse solo si Core staging no la requiere. En ese caso, CA y server name siguen siendo obligatorios en producción.

## 5. Secretos externos

Los secretos deben administrarse fuera del repositorio:

| Variable/ruta | Contenido |
|---|---|
| `/run/secrets/core-ca.pem` | CA trust bundle |
| `/run/secrets/runtime-client.pem` | Certificado Runtime |
| `/run/secrets/runtime-client-key.pem` | Clave privada Runtime |

No incluir:

- certificados reales;
- claves privadas reales;
- valores PEM;
- passwords;
- tokens;
- credenciales cloud.

Los archivos deben:

- montarse como solo lectura;
- ser accesibles por el usuario `node`;
- mantenerse fuera de imágenes;
- mantenerse fuera de variables no secretas;
- tener rotación definida.

## 6. Registro de imagen

El registry debe aprobarse fuera de este repositorio.

Nombre esperado:

```text
<registry>/<organization>/punto-cero-system-runtime:<sha>
```

Etiquetas razonables:

```text
staging
<git-sha>
```

No publicar credenciales o secretos dentro de la imagen.

## 7. Construcción

Ejemplo conceptual, no ejecutar hasta aprobación:

```powershell
docker build `
  -f apps/system-runtime/Dockerfile `
  -t punto-cero-system-runtime:staging `
  .
```

El Dockerfile actual:

- usa puerto `3456`;
- usa usuario no root;
- ejecuta build pnpm durante imagen;
- no monta secretos;
- no contiene variables TLS reales;
- no contiene healthcheck Docker.

El build debe publicarse en el registry staging aprobado.

## 8. Arranque esperado

Ejemplo conceptual:

```powershell
docker run --rm `
  --name punto-cero-system-runtime `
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
  <registry>/punto-cero-system-runtime:<sha>
```

Estos valores son placeholders.

## 9. Probes

### Liveness

```text
GET http://runtime-staging:3456/health/live
```

Debe responder `200` si el proceso HTTP está vivo.

### Readiness

```text
GET http://runtime-staging:3456/health/ready
```

Debe responder `200` únicamente si:

- Core endpoint está configurado;
- transport TLS es válido;
- CA está disponible;
- server name está configurado;
- mTLS está completo si está habilitado;
- Core staging responde;
- composición Runtime está inicializada;
- gates productivos estén satisfechos.

Mientras falten trust o gobernanza, debe responder `503`.

## 10. Checklist primer despliegue

### Pre-despliegue

- [ ] Plataforma staging aprobada.
- [ ] Registry aprobado.
- [ ] DNS Core staging configurado.
- [ ] Endpoint Core HTTPS confirmado.
- [ ] CA staging emitida fuera del repositorio.
- [ ] Certificado Runtime emitido fuera del repositorio.
- [ ] Key Runtime emitida fuera del repositorio.
- [ ] Identidad Runtime registrada o aprobada en Core.
- [ ] Secret Manager/mount configurado.
- [ ] Variables públicas definidas.

### Imagen

- [ ] Dockerfile construye.
- [ ] Imagen no contiene secretos.
- [ ] Imagen publicada.
- [ ] Tag immutable aprobado.
- [ ] usuario no root.

### Runtime

- [ ] Runtime arranca.
- [ ] puerto `3456` expuesto.
- [ ] liveness responde.
- [ ] readiness no declara éxito falso.
- [ ] shutdown maneja SIGTERM/SIGINT.

### Trust

- [ ] CA cargada.
- [ ] SNI/hostname coincide.
- [ ] certificado Runtime presentado.
- [ ] key asociada al certificado.
- [ ] HTTP loopback rechazado.
- [ ] handshake TLS/mTLS exitoso.

### Ejecución

- [ ] `/runtime/execute` pasa por Universal Adapter.
- [ ] Runtime Application recibe la operación.
- [ ] Runtime Bridge ejecuta composición.
- [ ] CoreExecutionAdapter delega al Core Client.
- [ ] Core responde `ExecutionResult`.
- [ ] `X-Request-ID` coincide.
- [ ] resultado no se transforma.

### Observabilidad

- [ ] logs sin secretos.
- [ ] request ID correlacionado.
- [ ] errores clasificados.
- [ ] métricas mínimas;
- [ ] readiness visible.

## 11. Bloqueadores externos

- plataforma staging no aprobada;
- registry no aprobado;
- DNS Core inexistente;
- endpoint Core inexistente;
- CA/identidad Runtime no emitidas;
- secretos no montados;
- Core bootstrap gobernado incompleto;
- readiness gobernado incompleto;
- observabilidad/alertas inexistentes;
- CI/CD no aprobado.

## 12. Resultado

El runbook está preparado.

No se creó infraestructura ejecutable.

No se generaron certificados, claves ni secretos.

El primer despliegue requiere aprobación de plataforma y provisión externa de Core, CA, identidad Runtime y secretos.
