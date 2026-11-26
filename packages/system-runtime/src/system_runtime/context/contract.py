"""Contrato interno de Context Runtime (S5.4 / S5.9 §4.3).

Define las estructuras conceptuales que materializan la construcción del contexto
único de una ejecución a partir de determinaciones YA resueltas por Consumer
Registry (§4.2) e Identity Runtime (§4.3).

Context solo COMPONE lo ya determinado. No resuelve consumidores, no afirma
identidades, no autentica, no autoriza, no resuelve capacidades, no ejecuta
acciones, no registra auditoría y no envía notificaciones. No conoce dominios,
productos ni verticales.

Fail-closed: nunca completa datos faltantes ni asume identidad o consumidor
(S5.4 INV-06/INV-07). Ante ausencia, contradicción o información insuficiente
detiene la construcción declarando el grado no alcanzado y su causa.

Agnóstico a tecnologías y neutral de dominio: no depende de `backend/` ni de
ninguna vertical. Solo biblioteca estándar.
"""
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Optional, Protocol


class ContextOutcome(Enum):
    """Determinación de la construcción del contexto.

    Cuatro estados deterministas que materializan la resolución por grados de
    S5.4 §7 (válido, consistente, completo, apto):

    - ``READY``: consumidor resuelto e identidad activa; contexto válido,
      consistente, completo y apto para continuar (S5.4 §7.1–§7.4).
    - ``INVALID``: falta una dependencia previa (consumidor o identidad),
      la determinación de origen no es la esperada, o hay un intento de bypass
      saltándose etapas previas.
    - ``INCOMPLETE``: existen las determinaciones pero falta información
      necesaria para componer el contexto (identificador, causa o referencia).
    - ``INCONSISTENT``: las determinaciones recibidas se contradicen entre sí o
      con la ejecución que el contexto describe.
    """

    READY = "READY"
    INVALID = "INVALID"
    INCOMPLETE = "INCOMPLETE"
    INCONSISTENT = "INCONSISTENT"


@dataclass(frozen=True)
class BuiltContext:
    """Contexto construido. Inmutable durante toda la ejecución (S5.4 INV-03/INV-04/INV-11).

    Solo existe para un resultado ``READY``. Compone lo ya determinado sin
    alterarlo: conserva la constancia del consumidor resuelto y la afirmación de
    la identidad activa tal como fueron emitidas.

    Atributos:
        identificador: identificador estable y no reutilizable del contexto
            (S5.4 DEC-01, §4.1).
        consumidor: constancia del consumidor resuelto, conservada sin cambios.
        identidad: afirmación de la identidad activa, conservada sin cambios.
    """

    identificador: str
    consumidor: object  # ResolvedConsumer (consumer_registry), conservado sin modificar
    identidad: object   # IdentityAffirmation (identity), conservada sin modificar


@dataclass(frozen=True)
class ContextResolution:
    """Determinación de construcción del contexto emitida por Context Runtime.

    Atributos:
        outcome: uno de los cuatro estados de :class:`ContextOutcome`.
        causa: motivo cuando la construcción no es ``READY``; ``None`` en otro caso.
        contexto: el contexto construido; solo para ``READY``.
    """

    outcome: ContextOutcome
    causa: Optional[str] = None
    contexto: Optional[BuiltContext] = None

    @property
    def apto(self) -> bool:
        return self.outcome is ContextOutcome.READY

    def constancia(self) -> BuiltContext:
        """Devuelve el contexto construido.

        Fail-closed: invocar esto sobre una determinación no ``READY`` es un error,
        pues garantiza que nunca se entrega un contexto no apto al flujo
        (S5.4 INV-08).
        """
        if not self.apto or self.contexto is None:
            raise ValueError(f"No existe contexto apto: {self.causa}")
        return self.contexto


class ContextContract(Protocol):
    """Contrato de construcción de contexto del Core.

    Declara la única operación de composición: construir el contexto único de la
    ejecución a partir de la constancia del consumidor resuelto y la afirmación
    de identidad activa, aplicando fail-closed por grados.
    """

    def construir(self, solicitud: object) -> ContextResolution:
        """Compone el contexto de la ejecución aplicando fail-closed por grados."""
        ...


# -- Constantes de separacion arquitectonica -----------------------------

CORE_CONTEXT_TYPES = ['ContextOutcome','BuiltContext','ContextResolution','ContextContract']

SYSTEM_CONTEXT_TYPES = ['workspace_context','tenant_context','organization_context','consumer_context']

__all__ = ['ContextOutcome','BuiltContext','ContextResolution','ContextContract','CORE_CONTEXT_TYPES','SYSTEM_CONTEXT_TYPES']
