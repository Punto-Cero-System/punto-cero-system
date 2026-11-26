"""Contrato interno de Authorization Runtime (S5.5 / S5.9 §4.4).

Define las estructuras conceptuales que materializan el juicio de admisibilidad de
un acto sobre una base de Context ya declarado apto (READY) por Context Runtime.

Authorization SOLO juzga: recibe el contexto apto, evalúa bajo reglas gobernadas y
emite una decisión inmutable con su causa y su referencia estable. NO resuelve
identidad, NO resuelve consumidores, NO resuelve capacidades, NO ejecuta acciones,
NO comunica, NO audita y NO modifica el contexto que lo funda (S5.5 §4, §7.3).

Fail-closed: ante contexto no apto, ausente, inconsistente, incompleto o no
reconocido (intento de bypass) declara INVALID; nunca asume información ni completa
datos. Determinismo: misma entrada, misma decisión. Neutralidad total de dominio y
de realización: no conoce productos, verticales, roles ni permisos reales; el
vocabulario de las acciones es opaco y gobernado por registro, no por el Core.

Agnóstico a tecnologías: no depende de `backend/` ni de frameworks. Solo biblioteca
estándar. El contexto entrante se reconoce de forma duck-typed (por su determinación
READY), sin importar la realización de Context, preservando la dependencia
unidireccional Authorization -> Context (S5.9 §4.8) y evitando imports circulares.
"""
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Optional, Protocol


class AuthorizationOutcome(Enum):
    """Decisión posible emitida por Authorization Runtime.

    Cuatro estados deterministas (S5.5 §5–§6):

    - ``AUTHORIZED``: el acto es admisible sobre el contexto apto, bajo una regla
      gobernada que lo permite.
    - ``DENIED``: el acto no es admisible; una regla gobernada lo deniega.
    - ``INVALID``: la base no es evaluable —contexto no apto, ausente, incompleto,
      inconsistente o no reconocido (bypass)—. Es fallo de base, no juicio.
    - ``INDETERMINATE``: abstención gobernada; el contexto es apto pero no existe
      regla que permita juzgar el acto (o no se presentó acto). Detiene la
      continuación sin convertirse en permiso (S5.5 §6.3).
    """

    AUTHORIZED = "authorized"
    DENIED = "denied"
    INVALID = "invalid"
    INDETERMINATE = "indeterminate"


@dataclass(frozen=True)
class AuthorizationRequest:
    """Solicitud de autorización: el acto a juzgar y la base que lo funda.

    Atributos:
        accion: referencia opaca del acto planteado. No se interpreta: el Core no
            conoce dominios ni permisos; solo la confronta con reglas gobernadas.
        contexto: la determinación emitida por Context Runtime. Se reconoce por su
            determinación READY (duck-typed); no se modifica nunca.
    """

    accion: Optional[str]
    contexto: object


@dataclass(frozen=True)
class AuthorizationDecision:
    """Decisión de autorización. Inmutable una vez emitida (S5.5 §3.3, §3.6).

    Atributos:
        outcome: uno de los cuatro estados de :class:`AuthorizationOutcome`.
        causa: razón gobernada del resultado; presente siempre (una decisión sin
            causa no sostiene el flujo).
        referencia: referencia estable de la decisión —el identificador del contexto
            que la fundó cuando existe; un marcador determinista cuando la base no
            es válida—. Requisito de auditoría (S5.5 §10).
        contexto: el contexto construido que funda la decisión; ``None`` en INVALID.
    """

    outcome: AuthorizationOutcome
    causa: str
    referencia: str
    contexto: Optional[object] = None

    @property
    def autorizada(self) -> bool:
        return self.outcome is AuthorizationOutcome.AUTHORIZED

    def constancia(self):
        """Devuelve el contexto que fundó la decisión.

        Fail-closed: invocar esto sobre una decisión INVALID es un error, pues
        garantiza que nunca se entrega una base inexistente al flujo.
        """
        if self.contexto is None:
            raise ValueError(f"No existe contexto que funde la decisión: {self.causa}")
        return self.contexto


class AuthorizationContract(Protocol):
    """Contrato de juicio de admisibilidad del Core.

    Declara la única operación de Authorization: juzgar una solicitud fundada en un
    contexto apto y emitir una decisión inmutable con causa y referencia.
    """

    def autorizar(self, solicitud: Optional[AuthorizationRequest]) -> AuthorizationDecision:
        """Juzga la admisibilidad del acto aplicando fail-closed por base."""
        ...


# -- Constantes de separacion arquitectonica -----------------------------

CORE_AUTHORIZATION_TYPES = ['AuthorizationOutcome','AuthorizationRequest','AuthorizationDecision','AuthorizationContract']

SYSTEM_AUTHORIZATION_TYPES = ['workspace_authorization','tenant_authorization','organization_authorization','consumer_authorization']

VERTICAL_AUTHORIZATION_TYPES = ['legal_authorization','medical_authorization','business_authorization','one_authorization']

__all__ = ['AuthorizationOutcome','AuthorizationRequest','AuthorizationDecision','AuthorizationContract','CORE_AUTHORIZATION_TYPES','SYSTEM_AUTHORIZATION_TYPES','VERTICAL_AUTHORIZATION_TYPES']
