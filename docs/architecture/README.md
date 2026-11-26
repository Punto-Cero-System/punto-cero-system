# Documentación - Architecture

Estructura del repositorio Punto Cero System.

Propósito de carpetas y responsabilidades.

## Decisiones arquitectónicas

- [Universal Access Layer and Universal Adapter Layer](./UNIVERSAL-ACCESS-AND-ADAPTER-LAYERS.md) define las responsabilidades, límites e interacción entre acceso universal e integración de consumidores.
- [Vertical Integration Rules](./VERTICAL-INTEGRATION-RULES.md) define las reglas que deben seguir Legal, Medical y Business como consumidores.

Universal Access Layer y Universal Adapter Layer son límites distintos. El primero establece identidad, sesión y autorización mediante System Core L1; el segundo traduce contratos y entrega capacidades/contexto ya autorizados a consumidores y System AI. Estos documentos describen el diseño objetivo y no certifican una implementación operativa.