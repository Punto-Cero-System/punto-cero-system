"""Identity Runtime (S5.9 §4.3).

Afirma la identidad asociada a un consumidor ya resuelto. Consume, por forma
de contrato (duck-typed), la determinación de Consumer Registry: reconoce la
resolución previa por su constancia/estado sin importar símbolos internos.
Dependencia única y unidireccional (Consumer Registry -> Identity); Identity
no importa Consumer Registry, evitando dependencias circulares.

Fail-closed en capas: sin consumidor resuelto, sin referencia, no registrada,
no habilitada. Inmutable y funcional: `registrar` devuelve una instancia nueva.
Solo biblioteca estándar.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Mapping, Optional

from system_runtime.identity.contract import (
    IdentityAffirmation,
    IdentityReference,
    IdentityState,
)

_ATRIBUTOS_CONSTANCIA = (
    "consumidor",
    "constancia",
    "consumidor_resuelto",
    "resolved_consumer",
)


def _constancia_consumidor(resolucion) -> Optional[object]:
    for attr in _ATRIBUTOS_CONSTANCIA:
        valor = getattr(resolucion, attr, None)
        if valor is not None:
            return valor
    return None


def _consumidor_resuelto(resolucion) -> bool:
    if resolucion is None:
        return False
    if _constancia_consumidor(resolucion) is not None:
        return True
    estado = getattr(resolucion, "estado", None)
    nombre = (getattr(estado, "name", "") or "").upper()
    return "RESOLV" in nombre


@dataclass(frozen=True)
class IdentityRuntime:
    """Registro de identidades. Inmutable y funcional."""

    _identidades: Mapping[str, bool] = field(default_factory=dict)

    def registrar(self, referencia: IdentityReference) -> "IdentityRuntime":
        if referencia is None or not getattr(referencia, "referencia", None):
            raise ValueError("referencia de identidad inválida")
        nuevas = dict(self._identidades)
        nuevas[referencia.referencia] = bool(referencia.habilitado)
        return IdentityRuntime(_identidades=nuevas)

    def resolver(self, resolucion_consumidor, referencia) -> IdentityAffirmation:
        # 1) Debe existir un consumidor resuelto (rechaza bypass de Consumer Registry).
        if not _consumidor_resuelto(resolucion_consumidor):
            return IdentityAffirmation(
                estado=IdentityState.INVALID,
                causa="sin consumidor resuelto",
            )
        # 2) Debe existir una referencia de identidad.
        ref = self._normalizar(referencia)
        if ref is None or not ref.referencia:
            return IdentityAffirmation(
                estado=IdentityState.INVALID,
                causa="referencia de identidad ausente",
            )
        # 3) La identidad debe estar registrada.
        if ref.referencia not in self._identidades:
            return IdentityAffirmation(
                estado=IdentityState.UNKNOWN,
                referencia=ref.referencia,
                causa="identidad no registrada",
            )
        # 4) La identidad debe estar habilitada.
        if not self._identidades[ref.referencia]:
            return IdentityAffirmation(
                estado=IdentityState.UNAVAILABLE,
                referencia=ref.referencia,
                causa="identidad no habilitada",
            )
        # 5) Afirmación gobernada.
        return IdentityAffirmation(
            estado=IdentityState.IDENTIFIED,
            referencia=ref.referencia,
            causa=None,
        )

    @staticmethod
    def _normalizar(referencia) -> Optional[IdentityReference]:
        if referencia is None:
            return None
        if isinstance(referencia, IdentityReference):
            return referencia
        if isinstance(referencia, str):
            return IdentityReference(referencia=referencia, habilitado=True)
        ref = getattr(referencia, "referencia", None)
        if ref is None:
            return None
        return IdentityReference(
            referencia=ref,
            habilitado=bool(getattr(referencia, "habilitado", True)),
        )


# -- Constantes de separacion arquitectonica -----------------------------

CORE_IDENTITY_RUNTIME_TYPES = ['IdentityRuntime']

SYSTEM_IDENTITY_RUNTIME_TYPES = ['workspace_identity','tenant_identity','organization_identity','consumer_identity']

VERTICAL_IDENTITY_RUNTIME_TYPES = ['legal_identity','medical_identity','business_identity','one_identity']

__all__ = ['IdentityRuntime','CORE_IDENTITY_RUNTIME_TYPES','SYSTEM_IDENTITY_RUNTIME_TYPES','VERTICAL_IDENTITY_RUNTIME_TYPES']
