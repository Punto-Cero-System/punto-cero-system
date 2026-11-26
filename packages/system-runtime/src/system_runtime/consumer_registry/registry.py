"""Implementación de Consumer Registry Runtime: resolución del consumo del Core.

Materializa el comportamiento definido por S5.2 (consolidado en S5.9 §3.3 y §4.1):
Consumer Registry determina la constancia del consumidor aplicable a una solicitud
YA ADMITIDA por Gateway. Su límite es el consumo: registra y resuelve quién consume
el Core y en qué términos.

Propiedades garantizadas (S5.9 §5, GLOB-02; S5.2 consolidado en S5.9 §4.1):

- **Dependencia única y unidireccional:** consume la admisión de Gateway (Etapa 1).
  Gateway no importa nada de Consumer Registry, por lo que no hay ciclo ni flecha de
  retorno. Consumer Registry nunca crea una puerta de entrada propia.
- **Sin dominio:** no identifica, no autoriza, no construye contexto, no resuelve
  capacidades, no ejecuta acciones y no conoce dominios ni verticales.
- **Fail-closed:** ante ausencia, ambigüedad o inconsistencia declara su imposibilidad
  con causa. Nunca completa información faltante, nunca asume consumidores, nunca crea
  consumidores automáticamente.
- **Determinista:** la misma entrada bajo las mismas condiciones produce la misma
  determinación.
- **Inmutabilidad:** cada registro gobernado devuelve una instancia nueva; las
  determinaciones emitidas no se modifican durante una ejecución.

Agnóstico a tecnologías y neutral de dominio: no importa del producto (`backend/`) ni
de la pista FASE 8.x ni de ninguna vertical.
"""

from __future__ import annotations

from typing import Mapping, Optional

from system_runtime.consumer_registry.contract import (
    ConsumerResolution,
    ConsumerResolutionOutcome,
    ConsumerState,
    ConsumidorSolicitado,
    ResolvedConsumer,
)


class ConsumerRegistry:
    """Registro de consumidores del Core (Etapa 2).

    Implementa el contrato interno :class:`ConsumerRegistryContract`. Opera sobre un
    conjunto de consumidores registrados de forma gobernada y resuelve la constancia
    del consumidor aplicable a una solicitud ya admitida por Gateway.

    El registro es funcional e inmutable: :meth:`registrar` no muta la instancia sino
    que devuelve una nueva. Así, una determinación emitida nunca cambia por efecto de
    un registro posterior durante la misma ejecución.
    """

    def __init__(
        self,
        consumidores: Optional[Mapping[str, ConsumerState]] = None,
    ) -> None:
        """Crea un registro a partir de un mapeo opcional de consumidores.

        Args:
            consumidores: mapeo inmutable ``identificador -> estado``. Si se omite, el
                registro nace vacío: Consumer Registry nunca asume ni autocompleta
                consumidores (fail-closed). El mapeo se copia para preservar la
                inmutabilidad del estado interno.
        """
        self._consumidores: dict[str, ConsumerState] = dict(consumidores or {})

    # ------------------------------------------------------------------ #
    # Registro gobernado (nunca automático)
    # ------------------------------------------------------------------ #
    def registrar(
        self,
        identificador: str,
        estado: ConsumerState = ConsumerState.HABILITADO,
    ) -> "ConsumerRegistry":
        """Registra gobernadamente un consumidor y devuelve un registro nuevo.

        El registro es explícito y nunca automático: quien construye el Core decide
        qué consumidores existen. No valida identidad ni permisos; solo establece la
        constancia de registro.

        Args:
            identificador: identificador estable y opaco del consumidor.
            estado: constancia de registro (habilitado por defecto).

        Returns:
            Una nueva instancia con el consumidor incorporado; la original no se
            altera (inmutabilidad).

        Raises:
            ValueError: si el identificador está vacío o en blanco. Consumer Registry
                no inventa ni completa identificadores faltantes (fail-closed).
        """
        if not isinstance(identificador, str) or not identificador.strip():
            raise ValueError("identificador de consumidor inválido o vacío")

        nuevo = dict(self._consumidores)
        nuevo[identificador] = estado
        return ConsumerRegistry(nuevo)

    # ------------------------------------------------------------------ #
    # Resolución del consumo
    # ------------------------------------------------------------------ #
    def resolver(
        self, consumidor: Optional[ConsumidorSolicitado]
    ) -> ConsumerResolution:
        """Resuelve la constancia del consumidor aplicando fail-closed.

        Reglas de resolución (mínimas y verificables), en orden de detención:

        - Si no se presentó petición (``None``), es ``INVALID``: no hay nada que
          resolver y Consumer Registry no inventa una petición.
        - Si la petición no porta la admisión de Gateway, es ``INVALID``: se detecta
          un intento de bypass de la frontera única y se declara con causa.
        - Si la petición no porta una referencia de consumidor utilizable, es
          ``INVALID``: no se completa ni se asume el identificador faltante.
        - Si la referencia no está registrada, es ``UNKNOWN``: fail-closed, no se crea
          ni asume el consumidor.
        - Si el consumidor está registrado pero no habilitado, es ``UNAVAILABLE``.
        - En otro caso, ``RESOLVED`` con su constancia.

        Args:
            consumidor: la petición de resolución sobre una solicitud ya admitida.

        Returns:
            Una :class:`ConsumerResolution` con el estado y, si corresponde, la causa
            o la constancia del consumidor resuelto. Nunca lanza ante entradas
            inválidas: las determina.
        """
        if consumidor is None:
            return ConsumerResolution(
                outcome=ConsumerResolutionOutcome.INVALID,
                causa="ausencia de petición de consumo",
            )

        # Fail-closed: sin admisión de Gateway hay un intento de bypass de la frontera.
        if consumidor.admision is None:
            return ConsumerResolution(
                outcome=ConsumerResolutionOutcome.INVALID,
                causa="solicitud sin admisión de Gateway (bypass de la frontera única)",
            )

        referencia = consumidor.referencia_consumidor
        if not isinstance(referencia, str) or not referencia.strip():
            return ConsumerResolution(
                outcome=ConsumerResolutionOutcome.INVALID,
                causa="petición sin referencia de consumidor utilizable",
            )

        # Fail-closed: no se crea ni asume un consumidor no registrado.
        if referencia not in self._consumidores:
            return ConsumerResolution(
                outcome=ConsumerResolutionOutcome.UNKNOWN,
                causa=f"consumidor no registrado: {referencia}",
            )

        estado = self._consumidores[referencia]
        if estado is not ConsumerState.HABILITADO:
            return ConsumerResolution(
                outcome=ConsumerResolutionOutcome.UNAVAILABLE,
                causa=f"consumidor registrado pero no habilitado: {referencia}",
            )

        return ConsumerResolution(
            outcome=ConsumerResolutionOutcome.RESOLVED,
            causa=None,
            consumidor=ResolvedConsumer(
                identificador=referencia,
                estado=ConsumerState.HABILITADO,
            ),
        )



# -- Constantes de separacion arquitectonica -----------------------------

CORE_CONSUMER_REGISTRY_RUNTIME_TYPES = ['ConsumerRegistry']

SYSTEM_CONSUMER_REGISTRY_RUNTIME_TYPES = ['workspace_consumer_registry','tenant_consumer_registry','organization_consumer_registry','consumer_consumer_registry']

__all__ = ['ConsumerRegistry','CORE_CONSUMER_REGISTRY_RUNTIME_TYPES','SYSTEM_CONSUMER_REGISTRY_RUNTIME_TYPES']
