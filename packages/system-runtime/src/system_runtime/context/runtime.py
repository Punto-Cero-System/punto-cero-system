"""Runtime de Context Runtime (S5.4 / S5.9 §4.3–§4.4).

Construye el contexto único de una ejecución componiendo determinaciones YA
resueltas por Consumer Registry (§4.2) e Identity Runtime (§4.3). No revalida lo
resuelto ni añade determinaciones propias: conserva lo recibido y declara la
aptitud del contexto por grados (válido, consistente, completo, apto — S5.4 §7).

Dependencia unidireccional: consume Consumer Registry e Identity por sus
contratos; no crea dependencia inversa (S5.9 §4.8). Reconoce las determinaciones
de forma duck-typed (por su API pública), sin importarlas, de modo que una etapa
solo consume la determinación del emisor y nunca se acopla a su realización.

Fail-closed: nunca completa datos faltantes ni asume identidad o consumidor.
Neutral de dominio: no conoce productos ni verticales. Solo biblioteca estándar.
"""
from __future__ import annotations

import itertools

from system_runtime.context.contract import (
    BuiltContext,
    ContextOutcome,
    ContextResolution,
)


class ContextRuntime:
    """Construcción del contexto único por ejecución (S5.4 DEC-01).

    El runtime no resuelve nada: recibe la constancia del consumidor resuelto y
    la afirmación de la identidad activa y las compone en un contexto inmutable.
    Cada construcción que alcanza ``READY`` produce un identificador nuevo y no
    reutilizable (S5.4 §4.1, DEC-01).
    """

    def __init__(self) -> None:
        # Generador de identificadores únicos y no reutilizables por runtime.
        self._secuencia = itertools.count(1)

    # -- API pública --------------------------------------------------------

    def construir(self, solicitud: object) -> ContextResolution:
        """Compone el contexto de la ejecución aplicando fail-closed por grados.

        ``solicitud`` porta ``consumo`` (determinación de Consumer Registry) e
        ``identidad`` (afirmación de Identity Runtime). Context los lee sin
        modificarlos y declara el grado alcanzado.
        """
        # --- Grado de validez / bypass: sin etapas previas no hay contexto ---
        if solicitud is None:
            return ContextResolution(
                ContextOutcome.INVALID,
                "bypass: la construcción no atravesó las etapas previas",
            )

        consumo = getattr(solicitud, "consumo", None)
        identidad = getattr(solicitud, "identidad", None)

        # INV-07: sin consumidor resuelto no hay contexto.
        if consumo is None:
            return ContextResolution(
                ContextOutcome.INVALID,
                "dependencia previa ausente: sin determinación de Consumer Registry",
            )
        # INV-06: sin identidad activa no hay contexto.
        if identidad is None:
            return ContextResolution(
                ContextOutcome.INVALID,
                "dependencia previa ausente: sin determinación de Identity Runtime",
            )

        # La determinación de origen debe ser positiva (S5.4 §5).
        if not getattr(consumo, "resuelto", False):
            return ContextResolution(
                ContextOutcome.INVALID,
                "consumidor no resuelto: falta la constancia de consumo",
            )
        if not getattr(identidad, "identificada", False):
            return ContextResolution(
                ContextOutcome.INVALID,
                "identidad no activa: falta la afirmación de identidad vigente",
            )

        # --- Grado de consistencia: las determinaciones no se contradicen ---
        consumidor = getattr(consumo, "consumidor", None)
        estado = getattr(consumidor, "estado", None) if consumidor is not None else None
        valor_estado = str(getattr(estado, "value", estado)) if estado is not None else None
        if valor_estado is not None and valor_estado != "habilitado":
            # Resuelto pero no habilitado: contradicción interna de la determinación.
            return ContextResolution(
                ContextOutcome.INCONSISTENT,
                "consumidor resuelto sin constancia habilitada",
            )

        # --- Grado de completitud: todas las dimensiones fundantes presentes ---
        if consumidor is None:
            return ContextResolution(
                ContextOutcome.INCOMPLETE,
                "sin constancia de consumidor resuelto",
            )
        identificador = getattr(consumidor, "identificador", None)
        if not identificador:
            return ContextResolution(
                ContextOutcome.INCOMPLETE,
                "sin identificador estable de consumidor",
            )
        referencia = getattr(identidad, "referencia", None)
        if not referencia:
            return ContextResolution(
                ContextOutcome.INCOMPLETE,
                "sin referencia de identidad activa",
            )

        # --- Contexto apto: válido, consistente y completo (S5.4 §7.4) ---
        contexto = BuiltContext(
            identificador=self._nuevo_identificador(),
            consumidor=consumidor,
            identidad=identidad,
        )
        return ContextResolution(ContextOutcome.READY, None, contexto)

    # -- Internos -----------------------------------------------------------

    def _nuevo_identificador(self) -> str:
        """Identificador estable y no reutilizable del contexto (S5.4 DEC-01)."""
        return f"context:{next(self._secuencia)}"


# -- Constantes de separacion arquitectonica -----------------------------

CORE_CONTEXT_RUNTIME_TYPES = ['ContextRuntime']

SYSTEM_CONTEXT_RUNTIME_TYPES = ['workspace_context_runtime','tenant_context_runtime','organization_context_runtime','consumer_context_runtime']

__all__ = ['ContextRuntime','CORE_CONTEXT_RUNTIME_TYPES','SYSTEM_CONTEXT_RUNTIME_TYPES']
