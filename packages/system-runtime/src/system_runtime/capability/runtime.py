"""Runtime de Capability Registry Runtime (S5.6 / S5.9 §4.5).

Resuelve la capacidad vigente correspondiente sobre una decisión de autorización
FAVORABLE ya emitida. Fiel a S5.6 §5 (resolución) y §6 (límites): resuelve
correspondencia, no ejecuta ni autoriza; fail-closed ante entrada inválida; nunca
elige entre candidatas empatadas (INV-09).

Reconoce la decisión entrante de forma duck-typed por su determinación favorable
(AUTHORIZED), sin importar la realización de Authorization —preservando la
dependencia unidireccional Authorization -> Capability Registry (S5.9 §4.8) y
evitando imports circulares.
"""

from __future__ import annotations

from dataclasses import dataclass, replace
from typing import Optional

from system_runtime.capability.contract import (
    CapabilityContract,
    CapabilityOutcome,
    CapabilityRequest,
    CapabilityResolution,
    CapabilityState,
    RegisteredCapability,
    ResolvedCapability,
)

# Constante determinista de referencia para fallo de base: un fallo de base no
# tiene decisión que lo funde, pero toda resolución conserva una referencia estable
# y trazable (S5.6 §10.5). Marcador explícito, nunca un dato asumido.
_REF_FALLO_BASE = "sin-decision-favorable"


@dataclass(frozen=True)
class CapabilityRegistry(CapabilityContract):
    """Registro gobernado de capacidades (S5.6 §4).

    Inmutable y determinista: ``registrar`` devuelve un registro NUEVO sin mutar el
    vigente (S5.6 §4, DEC-03). ``resolver`` aplica fail-closed por base y nunca
    completa, asume ni elige entre empatadas.
    """

    _capacidades: tuple = ()

    def registrar(
        self,
        identificador: str,
        estado: CapabilityState = CapabilityState.VIGENTE,
        version: str = "1.0",
        nombre: Optional[str] = None,
    ) -> "CapabilityRegistry":
        """Registra gobernadamente una capacidad; devuelve un registro nuevo.

        Sin mutación: el registro vigente no cambia (inmutabilidad §4). No valida
        negocio ni decide resolución; solo incorpora la constancia al registro.
        """
        nueva = RegisteredCapability(
            identificador=identificador,
            version=version,
            estado=estado,
            nombre=nombre,
        )
        return replace(self, _capacidades=self._capacidades + (nueva,))

    def resolver(self, solicitud: Optional[CapabilityRequest]) -> CapabilityResolution:
        """Resuelve la capacidad vigente aplicando fail-closed por base (S5.6 §5)."""
        base = self._validar_base(solicitud)
        if base is None:
            # Falla la base: sin decisión favorable, sin referencia, entrada nula
            # o no reconocida (bypass). Fail-closed: INVALID, sin resolver (INV-07,
            # INV-08, §6).
            return CapabilityResolution(
                outcome=CapabilityOutcome.INVALID,
                causa="entrada inválida: se requiere decisión favorable y referencia",
                referencia=_REF_FALLO_BASE,
            )

        referencia = base
        vigentes = [
            c for c in self._capacidades if c.estado is CapabilityState.VIGENTE
        ]
        candidatas = [c for c in vigentes if c.identificador == referencia]

        if len(candidatas) == 1:
            elegida = candidatas[0]
            return CapabilityResolution(
                outcome=CapabilityOutcome.RESOLVED,
                causa="única capacidad vigente correspondiente",
                referencia=elegida.identificador,
                capacidad=ResolvedCapability(
                    identificador=elegida.identificador,
                    version=elegida.version,
                    estado=elegida.estado,
                ),
            )

        if len(candidatas) > 1:
            # Correspondencia múltiple no determinada: nunca elegir entre empatadas
            # (INV-09, §5). El registro declara indeterminación con causa.
            return CapabilityResolution(
                outcome=CapabilityOutcome.INDETERMINATE,
                causa=f"correspondencia múltiple ({len(candidatas)}) no determinada",
                referencia=referencia,
            )

        # Ninguna vigente coincide: distinguir ausencia real de no-vigencia (§3.4).
        existe_no_vigente = any(
            c.identificador == referencia for c in self._capacidades
        )
        if existe_no_vigente:
            return CapabilityResolution(
                outcome=CapabilityOutcome.UNAVAILABLE,
                causa="la capacidad existe pero no está vigente",
                referencia=referencia,
            )
        return CapabilityResolution(
            outcome=CapabilityOutcome.UNKNOWN,
            causa="no existe capacidad registrada para lo solicitado",
            referencia=referencia,
        )

    def _validar_base(self, solicitud: Optional[CapabilityRequest]) -> Optional[str]:
        """Valida la base de resolución; devuelve la referencia o ``None`` (fail).

        Fail-closed: exige (1) consulta presente, (2) decisión presente y
        reconocida como FAVORABLE (duck-typed), (3) referencia presente. Cualquier
        carencia retorna ``None`` y produce INVALID aguas arriba. Nunca completa.
        """
        if solicitud is None:
            return None
        decision = getattr(solicitud, "decision", None)
        if decision is None:
            return None
        if not self._es_favorable(decision):
            return None
        referencia = getattr(solicitud, "referencia", None)
        if not referencia:
            return None
        return referencia

    @staticmethod
    def _es_favorable(decision: object) -> bool:
        """Reconoce duck-typed una decisión FAVORABLE de Authorization (S5.9 §4.5).

        Sin importar Authorization. Acepta la determinación expuesta como
        ``outcome``/``estado`` cuyo valor o nombre denote ``AUTHORIZED``. Ante la
        duda, retorna ``False``: fail-closed —solo una decisión favorable reconocida
        funda resolución (INV-07).
        """
        for attr in ("outcome", "estado"):
            estado = getattr(decision, attr, None)
            if estado is None:
                continue
            valor = getattr(estado, "value", estado)
            nombre = getattr(estado, "name", "")
            if valor == "authorized" or nombre == "AUTHORIZED":
                return True
        return False



# -- Constantes de separacion arquitectonica -----------------------------

CORE_CAPABILITY_RUNTIME_TYPES = ['CapabilityRegistry']

SYSTEM_CAPABILITY_RUNTIME_TYPES = ['workspace_capability','tenant_capability','organization_capability','consumer_capability']

__all__ = ['CapabilityRegistry','CORE_CAPABILITY_RUNTIME_TYPES','SYSTEM_CAPABILITY_RUNTIME_TYPES']
