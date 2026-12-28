# FASE 82.6 — Riesgos

## Críticos (impiden operación)

| Riesgo | Impacto | Probabilidad | Mitigación |
|--------|---------|--------------|------------|
| Variables de entorno críticas faltantes | Sistema no inicia o funciona erróneamente | Alta | Revisar .env.example y completar todos los required vars antes de deploy |
| Base de datos no conecta | Pérdida de datos, sistema no funcional | Alta | Verificar DATABASE_URL, conectividad, credentials |
| Docker configuration missing | No se puede deploy containerizado | Media | Verificar Dockerfile y docker-compose |
| JWT assertion secret weakness | Seguridad comprometida, assertions falsificables | Media | Migrar a secret manager, rotar secrets regularmente |

## Altos

| Riesgo | Impacto | Probabilidad | Mitigación |
|--------|---------|--------------|------------|
| CORS mal configurado | Acceso no autorizado desde dominios ajenos | Media | Verificar ALLOWED_ORIGINS incluye solo dominios permitidos |
| TLS/TLS mal configurado | Comunicación no encriptada, riesgo MITM | Media | Obtener certificado SSL válido, forzar HTTPS |
| Rate limiting ausente | Abuso de endpoints, denial of service | Media | Implementar middleware de rate limiting por consumer ID |
| Logging estructurado ausente | Dificultad para debugging y auditing | Media | Implementar Winston/Pino con formato estructurado |

## Medios

| Riesgo | Impacto | Probabilidad | Mitigación |
|--------|---------|--------------|------------|
| Ausencia de health checks | Dificultad para detectar fallos del sistema | Baja | Health checks en /health en Runtime y One |
| Falta de monitoring | Sin visibilidad del estado del sistema | Baja | Implementar métricas básicas y logging |
| Ausencia de backups | Pérdida de datos en caso de fallo del sistema | Baja | Programar backups diarios/settimanales de BD |

## Bajos

| Riesgo | Impacto | Probabilidad | Mitigación |
|--------|---------|--------------|------------|
| Documentación desactualizada | Confusión sobre estado actual del sistema | Baja | Actualizar docs cuando hay cambios, programar review quarterly |
| Falta de logging detallado | Dificultad para rastrear transacciones específicas | Baja | Agregar contexto (requestId, consumerId) a logs |
| Ausencia de rate limiting suave | Permitir burst de requests sin control | Baja | Implementar rate limiting con ventana deslizante |

---

## Resumen de Riesgos

| Prioridad | Cantidad | Enfoque Principal |
|-----------|----------|-------------------|
| Críticos | 4 | Variables de entorno, conectividad BD, Docker, JWT security |
| Altos | 4 | CORS, TLS, rate limiting, logging |
| Medios | 3 | Health checks, monitoring, backups |
| Bajos | 3 | Documentación, logging detallado, rate limiting suave |

### Próximo paso: FASE 82.7 — Veredicto Final

Después de evaluar todos los riesgos, determinar el estado final READY/PARTIAL/BLOCKED y los próximos pasos del sistema.
