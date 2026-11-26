"""Contrato interno de Consumer Registry Runtime.

Define las estructuras conceptuales que materializan la resolución del consumo
del Core, derivadas de S5.9 §3.3 y §4.1.

Consumer Registry determina la constancia del consumidor aplicable a la solicitud
YA ADMITIDA por Gateway. Su límite es el consumo: registra y resuelve quién consume
el Core y en qué términos. No determina identidad, no autoriza, no construye
contexto, no resuelve capacidades, no ejecuta acciones y no conoce dominios ni
verticales. Consume la admisión de Gateway (única dependencia intra-Core
permitida, S5.9 §4.1); nunca crea una puerta de entrada propia.

Fail-closed: ante ausencia, ambigüedad o inconsistencia declara su imposibilidad
con causa. Nunca completa información faltante, nunca asume consumidores, nunca
crea consumidores automáticamente.

Agnóstico a tecnologías y neutral de dominio: no depende del producto existente
(`backend/`) ni de ninguna vertical.
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Optional, Protocol

from system_runtime.gateway.contract import AdmitedSolicitud


class ConsumerState(Enum):
    """Estado de un consumidor registrado en el Core.

    Solo describe si un consumidor registrado está habilitado para consumir. No es
    identidad, no es permiso y no es capacidad: es la constancia de registro.
    """

    HABILITADO = "habilitado"
    NO_HABILITADO = "no_habilitado"


class ConsumerResolutionOutcome(Enum):
    """Determinación posible de la resolución de consumo.

    Cuatro estados deterministas (S5.2 consolidado en S5.9 §4.1):

    - ``RESOLVED``: el consumidor existe y está habilitado; se entrega su constancia.
    - ``UNKNOWN``: el consumidor no está registrado. Fail-closed: no se crea ni asume.
    - ``UNAVAILABLE``: el consumidor existe pero no está habilitado.
    - ``INVALID``: la solicitud de consumo es inválida o no porta la admisión de
      Gateway (intento de bypass).
    """

    RESOLVED = "resolved"
    UNKNOWN = "unknown"
    UNAVAILABLE = "unavailable"
    INVALID = "invalid"


@dataclass(frozen=True)
class ConsumidorSolicitado:
    """Petición de resolución de consumo sobre una solicitud ya admitida.

    Atributos:
        admision: la continuación controlada emitida por Gateway. Su presencia es
            la prueba de que el flujo atravesó la frontera única; su ausencia es un
            intento de bypass que Consumer Registry rechaza.
        referencia_consumidor: identificador opaco del consumidor que solicita
            consumir. No se interpreta como identidad ni como permiso.
    """

    admision: Optional[AdmitedSolicitud]
    referencia_consumidor: Optional[str] = None


@dataclass(frozen=True)
class ResolvedConsumer:
    """Constancia del consumidor resuelto.

    Solo existe para un resultado ``RESOLVED``. Representa que un consumidor
    registrado y habilitado fue determinado para la ejecución en curso. No concede
    permisos ni resuelve nada más allá del consumo.

    Atributos:
        identificador: identificador estable del consumidor resuelto.
        estado: constancia de registro (habilitado).
    """

    identificador: str
    estado: ConsumerState


@dataclass(frozen=True)
class ConsumerResolution:
    """Determinación de consumo emitida por Consumer Registry.

    Atributos:
        outcome: uno de los cuatro estados de :class:`ConsumerResolutionOutcome`.
        causa: motivo cuando la resolución no es ``RESOLVED``; ``None`` en otro caso.
        consumidor: la constancia del consumidor resuelto; solo para ``RESOLVED``.
    """

    outcome: ConsumerResolutionOutcome
    causa: Optional[str] = None
    consumidor: Optional[ResolvedConsumer] = None

    @property
    def resuelto(self) -> bool:
        return self.outcome is ConsumerResolutionOutcome.RESOLVED

    def constancia(self) -> ResolvedConsumer:
        """Devuelve la constancia del consumidor resuelto.

        Fail-closed: invocar esto sobre una determinación no resuelta es un error,
        pues garantiza que nunca se construye una constancia sin consumidor
        habilitado.
        """
        if not self.resuelto or self.consumidor is None:
            raise ValueError(
                f"No existe constancia de consumidor resuelto: {self.causa}"
            )
        return self.consumidor


class ConsumerRegistryContract(Protocol):
    """Contrato de resolución de consumo del Core.

    Declara las dos operaciones del registro: registrar un consumidor de forma
    gobernada (nunca automática) y resolver la constancia del consumidor aplicable
    a una solicitud ya admitida.
    """

    def registrar(
        self, identificador: str, estado: ConsumerState = ConsumerState.HABILITADO
    ) -> "ConsumerRegistryContract":
        """Registra gobernadamente un consumidor; devuelve un registro nuevo."""
        ...

    def resolver(self, consumidor: Optional[ConsumidorSolicitado]) -> ConsumerResolution:
        """Resuelve la constancia del consumidor aplicando fail-closed."""
        ...


# -- Constantes de separacion arquitectonica -----------------------------

CORE_CONSUMER_REGISTRY_TYPES = ['ConsumerState','ConsumerResolutionOutcome','ConsumidorSolicitado','ResolvedConsumer','ConsumerResolution','ConsumerRegistryContract']

SYSTEM_CONSUMER_REGISTRY_TYPES = ['workspace_consumer','tenant_consumer','organization_consumer','consumer_consumer']

__all__ = ['ConsumerState','ConsumerResolutionOutcome','ConsumidorSolicitado','ResolvedConsumer','ConsumerResolution','ConsumerRegistryContract','CORE_CONSUMER_REGISTRY_TYPES','SYSTEM_CONSUMER_REGISTRY_TYPES']
