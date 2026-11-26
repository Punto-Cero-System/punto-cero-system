"""Contrato interno de Identity Runtime (S5.9 §4.3 / S5.3).

Identity afirma la correspondencia y vigencia de una identidad asociada a un
consumidor ya resuelto. No autentica, no autoriza, no construye contexto, no
resuelve capacidades, no ejecuta. Determinista, fail-closed e inmutable.
Solo biblioteca estándar (sin dependencias externas).
"""
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Optional


class IdentityState(Enum):
    """Estados de la afirmación de identidad."""

    IDENTIFIED = "IDENTIFIED"
    UNKNOWN = "UNKNOWN"
    INVALID = "INVALID"
    UNAVAILABLE = "UNAVAILABLE"


@dataclass(frozen=True)
class IdentityReference:
    """Referencia de identidad asociada a un consumidor resuelto."""

    referencia: str
    habilitado: bool = True


@dataclass(frozen=True)
class IdentityAffirmation:
    """Determinación de identidad. Inmutable durante toda la ejecución."""

    estado: IdentityState
    referencia: Optional[str] = None
    causa: Optional[str] = None

    @property
    def identificada(self) -> bool:
        return self.estado is IdentityState.IDENTIFIED


# -- Constantes de separacion arquitectonica -----------------------------

CORE_IDENTITY_TYPES = ['IdentityState','IdentityReference','IdentityAffirmation']

SYSTEM_IDENTITY_TYPES = ['workspace_identity','tenant_identity','organization_identity','consumer_identity']

VERTICAL_IDENTITY_TYPES = ['legal_identity','medical_identity','business_identity','one_identity']

__all__ = ['IdentityState','IdentityReference','IdentityAffirmation','CORE_IDENTITY_TYPES','SYSTEM_IDENTITY_TYPES','VERTICAL_IDENTITY_TYPES']
