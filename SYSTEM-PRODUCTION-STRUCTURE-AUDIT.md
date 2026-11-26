# SYSTEM-PRODUCTION-STRUCTURE-AUDIT.md

## 1. Propósito

Auditoría estructural integral del repositorio `punto-cero-system` para declarar qué componentes forman parte de la plataforma estable y cuáles son internos o experimentales.

## 2. Clasificación

- 🟢 Producción: componente estable de fundación, con responsabilidad definida y sin dependencias verticales.
- 🟡 Interno: componente implementado o parcialmente implementado, pero no declarado estable para consumo externo.
- 🔴 Experimental: componente vacío, reservado o no validado.

## 3. Inventario de packages

| Package | Propósito | Estado | Dependencias principales | Estabilidad |
|---|---|---|---|---|
| contracts | Contratos públicos base | 🟢 | ninguna | Fundación estable |
| context-engine | Contexto universal | 🟢 | contracts | Fundación estable |
| consumer-registry | Registro de consumidores | 🟢 | contracts | Fundación estable |
| universal-adapter | Adaptador universal y One | 🟢 | contracts, consumer-registry | Fundación estable |
| runtime-contracts | Contratos runtime compartidos | 🟢 | ninguna | Fundación estable |
| runtime-bridge | Transporte runtime | 🟢 | runtime-contracts | Fundación estable |
| system-runtime | Runtime System (Python) | 🟢 | runtime-contracts | Fundación estable |
| core-client | Cliente hacia Core L1 | 🟡 | contracts | Interno, sin conexión real |
| context | Placeholder de contexto | 🔴 | n/a | Experimental |
| sdk | Reservado para SDK futuro | 🔴 | n/a | Experimental |
| execution-orchestration | Orquestación de ejecución | 🟡 | n/a | Interno |
| governance-runtime | Runtime de gobernanza | 🟡 | n/a | Interno |
| policy-runtime | Runtime de políticas | 🟡 | n/a | Interno |
| system-ai-agent-governance | Gobernanza IA | 🟡 | n/a | Interno |
| system-ai-agent-orchestration | Orquestación IA | 🟡 | n/a | Interno |
| system-ai-memory | Memoria IA | 🟡 | n/a | Interno |
| system-analytics | Analítica | 🟡 | n/a | Interno |
| system-capability-registry | Registro de capacidades | 🟡 | n/a | Interno |
| system-commercial | Comercial | 🟡 | n/a | Interno |
| system-control-plane | Plano de control | 🟡 | n/a | Interno |
| system-country-deployment | Despliegue por país | 🟡 | n/a | Interno |
| system-financial-operations | Operaciones financieras | 🟡 | n/a | Interno |
| system-global-administration | Administración global | 🟡 | n/a | Interno |
| system-intelligence | Inteligencia | 🟡 | n/a | Interno |
| system-intelligence-governance | Gobernanza de inteligencia | 🟡 | n/a | Interno |
| system-marketplace | Marketplace | 🟡 | n/a | Interno |
| system-multi-tenant | Multi-tenant | 🟡 | n/a | Interno |
| system-operational-activation | Activación operativa | 🟡 | n/a | Interno |
| system-operations | Operaciones | 🟡 | n/a | Interno |
| system-partner-operator | Operador partner | 🟡 | n/a | Interno |
| system-production | Producción | 🟡 | n/a | Interno |
| system-revenue | Ingresos | 🟡 | n/a | Interno |
| system-settlement | Liquidación | 🟡 | n/a | Interno |
| system-subscription | Suscripciones | 🟡 | n/a | Interno |

## 4. Apps

| App | Propósito | Estado | Estabilidad |
|---|---|---|---|
| portal | Entrada universal del usuario | 🟡 | Interno, base UI |
| gateway | Comunicación técnica futura | 🔴 | Experimental, sin APIs |

## 5. Consumers

| Consumer | Propósito | Estado | Estabilidad |
|---|---|---|---|
| legal | Espacio reservado | 🔴 | Experimental |
| medical | Espacio reservado | 🔴 | Experimental |
| business | Espacio reservado | 🔴 | Experimental |

## 6. Docs

La documentación del repositorio es extensa y se considera 🟢 como artefacto de gobernanza y auditoría.

## 7. Scripts y configuraciones

- `package.json` raíz: monorepo pnpm/turbo.
- `pnpm-workspace.yaml`: workspaces packages/* y apps/*.
- `tsconfig.json`: configuración TypeScript global.
- `turbo.json`: pipeline de build/test.
- Scripts diversos de auditoría y validación: internos.

## 8. Conclusión estructural

La plataforma estable de fundación está compuesta por contratos, context engine, consumer registry, universal adapter, runtime contracts, runtime bridge y system runtime. El resto se considera interno o experimental.
