# Checklist de activación staging - System Runtime L2

## Estado

Preparación de staging: **PARCIAL**

El Runtime tiene Dockerfile, composición, Core Client TLS/mTLS y runbooks, pero no existe plataforma staging aprobada ni infraestructura Core externa. No declarar Runtime Trust READY sin handshake real.

## 1. Plataforma aprobada

- [ ] Seleccionar plataforma Docker staging.
- [ ] Aprobar Docker registry.
- [ ] Aprobar DNS staging.
- [ ] Aprobar HTTPS público para el Runtime.
- [ ] Aprobar despliegue separado para Core L1.

Opciones evaluadas:

- VPS Docker.
- Render.
- AWS ECS/Fargate.
- Google Cloud Run.
- Kubernetes.

Recomendación actual: Docker staging gestionado o VPS para la primera validación.

## 2. Registro Docker

- [ ] Crear registry externo.
- [ ] Definir namespace.
- [ ] Definir política de tags.
- [ ] Definir identidad CI/Docker.
- [ ] Aprobar publicación de imagen.
- [ ] Confirmar que la imagen no contiene secretos.

Imagen esperada:

```text
<registry>/<organization>/punto-cero-system-runtime:<sha>
```

Construcción:

```powershell
docker build `
  -f apps/system-runtime/Dockerfile `
  -t punto-cero-system-runtime:staging `
  .
```

No ejecutar hasta aprobar plataforma y registry.

## 3. Endpoint Core staging

- [ ] Definir hostname público Core.
- [ ] Configurar DNS.
- [ ] Exponer `/health/live`.
- [ ] Exponer `/health/ready`.
- [ ] Exponer `/api/v1/ejecutar`.
- [ ] Configurar HTTPS.
- [ ] Configurar mTLS si aplica.
- [ ] Confirmar bootstrap gobernado.

Variable:

```text
CORE_HTTP_ENDPOINT=https://core-staging.example.com
```

## 4. DNS

- [ ] Registrar DNS Runtime.
- [ ] Registrar DNS Core staging.
- [ ] Validar resolución.
- [ ] Validar SAN/TLS.
- [ ] Confirmar que no se usa loopback en producción.

## 5. Certificado servidor

- [ ] Emitir certificado fuera del repositorio.
- [ ] Incluir SAN Core staging.
- [ ] Aprobar chain de certificados.
- [ ] Configurar terminación TLS.
- [ ] Confirmar TLS 1.2/1.3.

No copiar el certificado al repositorio.

## 6. CA trust bundle

- [ ] Emitir/seleccionar CA fuera del repositorio.
- [ ] Montar CA como `/run/secrets/core-ca.pem`.
- [ ] Configurar `CORE_TLS_CA_FILE`.
- [ ] Configurar `CORE_TLS_SERVER_NAME`.
- [ ] Confirmar `rejectUnauthorized=true`.

## 7. Certificado Runtime

- [ ] Emitir identidad Runtime fuera del repositorio.
- [ ] Aprobar EKU de cliente si usa mTLS.
- [ ] Montar como `/run/secrets/runtime-client.pem`.
- [ ] Montar clave como `/run/secrets/runtime-client-key.pem`.
- [ ] Registrar identidad Runtime en Core.
- [ ] Configurar rotación.

No generar ni almacenar certificados reales en el repositorio.

## 8. Secret manager

- [ ] Seleccionar proveedor.
- [ ] Crear CA Core como secreto.
- [ ] Crear certificado Runtime como secreto.
- [ ] Crear clave Runtime como secreto.
- [ ] Montar secretos como archivos de solo lectura.
- [ ] Configurar permisos para usuario `node`.
- [ ] Configurar rotación.
- [ ] Confirmar que logs no revelan secretos.

## 9. Variables Runtime

Variables públicas:

```text
NODE_ENV=production
RUNTIME_HOST=0.0.0.0
RUNTIME_PORT=3456
CORE_HTTP_VERSION=1
CORE_HTTP_TIMEOUT=3000
CORE_HTTP_ENVIRONMENT=production
CORE_HTTP_ALLOW_INSECURE_LOOPBACK=false
CORE_TLS_SERVER_NAME=core-staging.example.com
```

Variables con rutas externas:

```text
CORE_HTTP_ENDPOINT=https://core-staging.example.com
CORE_TLS_CA_FILE=/run/secrets/core-ca.pem
CORE_TLS_CLIENT_CERT_FILE=/run/secrets/runtime-client.pem
CORE_TLS_CLIENT_KEY_FILE=/run/secrets/runtime-client-key.pem
```

La plataforma staging debe demostrar que las rutas existen antes de iniciar.

## 10. Primer handshake mTLS

- [ ] Levantar Core staging.
- [ ] Levantar Runtime staging.
- [ ] Verificar CA.
- [ ] Verificar SNI/hostname.
- [ ] Presentar certificado Runtime.
- [ ] Presentar clave Runtime.
- [ ] Verificar identidad Runtime en Core.
- [ ] Rechazar certificado desconocido.
- [ ] Rechazar certificado revocado.
- [ ] Confirmar `/health/live`.
- [ ] Confirmar `/health/ready`.

`runtime_trust` permanece `NOT_READY` hasta completar este paso.

## 11. Primera ejecución controlada

- [ ] Enviar solicitud válida a `/runtime/execute`.
- [ ] Confirmar que pasa por Universal Adapter.
- [ ] Confirmar Runtime Application.
- [ ] Confirmar Runtime Bridge.
- [ ] Confirmar Core Execution Adapter.
- [ ] Confirmar Core Client HTTPS/mTLS.
- [ ] Confirmar `X-Request-ID`.
- [ ] Confirmar `ExecutionResult`.
- [ ] No modificar respuesta Core.

`runtime_trust` puede pasar a `READY` solo después de handshake real y registro de identidad.

## Bloqueadores externos

- Plataforma staging no aprobada.
- Registry no aprobado.
- Core staging inexistente.
- DNS/SAN inexistente.
- CA/certificados no emitidos.
- secretos no montados.
- identidad Runtime no registrada.
- readiness gobernado incompleto.
- observabilidad no disponible.
