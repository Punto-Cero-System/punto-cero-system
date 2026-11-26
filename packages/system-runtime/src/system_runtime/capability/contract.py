"""Contrato interno de Capability Registry Runtime (S5.6 / S5.9 §4.5).

Define las estructuras conceptuales que materializan la resolución de capacidades:
sobre una decisión de autorización FAVORABLE ya emitida (AUTHORIZED), el registro
determina la capacidad vigente correspondiente y devuelve una resolución inmutable
con su causa conceptual y su referencia estable.

Capability Registry SOLO resuelve correspondencia: recibe la decisión favorable y
el contexto que la funda (a través de la determinación), examina qué capacidades
vigentes corresponden a lo solicitado y entrega la capacidad aplicable en su
versión vigente —o declara ausencia o indeterminación— (S5.6 §5, §6). NO ejecuta
capacidades, NO conoce consumidores, NO autoriza, NO construye contexto, NO
identifica sujetos, NO audita, NO notifica y NO modifica la decisión ni el
contexto que la fundan (S5.6 §6, INV-02…INV-05).

Fail-closed: sin decisión favorable o sin contexto apto NO hay resolución (INV-07,
INV-08); ante entrada nula, sin referencia o no reconocida (bypass) declara
INVALID. Nunca asume información, nunca completa datos, nunca elige entre
candidatas empatadas: las declara INDETERMINATE (INV-09).

Determinismo: mismo estado de registro y misma consulta producen la misma
resolución. Inmutabilidad: contratos frozen; ``registrar`` devuelve un registro
nuevo sin mutar el vigente (§4). Neutralidad total de dominio: cero referencias a
productos, verticales, consumidores reales o vocabulario de actividad. Agnóstico a
tecnologías: sin ``backend/`` ni frameworks; solo biblioteca estándar. La decisión
entrante se reconoce de forma duck-typed por su determinación, sin importar la
realización de Authorization, preservando la dependencia unidireccional
Authorization -> Capability Registry (S5.9 §4.8) y evitando imports circulares.
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Optional, Protocol


class CapabilityState(Enum):
    """Estado de una capacidad registrada en el Core (S5.6 §3.4).

    Solo describe la posición gobernada de la capacidad. NO es permiso, NO es
    identidad y NO es capacidad efectiva: es su constancia de registro.

    - ``DECLARADA``: registrada pero aún no vigente para resolución.
    - ``VIGENTE``: única posición seleccionable por la resolución (§3.4).
    - ``EN_TRANSICION``: en sucesión gobernada de versión; no seleccionable.
    - ``RETIRADA``: antecedente conservado, nunca resolución disponible.
    """

    DECLARADA = "declarada"
    VIGENTE = "vigente"
    EN_TRANSICION = "en_transicion"
    RETIRADA = "retirada"


class CapabilityOutcome(Enum):
    """Resolución posible emitida por Capability Registry (S5.6 §5).

    Cinco estados deterministas, derivados exactamente de S5.6:

    - ``RESOLVED``: existe una única capacidad vigente correspondiente; se entrega
      su constancia con identificador estable y versión vigente.
    - ``UNKNOWN``: no existe capacidad registrada para lo solicitado (ausencia).
    - ``UNAVAILABLE``: la capacidad existe pero no está vigente (declarada, en
      transición o retirada); no es resolución disponible (§3.4).
    - ``INDETERMINATE``: correspondencia múltiple no determinada entre capacidades
      vigentes; el registro nunca elige entre empatadas (INV-09, §5).
    - ``INVALID``: fallo de base —sin decisión favorable, sin referencia, entrada
      nula o no reconocida (bypass)— (INV-07, INV-08, §6).
    """

    RESOLVED = "resolved"
    UNKNOWN = "unknown"
    UNAVAILABLE = "unavailable"
    INDETERMINATE = "indeterminate"
    INVALID = "invalid"


@dataclass(frozen=True)
class RegisteredCapability:
    """Capidad tal como consta en el registro (gobernada, versionada).

    Atributos:
        identificador: identificador estable y único de la capacidad (§3.1).
        version: posición en la evolución gobernada; distingue sin multiplicar (§3.3).
        estado: constancia de registro (§3.4); solo ``VIGENTE`` resuelve.
        nombre: nombre lógico opaco que designa, no constituye (§3.2); opcional.
    """

    identificador: str
    version: str
    estado: CapabilityState
    nombre: Optional[str] = None


@dataclass(frozen=True)
class ResolvedCapability:
    """Constancia de la capacidad resuelta. Solo existe para ``RESOLVED``.

    Representa la capacidad vigente correspondiente a lo solicitado bajo una
    decisión favorable. NO concede permisos ni ejecuta nada: fija correspondencia.

    Atributos:
        identificador: identificador estable de la capacidad seleccionada.
        version: versión vigente aplicada en la resolución (§3.3).
        estado: constancia vigente (``VIGENTE``).
    """

    identificador: str
    version: str
    estado: CapabilityState


@dataclass(frozen=True)
class CapabilityRequest:
    """Consulta de resolución sobre una base ya autorizada.

    Atributos:
        decision: la determinación emitida por Authorization Runtime. Se reconoce
            de forma duck-typed por su determinación favorable (AUTHORIZED); solo
            las decisiones favorables fundan resolución (§6, INV-07).
        referencia: referencia opaca de lo solicitado (qué capacidad se consulta).
            No se interpreta como identidad ni como permiso. Su ausencia impide
            resolver (fail-closed).
    """

    decision: object
    referencia: Optional[str] = None


@dataclass(frozen=True)
class CapabilityResolution:
    """Determinación de resolución emitida por Capability Registry.

    Atributos:
        outcome: uno de los cinco estados de :class:`CapabilityOutcome`.
        causa: razón gobernada del resultado; presente siempre (una resolución sin
            causa no sostiene la trazabilidad, §10.5).
        referencia: referencia estable de la resolución —la de la decisión que la
            fundó cuando existe; un marcador determinista ante fallo de base—.
        capacidad: la constancia de la capacidad resuelta; solo para ``RESOLVED``.
    """

    outcome: CapabilityOutcome
    causa: str
    referencia: str
    capacidad: Optional[ResolvedCapability] = None

    @property
    def resuelta(self) -> bool:
        return self.outcome is CapabilityOutcome.RESOLVED

    def constancia(self) -> ResolvedCapability:
        """Devuelve la constancia de la capacidad resuelta.

        Fail-closed: invocar esto sobre una resolución no ``RESOLVED`` es un error,
        pues garantiza que nunca se entrega una capacidad inexistente al flujo.
        """
        if not self.resuelta or self.capacidad is None:
            raise ValueError(f"No existe capacidad resuelta: {self.causa}")
        return self.capacidad


class CapabilityContract(Protocol):
    """Contrato de resolución de capacidades del Core.

    Declara las dos operaciones del registro: registrar gobernadamente una
    capacidad (devolviendo un registro nuevo, sin mutación) y resolver la
    capacidad vigente correspondiente a una consulta fundada en una decisión
    favorable.
    """

    def registrar(
        self,
        identificador: str,
        estado: CapabilityState = CapabilityState.VIGENTE,
        version: str = "1.0",
        nombre: Optional[str] = None,
    ) -> "CapabilityContract":
        """Registra gobernadamente una capacidad; devuelve un registro nuevo."""
        ...

    def resolver(self, solicitud: Optional[CapabilityRequest]) -> CapabilityResolution:
        """Resuelve la capacidad vigente aplicando fail-closed por base."""
        ...



# -- Constantes de separacion arquitectonica -----------------------------

CORE_CAPABILITY_TYPES = ['CapabilityState','CapabilityOutcome','RegisteredCapability','ResolvedCapability','CapabilityRequest','CapabilityResolution','CapabilityContract']

SYSTEM_CAPABILITY_TYPES = ['workspace_capability','tenant_capability','organization_capability','consumer_capability']

__all__ = ['CapabilityState','CapabilityOutcome','RegisteredCapability','ResolvedCapability','CapabilityRequest','CapabilityResolution','CapabilityContract','CORE_CAPABILITY_TYPES','SYSTEM_CAPABILITY_TYPES']
