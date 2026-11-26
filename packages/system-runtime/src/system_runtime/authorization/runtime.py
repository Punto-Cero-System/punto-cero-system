"""Runtime de Authorization Runtime (S5.5 / S5.9 §4.4).

Materializa el juicio de admisibilidad: dado un contexto READY construido por Context
Runtime, confronta el acto solicitado con reglas gobernadas y emite una decisión
inmutable (AUTHORIZED, DENIED, INVALID o INDETERMINATE).

Límites estrictos (S5.5 §4, §7.3): no resuelve identidad, no resuelve consumidores,
no resuelve capacidades, no ejecuta acciones, no comunica, no audita y no modifica el
contexto que lo funda. El contexto entrante se lee por su determinación READY y se
conserva sin alterarlo.

Fail-closed: base no apto / ausente / inconsistente / incompleta / no reconocida
(bypass) produce INVALID. Nunca asume información ni completa datos.

Determinismo: sin estado mutable, sin aleatoriedad ni reloj; misma entrada produce la
misma decisión. Inmutabilidad: las decisiones son frozen y las reglas se añaden por
un registro que devuelve un runtime nuevo, sin mutar el existente.

Neutralidad: las reglas son gobernadas y opacas (accion -> outcome); el Core no
incorpora dominios, productos, verticales, roles ni permisos reales. Solo biblioteca
estándar; sin dependencia de `backend/`.
"""
from __future__ import annotations

from typing import Optional

from system_runtime.authorization.contract import (
    AuthorizationContract,
    AuthorizationDecision,
    AuthorizationOutcome,
    AuthorizationRequest,
)

# Marcador de referencia para decisiones sin base válida (determinista, estable).
_REFERENCIA_SIN_BASE = "sin-contexto-valido"

# Los valores que una regla gobernada puede declarar para un acto. INVALID queda
# excluido a propósito: está reservado al fallo de base, nunca es un juicio de regla.
_REGLAS_VALIDAS = (
    AuthorizationOutcome.AUTHORIZED,
    AuthorizationOutcome.DENIED,
    AuthorizationOutcome.INDETERMINATE,
)


def _nombre_determinacion(contexto: object) -> Optional[str]:
    """Lee la determinación del contexto de forma duck-typed (READY / INVALID / ...).

    Reconoce el contexto por su atributo ``outcome`` (nombre o valor), sin importar la
    realización de Context ni acoplar el módulo a ella.
    """
    outcome = getattr(contexto, "outcome", None)
    if outcome is None:
        return None
    return getattr(outcome, "name", None) or getattr(outcome, "value", None)


def _contexto_construido(contexto: object) -> Optional[object]:
    """Extrae el contexto construido (``contexto``) solo si porta identificador.

    Fail-closed: si la determinación declara READY pero no trae un contexto con
    identificador, se trata como base inconsistente (se devuelve ``None``).
    """
    construido = getattr(contexto, "contexto", None)
    if construido is None:
        return None
    if not getattr(construido, "identificador", None):
        return None
    return construido


class AuthorizationRuntime:
    """Legacy decision component; not used by GrantExecutionRuntime.

    Retained temporarily for migration compatibility. Do not use it to govern
    grant-based execution.

    Runtime de juicio de admisibilidad del Core.

    Se construye con un conjunto opcional de reglas gobernadas (``accion`` -> outcome).
    Es inmutable: :meth:`definir_regla` devuelve un runtime nuevo sin mutar el actual.
    """

    def __init__(self, reglas: Optional[dict] = None) -> None:
        inicial = dict(reglas) if reglas else {}
        for accion, decision in inicial.items():
            if decision not in _REGLAS_VALIDAS:
                raise ValueError(
                    "Regla inválida: una regla gobernada solo puede declarar "
                    "AUTHORIZED, DENIED o INDETERMINATE; INVALID es fallo de base."
                )
        self._reglas = inicial

    def definir_regla(self, accion: str, decision: AuthorizationOutcome) -> "AuthorizationRuntime":
        """Devuelve un runtime nuevo con la regla añadida (inmutabilidad, determinismo)."""
        if decision not in _REGLAS_VALIDAS:
            raise ValueError(
                "Regla inválida: una regla gobernada solo puede declarar "
                "AUTHORIZED, DENIED o INDETERMINATE."
            )
        nuevas = dict(self._reglas)
        nuevas[accion] = decision
        return AuthorizationRuntime(nuevas)

    def autorizar(self, solicitud: Optional[AuthorizationRequest]) -> AuthorizationDecision:
        """Juzga la solicitud aplicando fail-closed por base y reglas gobernadas."""
        # Fail-closed: sin solicitud o sin contexto es bypass/entrada inválida.
        if solicitud is None:
            return AuthorizationDecision(
                AuthorizationOutcome.INVALID,
                "solicitud nula: no hay base que funde el juicio (bypass)",
                _REFERENCIA_SIN_BASE,
                None,
            )
        contexto = getattr(solicitud, "contexto", None)
        if contexto is None:
            return AuthorizationDecision(
                AuthorizationOutcome.INVALID,
                "solicitud sin contexto: la base de juicio está ausente (bypass)",
                _REFERENCIA_SIN_BASE,
                None,
            )

        determinacion = _nombre_determinacion(contexto)
        # Fail-closed: solo una base READY es evaluable. INVALID/INCOMPLETE/
        # INCONSISTENT (y cualquier base no reconocida) son fallo de base.
        if determinacion != "READY":
            return AuthorizationDecision(
                AuthorizationOutcome.INVALID,
                f"contexto no apto para juicio (determinación: {determinacion})",
                _REFERENCIA_SIN_BASE,
                None,
            )

        construido = _contexto_construido(contexto)
        if construido is None:
            # READY declarado pero sin contexto construido íntegro: inconsistente.
            return AuthorizationDecision(
                AuthorizationOutcome.INVALID,
                "contexto READY sin contexto construido íntegro (inconsistente)",
                _REFERENCIA_SIN_BASE,
                None,
            )

        referencia = getattr(construido, "identificador", _REFERENCIA_SIN_BASE)
        accion = getattr(solicitud, "accion", None)

        # Fail-closed: sin acto planteado no hay nada que juzgar -> abstención.
        if not accion:
            return AuthorizationDecision(
                AuthorizationOutcome.INDETERMINATE,
                "sin acto solicitado: no existe regla aplicable (abstención gobernada)",
                referencia,
                construido,
            )

        decision = self._reglas.get(accion)
        if decision is AuthorizationOutcome.AUTHORIZED:
            return AuthorizationDecision(
                AuthorizationOutcome.AUTHORIZED,
                f"acto autorizado por regla gobernada: {accion}",
                referencia,
                construido,
            )
        if decision is AuthorizationOutcome.DENIED:
            return AuthorizationDecision(
                AuthorizationOutcome.DENIED,
                f"acto denegado por regla gobernada: {accion}",
                referencia,
                construido,
            )
        # Sin regla (o regla explícita de abstención): indeterminación gobernada.
        return AuthorizationDecision(
            AuthorizationOutcome.INDETERMINATE,
            f"sin regla gobernada que permita juzgar el acto: {accion}",
            referencia,
            construido,
        )


# Verificación de conformidad estructural con el contrato (sin acoplar la clase).
_ = AuthorizationContract  # el runtime satisface el protocolo por su método autorizar



# -- Constantes de separacion arquitectonica -----------------------------

CORE_AUTHORIZATION_RUNTIME_TYPES = ['AuthorizationRuntime']

SYSTEM_AUTHORIZATION_RUNTIME_TYPES = ['workspace_authorization','tenant_authorization','organization_authorization','consumer_authorization']

VERTICAL_AUTHORIZATION_RUNTIME_TYPES = ['legal_authorization','medical_authorization','business_authorization','one_authorization']

__all__ = ['AuthorizationRuntime','CORE_AUTHORIZATION_RUNTIME_TYPES','SYSTEM_AUTHORIZATION_RUNTIME_TYPES','VERTICAL_AUTHORIZATION_RUNTIME_TYPES']
