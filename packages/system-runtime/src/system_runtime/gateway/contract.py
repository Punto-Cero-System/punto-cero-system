"""Contrato interno de Gateway Runtime.

Define las estructuras conceptuales que materializan la frontera única de
ingreso del Core, derivadas de S5.9 §3.2 y §4.1.

Gateway gobierna la admisión: su responsabilidad TERMINA en admitir o en
declarar la no admisión. No resuelve identidad, no autoriza, no conoce
capacidades. Ante información insuficiente aplica fail-closed: rechaza, no
continúa, no completa información faltante, no improvisa resolución.

Agnóstico a tecnologías y neutral de dominio: no depende de ninguna vertical
ni del producto existente.
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Any, Mapping, Optional, Protocol


class AdmissionOutcome(Enum):
    """Resultado posible de la admisión en la frontera.

    Solo dos estados: la solicitud ingresa al flujo (ADMITTED) o se declara su
    no admisión (REJECTED). No existe un tercer estado ni una admisión parcial.
    """

    ADMITTED = "admitted"
    REJECTED = "rejected"


@dataclass(frozen=True)
class Solicitud:
    """Solicitud presentada ante la frontera del Core (S5.9 §3.1).

    Es una representación opaca del hecho de que "algo fue presentado". Gateway
    NO interpreta su contenido como identidad, permiso o capacidad: solo valida
    su estructura mínima para poder continuar.

    Atributos:
        cuerpo: contenido presentado. Debe ser un mapeo para ser admisible.
        referencia: traza opcional de la presentación. Gateway no la inventa ni
            la completa; si falta, la admisión no depende de ella.
    """

    cuerpo: Mapping[str, Any]
    referencia: Optional[str] = None


@dataclass(frozen=True)
class AdmitedSolicitud:
    """Continuación controlada: la solicitud que franqueó la frontera.

    Solo existe para una solicitud ADMITTED. Representa que el ingreso está
    gobernado y la solicitud queda disponible para la etapa posterior
    (Consumer Registry, aún no implementada). No concede permisos ni resuelve
    nada: únicamente certifica que la admisión ocurrió.
    """

    solicitud: Solicitud
    marca_admision: str


@dataclass(frozen=True)
class AdmissionResult:
    """Resultado de la admisión emitido por Gateway.

    Atributos:
        outcome: ADMITTED o REJECTED.
        solicitud: la solicitud evaluada.
        causa: motivo del rechazo; ``None`` cuando la solicitud fue admitida.
    """

    outcome: AdmissionOutcome
    solicitud: Solicitud
    causa: Optional[str] = None

    @property
    def admitida(self) -> bool:
        return self.outcome is AdmissionOutcome.ADMITTED

    @property
    def rechazada(self) -> bool:
        return self.outcome is AdmissionOutcome.REJECTED

    def continuacion(self) -> AdmitedSolicitud:
        """Devuelve la continuación controlada de una solicitud admitida.

        Fail-closed: invocar esto sobre un resultado rechazado es un error, pues
        garantiza que nunca se construye una continuación para una solicitud no
        admitida.
        """
        if not self.admitida:
            raise ValueError(
                "No existe continuación para una solicitud no admitida: "
                f"{self.causa}"
            )
        marca = self.solicitud.referencia or "sin-referencia"
        return AdmitedSolicitud(solicitud=self.solicitud, marca_admision=marca)


class GatewayContract(Protocol):
    """Contrato de la frontera única de ingreso.

    Declara la única operación de Gateway: admitir o declarar la no admisión de
    una solicitud. Se define como contrato interno para que la frontera pueda
    evolucionar sin cambiar la responsabilidad: gobernar el ingreso.
    """

    def admitir(self, solicitud: Optional[Solicitud]) -> AdmissionResult:
        """Evalúa la admisión de ``solicitud`` aplicando fail-closed."""
        ...


# -- Constantes de separacion arquitectonica -----------------------------

CORE_GATEWAY_TYPES = [
    'AdmissionOutcome',
    'Solicitud',
    'AdmitedSolicitud',
    'AdmissionResult',
    'GatewayContract',
]

SYSTEM_GATEWAY_TYPES = ['workspace_gateway','tenant_gateway','organization_gateway','consumer_gateway']

__all__ = ['AdmissionOutcome','Solicitud','AdmitedSolicitud','AdmissionResult','GatewayContract','CORE_GATEWAY_TYPES','SYSTEM_GATEWAY_TYPES']
