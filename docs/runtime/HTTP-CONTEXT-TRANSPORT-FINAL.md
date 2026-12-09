# HTTP Context Transport: diseno final

## Comportamiento actual

`POST /runtime/execute` acepta un JSON sujeto a los checks estructurales de
`isConsumerIntegrationRequest` y solo admite `core-execution`. Las referencias
de consumidor, sesion, credencial, identidad opcional y contexto opcional,
`integrationMetadata` y la operacion son datos externos no confiables.
El cuerpo de la operacion se conserva como payload; contener palabras como
evidence o admission no convierte ese contenido en autoridad.

El endpoint valida la forma de `initialContext`, pero lo sustituye por `{}` al
construir la solicitud interna. Su metadata y referencias no llegan por HTTP a
las Authorities. Se reconstruye la operacion y se establece `consumerId`;
la validacion de la entrada no autentica ninguna referencia. El flujo actual
permanece degradado/fail-closed ante providers no disponibles.
Cuando Entry devuelve una respuesta con `success: false` sin lanzar, el handler
actual responde HTTP 200 con `status: ok` y anida esa respuesta en `data`.
Los consumidores deben inspeccionar el resultado interno; el codigo HTTP no
demuestra Admission ni ejecucion. Corregir esa semantica requiere un diseno
compatible y no se cambia aqui.

## Separacion propuesta, no activada

```text
HTTP Request -> Untrusted Transport Envelope -> validacion estructural
  -> referencias a Authorities + evidence de provider interno
  -> Admission Decision -> Trusted Execution Context -> Execution
```

Conservar las referencias y metadata permitidas como datos no confiables,
incluidas las referencias de `initialContext`, solo tras aprobar un diseno
compatible. Eliminar o rechazar propiedades privilegiadas de nivel superior;
los campos arbitrarios del payload y metadata nunca son Evidence, resoluciones
de Authority ni Admission. El contexto ejecutable debe proceder de Admission
y estar vinculado a resoluciones y evidencia verificadas; eso aun no esta
implementado. El nombre Trusted describe el objetivo, no una garantia actual.

No se cambia HTTP ni se define aqui un nuevo contrato publico. Antes de
activarlo se requieren ADR, politica de compatibilidad, pruebas de transporte
y autenticidad real.
