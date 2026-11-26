# SYSTEM-PACKAGE-AUDIT.md

## 1. Alcance

Auditoría de paquetes, con foco en runtime, runtime-contracts, runtime-bridge, context-engine, universal-adapter, consumer-registry, contracts y core-client.

## 2. Paquetes de fundación

### contracts

- Responsabilidad: contratos públicos base (Consumer, Context, Capability, Workspace, CoreContractReference).
- Exports públicos: interfaces y tipos base.
- Dependencias: ninguna.
- Acoplamiento: bajo.
- Ciclos: no detectados.
- Duplicaciones: `CoreContractReference` declarado dos veces en el mismo archivo (duplicación interna).
- Estabilidad: fundación estable, versión 0.1.0.

### context-engine

- Responsabilidad: modelos de identidad, organización, tenant, workspace, licencia, contexto universal, autorización.
- Exports públicos: modelos y evaluadores.
- Dependencias: contracts.
- Acoplamiento: moderado con contracts.
- Ciclos: no detectados.
- Duplicaciones: `packages/context` es placeholder que duplica conceptualmente el dominio.
- Estabilidad: fundación estable.

### consumer-registry

- Responsabilidad: registro y validación de consumidores.
- Exports públicos: Consumer, ConsumerIdentity, ConsumerUniversal, factories.
- Dependencias: contracts.
- Acoplamiento: bajo.
- Ciclos: no detectados.
- Duplicaciones: tests múltiples con nombres similares.
- Estabilidad: fundación estable.

### universal-adapter

- Responsabilidad: frontera System ↔ consumidores L2, validación, transformación, adapters de One.
- Exports públicos: modelos, adapter, transport, consumidores One.
- Dependencias: contracts, consumer-registry, runtime-contracts.
- Acoplamiento: moderado.
- Ciclos: no detectados a nivel de imports directos, pero depende de múltiples paquetes.
- Duplicaciones: archivos `.js` generados junto a `.ts` en src.
- Estabilidad: fundación estable.

### runtime-contracts

- Responsabilidad: contratos compartidos Python/TypeScript.
- Exports públicos: modelos neutrales y enums.
- Dependencias: ninguna.
- Acoplamiento: bajo.
- Ciclos: no detectados.
- Duplicaciones: implementación paralela en Python y TypeScript (intencional).
- Estabilidad: estable v1.0.0.

### runtime-bridge

- Responsabilidad: transporte neutral HTTP/IPC.
- Exports públicos: contratos de bridge y transportes.
- Dependencias: estándar Python.
- Acoplamiento: bajo.
- Ciclos: no detectados.
- Duplicaciones: transportes de producción y base coexisten.
- Estabilidad: fundación estable, endurecimiento productivo pendiente.

### system-runtime

- Responsabilidad: runtime System en Python por dominios (identity, context, authorization, capability, etc.).
- Exports públicos: contratos y runtime por dominio.
- Dependencias: estándar.
- Acoplamiento: moderado entre dominios.
- Ciclos: no detectados.
- Duplicaciones: __pycache__ incluido en árbol.
- Estabilidad: fundación estable.

### core-client

- Responsabilidad: cliente hacia Core L1.
- Exports públicos: interfaces y validadores.
- Dependencias: contracts.
- Acoplamiento: bajo.
- Ciclos: no detectados.
- Duplicaciones: versión 0.2.0-next indica inestabilidad.
- Estabilidad: interno, sin conexión real.

## 3. Paquetes internos

Los paquetes `system-*`, `execution-orchestration`, `governance-runtime` y `policy-runtime` son módulos de dominio internos, no declarados estables para consumo externo.

## 4. Hallazgos

1. Existen paquetes placeholder (`context`, `sdk`) sin implementación.
2. Existen artefactos generados (`.js`, `__pycache__`) en árbol fuente.
3. Existen múltiples documentos de auditoría que deben consolidarse.
4. `core-client` no tiene conexión real.
5. No se detectan ciclos evidentes entre paquetes de fundación.

## 5. Conclusión

Los paquetes de fundación son estables a nivel estructural. Los paquetes de dominio y cliente Core permanecen internos.
