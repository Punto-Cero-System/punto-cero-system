# Plan de infraestructura staging - System Runtime L2

## Estado actual

Punto Cero System tiene:

- `apps/system-runtime` como host HTTP Node;
- Dockerfile preparado;
- Runtime Application, Runtime Bridge y Universal Adapter implementados;
- Core Client con HTTPS, TLS y mTLS preparados;
- Portal React/Vite con configuración Vercel;
- documentación previa de staging y plataforma.

No existe una plataforma staging declarada ni manifiestos ejecutables.

No se encontraron variables reales, secretos, certificados o claves.

## Arquitectura staging

```text
Consumidor L2
  |
  v
Portal o cliente externo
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
HTTPS/mTLS
  |
  v
Core L1 staging independiente
```

El Portal puede seguir alojado en Vercel.

El Runtime debe alojarse en una plataforma Docker sin contener Core L1.

El Core staging debe permanecer desplegado fuera del contenedor Runtime.

## Componentes

### Runtime L2

- imagen: `punto-cero-system-runtime:<sha|staging>`;
- puerto: `3456`;
- entrypoint: `pnpm --filter punto-cero-system-runtime start`;
- liveness: `GET /health/live`;
- readiness: `GET /health/ready`;
- ejecución: `POST /runtime/execute`.

### Portal

- aplicación Vite;
- despliegue Vercel existente;
- no debe contener lógica de ejecución;
- debe consumir el Runtime mediante una URL aprobada.

### Core L1

- endpoint HTTPS independiente;
- liveness;
- readiness;
- ejecución `/api/v1/ejecutar`;
- bootstrap gobernado;
- autorización, identidad y capability reales.

### Secretos

Los secretos deben residir fuera del repositorio:

- CA Core;
- certificado Runtime;
- clave privada Runtime;
- credenciales de registry, si existen;
- credenciales de observabilidad/CI/CD.

## Dependencias externas

Antes del despliegue deben existir:

1. DNS staging;
2. endpoint HTTPS Core;
3. certificado servidor SAN válido;
4. CA trust bundle;
5. identidad certificado Runtime;
6. Secret Manager o montaje seguro;
7. registry de imágenes;
8. plataforma staging aprobada;
9. observabilidad mínima;
10. bootstrap/registro Core gobernado.

## Variables públicas

```text
NODE_ENV=production
RUNTIME_HOST=0.0.0.0
RUNTIME_PORT=3456
CORE_HTTP_VERSION=1
CORE_HTTP_TIMEOUT=3000
CORE_HTTP_ENVIRONMENT=production
CORE_HTTP_ALLOW_INSECURE_LOOPBACK=false
CORE_TLS_SERVER_NAME=<core-staging-hostname>
```

## Variables externas sensibles

```text
CORE_HTTP_ENDPOINT=<https-url-core-staging>
CORE_TLS_CA_FILE=/run/secrets/core-ca.pem
CORE_TLS_CLIENT_CERT_FILE=/run/secrets/runtime-client.pem
CORE_TLS_CLIENT_KEY_FILE=/run/secrets/runtime-client-key.pem
```

Ningún valor secreto debe versionarse.

## Secretos externos

| Destino | Contenido |
|---|---|
| `/run/secrets/core-ca.pem` | CA trust bundle |
| `/run/secrets/runtime-client.pem` | Certificado Runtime |
| `/run/secrets/runtime-client-key.pem` | Clave privada Runtime |

Permisos recomendados:

- archivos solo lectura;
- propiedad del usuario `node`;
- sin exposición en variables de entorno;
- sin copia al Docker build;
- sin logs.

## Imagen

Construcción conceptual:

```powershell
docker build `
  -f apps/system-runtime/Dockerfile `
  -t <registry>/punto-cero-system-runtime:<sha> `
  .
```

No ejecutar el build ni desplegar hasta aprobar la plataforma.

## Probes

### Liveness

```text
GET /health/live
```

Debe responder si el proceso HTTP está vivo.

### Readiness

```text
GET /health/ready
```

Debe responder `200` solo cuando:

- Runtime inicializado;
- endpoint Core configurado;
- HTTPS habilitado;
- CA disponible;
- server name configurado;
- identidad mTLS disponible si mTLS está activo;
- Core `/health/ready` responde;
- gates gobernamentales disponibles;
- Admission disponible.

Debe responder `503` mientras falte una condición.

## Orden de despliegue

1. Seleccionar plataforma staging.
2. Aprobar DNS, Core endpoint y Certificate Authority.
3. Emitir certificados fuera del repositorio.
4. Registrar identidad Runtime en Core.
5. Configurar Secret Manager/mount.
6. Preparar registry de imágenes.
7. Desplegar Core staging.
8. Confirmar Core liveness/readiness.
9. Desplegar Runtime staging.
10. Confirmar Runtime liveness.
11. Confirmar Runtime readiness.
12. Ejecutar handshake TLS/mTLS.
13. Ejecutar solicitud controlada.
14. Confirmar observabilidad y correlación.
15. Después preparar Portal staging.

## Checklist de validación

### Pre-deployment

- [ ] Plataforma aprobada.
- [ ] Registry aprobado.
- [ ] DNS aprobado.
- [ ] Core endpoint aprobado.
- [ ] CA disponible.
- [ ] Certificado Runtime emitido.
- [ ] Key Runtime emitida fuera del repo.
- [ ] Identidad Runtime registrada.
- [ ] Secretos montados externamente.

### Runtime

- [ ] Imagen construida.
- [ ] Contenedor arranca.
- [ ] Puerto `3456` disponible.
- [ ] Usuario no root.
- [ ] `/health/live` pasa.
- [ ] `/health/ready` pasa solo con trust.
- [ ] shutdown SIGTERM/SIGINT.

### TLS/mTLS

- [ ] HTTPS activo.
- [ ] loopback bloqueado.
- [ ] CA aplicada.
- [ ] SNI/hostname validado.
- [ ] certificado Runtime presentado.
- [ ] clave asociada al certificado.
- [ ] Core rechaza identidad desconocida.
- [ ] handshake real exitoso.

### Ejecución

- [ ] `POST /runtime/execute` usa Universal Adapter.
- [ ] no llama Core directamente desde HTTP.
- [ ] Runtime Application recibe la operación.
- [ ] Core responde con `ExecutionResult`.
- [ ] correlación `X-Request-ID` coincide.

## Archivos afectados por implementación futura

- `apps/system-runtime/Dockerfile`;
- `apps/system-runtime/package.json`;
- `apps/system-runtime/src/main.ts`;
- `apps/system-runtime/src/runtime-composition.ts`;
- `packages/core-client/src/types/index.ts`;
- `packages/core-client/src/http/execution-client.ts`;
- `packages/core-client/src/communication/http-communication.ts`;
- manifiesto staging fuera del repositorio o plataforma configurada;
- CI/CD fuera del repositorio o aprobado por separación.

No se deben modificar Core L1 ni contratos.

## Bloqueadores externos

- plataforma staging no aprobada;
- registry no definido;
- DNS/Core endpoint no disponible;
- CA/certificados no emitidos;
- secretos no montados;
- identidad Runtime no registrada;
- readiness gobernado no cerrado;
- observabilidad no disponible;
- CI/CD no aprobado.
