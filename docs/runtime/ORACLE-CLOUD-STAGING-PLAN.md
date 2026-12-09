# Plan Oracle Cloud Staging - Punto Cero System

## 1. Requisitos Oracle Cloud Free Tier

Oracle Cloud Free Tier puede alojar el staging inicial, sujeto a disponibilidad de capacidad y quotas de la tenancy.

Requisitos de cuenta:

- tenancy y subscription activos;
- región seleccionada;
- Virtual Cloud Network (VCN);
- subnet pública;
- Internet Gateway;
- Security Lists o Network Security Groups;
- compartment para staging;
- SSH key administrada fuera del repositorio;
- container registry o registry externo;
- DNS publico o hostname temporal;
- almacenamiento persistente para logs y backups.

El staging inicial debe ser de un solo VPS para validar Runtime, Core y mTLS.

No se recomienda asumir disponibilidad de instancias antes de confirmar la capacidad regional.

## 2. Tipo de instancia

### Recomendación

Preferir una instancia ARM Ampere basada en VM.Standard.A1.Flex si Oracle Cloud ofrece capacidad.

Configuración inicial recomendada:

- 2 OCPU;
- 4 GB RAM;
- 50 GB boot volume;
- 4 GB a 8 GB de swap opcional solo si el workload lo requiere.

Justificación:

- ejecuta Node 22 y Docker;
- consume menos recursos por contenedor;
- mejora el costo de staging Free Tier;
- permite crecer sin cambiar inmediatamente de plataforma.

### Alternativa AMD

Usar VM.Standard.E2.1.Micro o VM flexible AMD si ARM no está disponible.

Configuración inicial recomendada:

- 1 OCPU;
- 1 GB RAM mínima;
- 50 GB boot volume.

AMD es apropiado como fallback; para un staging con Core y Runtime simultáneos se recomienda al menos 2 GB RAM.

## 3. Sistema operativo

Recomendación:

- Ubuntu 24.04 LTS para amd64 o arm64;
- Oracle Linux 9 como alternativa.

Ubuntu es preferido por documentación, Docker Engine, paquetes y operación.

## 4. CPU, RAM y almacenamiento

Configuración mínima operativa:

| Recurso | Mínimo |
|---|---|
| CPU | 1 vCPU |
| RAM | 2 GB |
| Disco | 50 GB |
| Swap | Opcional |

Configuración recomendada:

| Recurso | Recomendado |
|---|---|
| CPU | 2 OCPU |
| RAM | 4 GB |
| Disco | 50-100 GB |
| Logs | Directorio persistente |
| Backups | Snapshot o copia externa |

## 5. Puertos

| Puerto | Dirección | Uso |
|---|---|---|
| `22/tcp` | Externo | SSH administrativo; restringir por IP |
| `80/tcp` | Externo | Redirección HTTP o ACME |
| `443/tcp` | Externo | HTTPS Runtime/portal; TLS/mTLS si el proxy lo termina |
| `3456/tcp` | Interno | Runtime HTTP Docker |

`3456/tcp` no debe exponerse públicamente.

El orden recomendado es:

```text
Internet
  -> 443 HTTPS
  -> reverse proxy
  -> 3456 Runtime

Runtime
  -> HTTPS/mTLS
  -> Core staging
```

SSH debe tener acceso restringido y preferiblemente con llave.

## 6. Docker y Docker Compose

Docker se debe instalar directamente en el VPS.

En el staging inicial:

- Docker Engine;
- Docker CLI;
- Docker Compose;
- usuario Docker no privilegiado;
- reinicio automático del contenedor;
- logging dirigido a disco y observabilidad futura.

Docker Compose no se crea en esta fase.

El Dockerfile existente se conserva sin cambios.

La imagen debe construirse desde el workspace local o CI posterior:

```text
apps/system-runtime/Dockerfile
```

## 7. Directorios recomendados

```text
/opt/punto-cero/
  runtime/
    compose/
    env/
    image/
  core/
  logs/
    runtime/
    core/
  certs/
    ca/
    runtime/
    core/
  backups/
    runtime/
    core/
```

### Runtime

Contiene configuración de despliegue y evidencia del contenedor.

No contiene secretos reales ni certificados.

### Core

Contiene despliegue e configuración Core staging.

Core L1 no se modifica ni se versiona desde este repositorio.

### Logs

Debe permitir acceso al usuario Docker y no contener claves ni payload sensible.

### Certificados

Rutas externas recomendadas:

```text
/opt/punto-cero/certs/ca/
/opt/punto-cero/certs/runtime/
/opt/punto-cero/certs/core/
```

La clave privada debe tener permisos restrictivos.

Los archivos no deben copiarse al repositorio.

### Backups

Se recomienda respaldar:

- configuración aprobada;
- manifiestos de despliegue;
- configuración de DNS;
- logs mínimos;
- snapshots del VPS;
- metadatos de certificados.

No respaldar claves privadas sin cifrado externo.

## 8. Variables Runtime

### Publicas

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

### Core endpoint

```text
CORE_HTTP_ENDPOINT=<https-core-staging-url>
```

### TLS/mTLS

```text
CORE_TLS_CA_FILE=/run/secrets/core-ca.pem
CORE_TLS_CLIENT_CERT_FILE=/run/secrets/runtime-client.pem
CORE_TLS_CLIENT_KEY_FILE=/run/secrets/runtime-client-key.pem
```

Estas rutas deben apuntar a secretos montados, no a archivos dentro de la imagen.

## 9. Variables reservadas para Core

Core puede reservar:

```text
CORE_HTTP_HOST
CORE_HTTP_PORT
CORE_HTTP_ENABLE_INSECURE_LOOPBACK
CORE_TLS_CA_FILE
CORE_TLS_SERVER_CERT_FILE
CORE_TLS_SERVER_KEY_FILE
CORE_TLS_CLIENT_CA_FILE
CORE_TLS_REQUIRE_CLIENT_CERT
```

Estas variables no se deben definir en Runtime.

Su misión corresponde al host Core:

- enlace HTTPS;
- trust bundle;
- certificado servidor;
- autorización cliente;
- readiness gobernado.

## 10. Orden de despliegue

1. Aprovisionar VPS Oracle.
2. Configurar SSH y firewall.
3. Instalar Docker.
4. Configurar DNS Runtime y Core.
5. Desplegar Core L1 staging.
6. Configurar certificado servidor Core.
7. Configurar CA y trust bundle.
8. Emitir identidad Runtime.
9. Montar secretos externos.
10. Construir imagen Runtime.
11. Publicar imagen.
12. Levantar Runtime.
13. Validar `/health/live`.
14. Validar `/health/ready`.
15. Ejecutar handshake mTLS.
16. Ejecutar una solicitud controlada.
17. Configurar observabilidad y backups.

No desplegar Runtime si `/health/ready` no puede cerrarse.

## 11. Riesgos conocidos

### Capacidad Oracle

- disponibilidad limitada de VM;
- cuotas regionales;
- costos fuera de Free Tier;
- agotamiento de capacity.

Mitigación:

- confirmar región;
- monitorear quota;
- mantener imagen mínima;
- documentar costo.

### Identidad y certificados

- CA incorrecta;
- SAN incompatible;
- llave/certificado no emparejados;
- certificado expirado;
- rotación manual.

Mitigación:

- validar cadena;
- validar hostname;
- validar fecha;
- mantener procedimiento de rotación.

### Red y firewall

- puerto `3456` expuesto públicamente;
- DNS incompleto;
- Core no alcanzable;
- egress bloqueado.

Mitigación:

- permitir solo puertos necesarios;
- usar proxy TLS si corresponde;
- mantener `3456` interno;
- limitar origen.

### Readiness

- Runtime puede declarar readiness antes de validar gates;
- Core puede vivir sin bootstrap;
- identidad puede no estar registrada.

Mitigación:

- verificar cada gate;
- bloquear readiness;
- no usar HTTP loopback.

### Secretos

- claves en imágenes;
- permisos excesivos;
- logs sensibles;
- backups sin cifrado.

Mitigación:

- mounts solo lectura;
- permisos mínimos;
- secret manager o cifrado externo;
- nunca versionar.

## 12. Checklist antes del primer despliegue

### Account y red

- [ ] tenancy aprobada;
- [ ] región confirmada;
- [ ] VCN/subnet creados fuera del repositorio;
- [ ] Internet Gateway aprobado;
- [ ] Security Lists configuradas;
- [ ] SSH restringido;
- [ ] DNS aprobado.

### VPS

- [ ] instancia creada;
- [ ] arquitectura confirmada;
- [ ] RAM/CPU/disco válidos;
- [ ] Docker instalado;
- [ ] Docker Compose disponible si se aprueba;
- [ ] usuario Docker configurado;
- [ ] firewall configurado.

### Core

- [ ] Core staging desplegado;
- [ ] HTTPS activo;
- [ ] `/health/live` responde;
- [ ] `/health/ready` responde;
- [ ] `/api/v1/ejecutar` probado.

### Trust

- [ ] CA emitida fuera del repositorio;
- [ ] certificado servidor emitido;
- [ ] certificado Runtime emitido;
- [ ] clave Runtime emitida fuera del repositorio;
- [ ] SAN confirmado;
- [ ] identidad Runtime registrada;
- [ ] secrets montados.

### Runtime

- [ ] imagen construida;
- [ ] imagen publicada;
- [ ] puerto `3456` disponible;
- [ ] variables publicadas;
- [ ] paths secretos válidos;
- [ ] liveness validado;
- [ ] readiness validado;
- [ ] handshake validado;
- [ ] ejecución controlada validada.

## Resultado

Oracle Cloud puede ser una opción viable para staging si se confirma:

- disponibilidad de VM;
- DNS;
- secretos externos;
- CA y certificados;
- Core staging independiente;
- readiness gobernado.

El siguiente trabajo externo es aprovisionar la instancia y preparar los materiales TLS fuera del repositorio.
