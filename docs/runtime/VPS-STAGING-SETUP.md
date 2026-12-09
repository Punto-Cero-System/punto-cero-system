# Preparación VPS Docker - Staging System Runtime L2

## Alcance

Procedimiento documental para preparar un VPS que ejecute
`punto-cero-system-runtime` por Docker.

Este documento no crea el VPS, no instala Docker, no configura DNS,
no crea certificados, no crea secretos y no despliega servicios.

## 1. Requisitos VPS

### Recursos mínimos sugeridos

| Recurso | Recomendación inicial |
|---|---|
| CPU | 1-2 vCPU |
| RAM | 2 GB mínimos; 4 GB recomendados |
| Disco | 20 GB SSD mínimos |
| Sistema operativo | Linux con soporte Docker |
| Arquitectura | amd64 o una arquitectura explícitamente compatible |
| Red | Puerto TCP `3456` controlado por firewall |

La instalación real debe quedar fuera del repositorio.

### Software esperado

- Docker Engine;
- Docker daemon habilitado;
- acceso al registry;
- cliente SSH limitado;
- firewall administrativo;
- tiempo sincronizado;
- logging externo opcional;
- certificados y secretos montados externamente.

Node.js no debe instalarse dentro del VPS si la imagen Docker ya contiene
Node. Solo se requieren herramientas Docker y registro.

## 2. Firewall

Puertos mínimos:

| Puerto | Acceso |
|---|---|
| `22/tcp` | SSH administrativo restringido |
| `3456/tcp` | Runtime staging, preferiblemente detrás de proxy/firewall |
| `443/tcp` | HTTPS público si hay proxy/TLS Runtime |

El puerto `3456` no debe exponerse públicamente sin control de acceso.

El VPS debe permitir outbound HTTPS hacia:

- registry Docker;
- Core L1 staging;
- DNS;
- servicios de observabilidad aprobados.

## 3. DNS

Se requieren nombres externos antes de desplegar:

- `runtime-staging.example.com`;
- `core-staging.example.com`.

Los valores deben resolver a endpoints aprobados.

`CORE_TLS_SERVER_NAME` debe coincidir con el SAN esperado del
certificado del Core.

## 4. Estructura VPS

```text
/opt/punto-cero/
  runtime/
  secrets/
  logs/
```

### `/opt/punto-cero/runtime`

Contendrá:

- configuración de despliegue;
- nombre/tag de imagen;
- scripts operativos aprobados;
- referencias a variables.

No debe contener claves ni certificados.

### `/opt/punto-cero/secrets`

Contendrá montaje externo o enlaces administrados:

```text
/opt/punto-cero/secrets/
  core-ca.pem
  runtime-client.pem
  runtime-client-key.pem
```

Permisos recomendados:

- directorio restringido;
- archivos solo lectura;
- propiedad del usuario administrativo que monta el contenedor;
- nunca commit ni copia al repositorio.

### `/opt/punto-cero/logs`

Contendrá logs persistentes si la plataforma no usa logging central.

Los logs no deben incluir:

- claves privadas;
- certificados;
- contenido de secretos;
- payload sensible.

## 5. Imagen Runtime

Imagen fuente:

```text
<registry>/<organization>/punto-cero-system-runtime:<sha>
```

El Dockerfile actual:

- usa `node:22-alpine`;
- expone `3456`;
- usa usuario no root `node`;
- ejecuta `pnpm --filter punto-cero-system-runtime start`;
- construye el workspace durante `docker build`.

No debe añadirse secretos al build context.

## 6. Variables públicas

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

`CORE_TLS_SERVER_NAME` debe ser el nombre servido por el certificado Core.

## 7. Variables externas y sensibles

```text
CORE_HTTP_ENDPOINT=<https-core-staging-url>
CORE_TLS_CA_FILE=/run/secrets/core-ca.pem
CORE_TLS_CLIENT_CERT_FILE=/run/secrets/runtime-client.pem
CORE_TLS_CLIENT_KEY_FILE=/run/secrets/runtime-client-key.pem
```

Estas rutas representan mounts externos.

No agregar certificados o claves reales a `.env`, Dockerfile, Compose o Git.

## 8. Montaje de secretos

Concepto Docker:

```text
/opt/punto-cero/secrets/core-ca.pem
  -> /run/secrets/core-ca.pem

/opt/punto-cero/secrets/runtime-client.pem
  -> /run/secrets/runtime-client.pem

/opt/punto-cero/secrets/runtime-client-key.pem
  -> /run/secrets/runtime-client-key.pem
```

Todos los mounts deben ser solo lectura.

## 9. Orden exacto de activación

1. Aprobar plataforma VPS.
2. Aprobar DNS Runtime y Core.
3. Aprobar Core staging y HTTPS.
4. Emitir CA fuera del repositorio.
5. Emitir certificado servidor Core.
6. Emitir identidad Runtime.
7. Montar secretos externos.
8. Aprobar registry.
9. Construir imagen Runtime.
10. Publicar imagen.
11. Configurar variables.
12. Levantar contenedor.
13. Validar `/health/live`.
14. Validar `/health/ready`.
15. Ejecutar handshake TLS/mTLS.
16. Validar identidad Runtime en Core.
17. Ejecutar solicitud controlada.
18. Confirmar logs y correlación.

No continuar si readiness permanece `503`.

## 10. Health checks

### Liveness

```text
GET http://runtime:3456/health/live
```

Debe confirmar que el proceso responde.

### Readiness

```text
GET http://runtime:3456/health/ready
```

Debe confirmar:

- Core endpoint;
- TLS/CA;
- server name;
- identidad mTLS;
- composición Runtime;
- Core accesible;
- gates gobernamentales.

## 11. Evidencia mínima

Registrar fuera del repositorio:

- hostname Runtime;
- hostname Core;
- tag de imagen;
- timestamp de despliegue;
- resultado liveness;
- resultado readiness;
- resultado handshake;
- request ID;
- resultado Core;
- identidad usada;
- revisión de rotación.

No registrar claves ni certificados.

## 12. Bloqueadores externos

- VPS no aprovisionado.
- Docker no instalado.
- DNS no configurado.
- Registry no aprobado.
- Core staging no desplegado.
- CA no emitida.
- certificados no emitidos.
- Secret Manager/mount no configurado.
- identidad Runtime no registrada.
- readiness gobernado no cerrado.
- observabilidad no disponible.

## Resultado

Cuando el VPS tenga DNS, Core HTTPS/mTLS, secretos externos y registry,
la activación puede seguir este runbook sin modificar el repositorio.
