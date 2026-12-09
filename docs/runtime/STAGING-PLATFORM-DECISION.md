# Decisión de plataforma staging - System Runtime L2

## Estado actual

Punto Cero System contiene dos superficies desplegables distintas:

```text
Portal web
  - React/Vite
  - apps/portal
  - configuración Vercel existente

System Runtime L2
  - Node/TypeScript
  - apps/system-runtime
  - Dockerfile preparado
  - puerto 3456
  - endpoints liveness, readiness y ejecución
```

No existe una plataforma staging declarada ni manifiestos para:

- Kubernetes;
- Docker Compose;
- Render;
- Fly.io;
- AWS ECS/Fargate;
- Google Cloud Run;
- Azure Container Apps;
- CI/CD.

No se encontraron bases de datos declaradas por el Runtime actual. La persistencia no aparece como dependencia obligatoria para la fase staging inicial.

## Sistemas y dependencias

### Frontend

`apps/portal` es una aplicación React/Vite desplegable en Vercel.

Evidencia:

- `apps/portal/package.json`
- `apps/portal/vercel.json`

La configuración Vercel actual solo reescribe rutas al SPA.

No se encontró configuración del Runtime dentro de Vercel ni una URL publicada a `CORE HTTP`.

### Backend

`apps/system-runtime` es el único backend contenedor preparado.

Usa:

- Runtime Application;
- Runtime Bridge;
- Universal Adapter;
- Core Client;
- Core Execution Adapter;

Puerto:

```text
3456
```

### Core L1

Core L1 permanece fuera de este repositorio y no debe ser desplegado desde esta plataforma de Runtime.

El staging requiere un Core HTTPS/mTLS independiente y alcanzable.

### Secretos

Variables secretas esperadas:

```text
CORE_TLS_CA_FILE
CORE_TLS_CLIENT_CERT_FILE
CORE_TLS_CLIENT_KEY_FILE
```

Variables públicas:

```text
CORE_HTTP_ENDPOINT
CORE_HTTP_VERSION
CORE_HTTP_TIMEOUT
CORE_HTTP_ENVIRONMENT
CORE_HTTP_ALLOW_INSECURE_LOOPBACK
CORE_TLS_SERVER_NAME
RUNTIME_HOST
RUNTIME_PORT
NODE_ENV
```

No se encontraron valores reales ni secretos versionados.

## Plataformas evaluadas

### A. Docker simple en VPS

**Complejidad:** Baja.

**Costo aproximado:** Bajo a medio.

**Operación:** Simple para una fase inicial, pero manual.

**Compatibilidad Docker:** Máxima.

**Secretos:** Montaje externo, Docker secrets, variables privadas o agente de plataforma.

**TLS/mTLS:** Compatible mediante secretos montados y proxy TLS.

**Escalabilidad:** Limitada verticalmente y requiere implementación posterior de balanceador, rolling deploy y observabilidad.

**Uso recomendado:** Primer staging controlado.

**Ventaja:** valida TLS/mTLS y el contenedor con mínima infraestructura.

**Desventaja:** no aporta operación gestionada ni autoscaling.

### B. Render

**Complejidad:** Baja.

**Costo aproximado:** Bajo para staging.

**Operación:** Alta facilidad.

**Compatibilidad Docker:** Alta.

**Secretos:** Secretos administrados por plataforma.

**TLS/mTLS:** HTTPS gestionado y montaje de secretos posible según plan/configuración.

**Escalabilidad:** Buena para el primer cliente.

**Ventaja:** despliegue rápido y operación simple.

**Desventaja:** limita control de red y PKI/mTLS comparado con una plataforma cloud más configurable.

**Uso recomendado:** candidato práctico si el objetivo prioritario es staging rápido.

### C. AWS ECS/Fargate

**Complejidad:** Media-Alta.

**Costo aproximado:** Medio.

**Operación:** Gestionada, con más componentes.

**Compatibilidad Docker:** Alta.

**Secretos:** AWS Secrets Manager/SSM.

**TLS/mTLS:** Alta capacidad mediante certificados, TLS termination, service mesh o NLB/ALB.

**Escalabilidad:** Alta.

**Ventaja:** adecuado para crecimiento empresarial.

**Desventaja:** requiere red, IAM, registry, load balancer, logging y despliegue CI/CD.

**Uso recomendado:** candidato maduro para producción posterior.

### D. Google Cloud Run

**Complejidad:** Baja-Media.

**Costo aproximado:** Bajo para staging, variable por tráfico.

**Operación:** Alta facilidad.

**Compatibilidad Docker:** Alta.

**Secretos:** Secret Manager.

**TLS/mTLS:** HTTPS gestionado; mTLS end-to-end puede requerir configuración adicional.

**Escalabilidad:** Alta y autoscaling.

**Ventaja:** buen balance entre rapidez y escalabilidad.

**Desventaja:** red privada y identidad del workload deben diseñarse explícitamente.

**Uso recomendado:** candidato fuerte si staging puede usar Google Cloud.

### E. Kubernetes

**Complejidad:** Alta.

**Costo aproximado:** Alto o medio-alto según operación.

**Operación:** Compleja.

**Compatibilidad Docker:** Máxima.

**Secretos:** Kubernetes Secrets o integración externa.

**TLS/mTLS:** Máximo control.

**Escalabilidad:** Máxima.

**Ventaja:** adecuado a múltiples servicios y verticales.

**Desventaja:** excesivo para el número actual de componentes y primer cliente.

**Uso recomendado:** no para el primer staging.

## Comparativa

| Plataforma | Complejidad | Costo relativo | Operación | Docker | Secretos | TLS/mTLS | Escala futura |
|---|---|---|---|---|---|---|---|
| VPS Docker | Baja | Bajo-Medio | Media | Máxima | Montaje/manager externo | Alta con configuración | Baja-Media |
| Render | Baja | Bajo | Alta | Alta | Nativo | Media-Alta | Media |
| AWS ECS/Fargate | Media-Alta | Medio | Media | Alta | AWS Secrets | Alta | Alta |
| Google Cloud Run | Baja-Media | Bajo-Medio | Alta | Alta | Secret Manager | Media-Alta | Alta |
| Kubernetes | Alta | Medio-Alto | Baja | Máxima | Secrets/externo | Máxima | Máxima |

## Recomendación

**Recomendación para este momento: VPS Docker staging o una plataforma Docker gestionada simple.**

Entre las opciones gestionadas, Render es preferible para staging rápido si la infraestructura puede configurar archivos secretos y mantener conectividad hacia Core.

Google Cloud Run puede ser preferible si la organización desea minimizar operación y ya planea usar Google Cloud.

AWS ECS debe reservarse para producción empresarial o si ya existe un estándar AWS.

Kubernetes no debe seleccionarse como primer staging.

La recomendación más prudente para validar runtime_trust es:

```text
Portal
  -> Vercel

Runtime L2
  -> Docker staging gestionado

Core L1
  -> HTTPS/mTLS staging independiente

Secrets
  -> Secret manager o montaje staging externo
```

Esto conserva la separación Core/Runtime/Portal y evita duplicar infraestructura.

## Arquitectura propuesta

```text
Internet
  |
  v
Vercel
  |
  +--> Portal/consumidores L2

Consumers
  |
  v
Runtime L2 staging
  |
  +--> HTTPS/mTLS
  |
  v
Core L1 staging
```

Componentes externos:

- registry de imágenes;
- plataforma Docker staging;
- Secret Manager o montaje externo;
- DNS/TLS Core;
- Core staging;
- observabilidad;
- CI/CD posterior.

## Próximos pasos

Antes de crear infraestructura ejecutable:

1. aprobar una plataforma staging;
2. aprobar DNS y endpoint Core staging;
3. aprobar emisor CA;
4. emitir identidad Runtime;
5. seleccionar Secret Manager;
6. confirmar puertos y probes;
7. desplegar Core staging primero;
8. desplegar Runtime staging;
9. ejecutar handshake mTLS;
10. ejecutar `/health/ready`;
11. ejecutar una solicitud controlada;
12. después crear CI/CD.

## Elementos fuera del repositorio

Deben quedar fuera del repositorio:

- certificados;
- claves privadas;
- secretos;
- credenciales cloud;
- configuración DNS;
- CA staging;
- certificado Runtime;
- trust bundle;
- CI/CD credentials;
- valores reales de staging.

No deben incorporarse al Dockerfile ni al workspace.

## Bloqueadores externos

- plataforma staging no aprobada;
- Docker registry no definido;
- Core staging sin endpoint;
- DNS/SAN no confirmado;
- CA y certificados no emitidos;
- identidad Runtime no registrada;
- Secret Manager no configurado;
- readiness gobernado incompleto;
- observabilidad/CI/CD inexistentes.
