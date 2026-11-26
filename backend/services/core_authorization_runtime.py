"""
Core Authorization Runtime — FASE 8.9 (READ-ONLY).

PRIMER RUNTIME REAL DEL CORE. No implementa autorizacion productiva:
conecta las piezas que ya existen.

Flujo interno (solo modelos existentes, cero consultas externas):

    IdentityContext
        -> AuthorizationRequest
        -> CapabilityRegistry
        -> PermissionDefinition
        -> AuthorizationDecision
        -> status = UNKNOWN (siempre)

Que hace:
    1. Valida un `IdentityContext` utilizable (mismo criterio que la
       8.7: identidad suspendida/inactiva no llega a tener peticion).
    2. Resuelve la `CapabilityDefinition` del catalogo 8.8 por
       `(id, specialty)`.
    3. Resuelve la `PermissionDefinition` dentro de esa capacidad.
    4. Construye un `AuthorizationRequest` (pydantic revalida la
       identidad utilizable — doble barrera fail-closed).
    5. Construye un `AuthorizationDecision` SIEMPRE con
       `status=UNKNOWN`, `basis="policy_not_implemented"`,
       `productive=False`, `enforced=False`.

Que NO hace (limite absoluto de la fase):
    - NO produce ALLOW. NO produce DENY. Un guard de invariante
      aborta siquiera si el modelo cambiara bajo los pies.
    - NO consulta `workspace_access`, JWT, roles, usuarios ni Mongo.
      Trabaja unicamente con `IdentityContext` + catalogo 8.8.
    - NO modifica Identity Bridge, Capability Registry, Authorization
      Foundation, login, ni ninguna vertical. Todo es aditivo.
    - NO activa ningun flag de activacion de puentes.
    - NO crea identidades, permisos, capacidades, contratos ni
      verticales: solo CONSUME los que ya existen.

Semantica de fallo (fail-closed) — la decision clave de la fase:
    - Si la evaluacion NO PUEDE ejecutarse (identidad invalida,
      catalogo vacio, capacidad o permiso inexistente), el runtime NO
      devuelve una decision: lanza `RuntimeRejected` con un codigo
      estable. Fabricar una decision UNKNOWN para un permiso que no
      existe trataria vocabulario ajeno como si fuera real.
    - Si la evaluacion SI se ejecuta, la decision es SIEMPRE UNKNOWN.
      Dos estados, ni uno mas: o no hay decision, o hay UNKNOWN.

Proximo eslabon: cuando exista un motor de politica, consumira este
mismo `evaluate()`; hasta entonces el resultado es vocabulario, no
politica.
"""
from __future__ import annotations

from typing import Optional

try:
    from models.identity_context import IdentityContext
    from models.authorization_foundation import (
        AuthorizationDecision,
        AuthorizationRequest,
    )
    from models.capability_registry import (
        KNOWN_MEDICAL_SPECIALTIES,
        CapabilityDefinition,
        CapabilityRegistry,
        PermissionDefinition,
        build_registry,
    )
except ImportError:  # pragma: no cover
    from backend.models.identity_context import (  # type: ignore[no-redef]
        IdentityContext,
    )
    from backend.models.authorization_foundation import (  # type: ignore[no-redef]
        AuthorizationDecision,
        AuthorizationRequest,
    )
    from backend.models.capability_registry import (  # type: ignore[no-redef]
        KNOWN_MEDICAL_SPECIALTIES,
        CapabilityDefinition,
        CapabilityRegistry,
        PermissionDefinition,
        build_registry,
    )


#: Basis estable de ESTE runtime: la politica aun no esta implementada.
RUNTIME_BASIS = "policy_not_implemented"

#: Estado unico que este runtime emite. Jamas sale de aqui ALLOW/DENY.
RUNTIME_STATUS = "UNKNOWN"

# ── Codigos de rechazo. Son codigos, no prosa. ──────────────────────

#: Se pidio evaluar sin identidad (None / argumento ausente).
REJECT_MISSING_CONTEXT = "missing_context"
#: La identidad no es un IdentityContext utilizable.
REJECT_INVALID_CONTEXT = "invalid_context"
#: El catalogo no tiene capacidades (solo posible por bypass de modelo).
REJECT_EMPTY_REGISTRY = "empty_registry"
#: El permission_id no tiene formato <domain>.<resource>.<action>.
REJECT_MALFORMED_PERMISSION = "malformed_permission"
#: El dominio/recurso no existe en el catalogo 8.8.
REJECT_UNKNOWN_CAPABILITY = "unknown_capability"
#: La capacidad existe pero no cubre esa accion.
REJECT_UNKNOWN_PERMISSION = "unknown_permission"
#: specialty fuera de las especialidades medicas conocidas.
REJECT_UNKNOWN_SPECIALTY = "unknown_specialty"
#: specialty aplicada a un dominio distinto de `medical`.
REJECT_SPECIALTY_NOT_MEDICAL = "specialty_not_medical"
#: El decision guard detecto una violacion de invariantes (aborta).
REJECT_INVARIANT_VIOLATION = "invariant_violation"


class RuntimeRejected(Exception):
    """El runtime no puede evaluar. NO hay decision.

    `reason` es un codigo estable, no prosa. Los codigos son el
    contrato: cambiarlos es una ruptura de compatibilidad.
    """

    def __init__(self, reason: str) -> None:
        super().__init__(reason)
        self.reason = reason



class CoreAuthorizationRuntime:
    """Runtime de autorizacion del Core, READ-ONLY.

    Conecta IdentityContext + CapabilityRegistry + los modelos de la
    8.7 para producir decisiones UNKNOWN. No consulta nada externo, no
    decide politica y no puede emitir ALLOW/DENY.

    El catalogo se inyecta (o se construye con `build_registry()`):
    el runtime NUNCA lo muta — solo lo lee.
    """

    def __init__(self, registry: Optional[CapabilityRegistry] = None) -> None:
        # Sin dependencias ocultas: catalogo inyectado o semilla 8.8.
        self._registry = registry if registry is not None else build_registry()

    @property
    def registry(self) -> CapabilityRegistry:
        """Catalogo 8.8 consumido por el runtime (solo lectura, fail-closed)."""
        return self._require_non_empty_registry()

    # ── Resolucion (paso 2 y 3 del flujo) ────────────────────────

    def get_capability(
        self,
        permission_id: str,
        specialty: Optional[str] = None,
    ) -> CapabilityDefinition:
        """Capacidad del catalogo que cubre `permission_id`.

        La clave es `(capability_id, specialty)`: `medical.record` con
        `specialty="doctor"` y sin specialty son entradas distintas.
        Falla cerrado con `RuntimeRejected` si no existe.
        """
        self._require_non_empty_registry()
        # Vocabulario primero: formato/dominio/accion conocidos (8.7).
        normalized = self._normalize_permission_id(permission_id)
        capability_id = ".".join(normalized.split(".")[:2])
        if specialty is not None:
            # `specialty` solo existe en el dominio `medical` (8.8).
            if not capability_id.startswith("medical."):
                raise RuntimeRejected(REJECT_SPECIALTY_NOT_MEDICAL)
            if specialty not in KNOWN_MEDICAL_SPECIALTIES:
                raise RuntimeRejected(REJECT_UNKNOWN_SPECIALTY)
        for capability in self._registry.capabilities:
            if capability.id == capability_id and capability.specialty == specialty:
                return capability
        raise RuntimeRejected(REJECT_UNKNOWN_CAPABILITY)

    def _require_non_empty_registry(self) -> CapabilityRegistry:
        """Catalogo cargado o rechazo fail-closed (sin vocabulario)."""
        if self._registry is None or not self._registry.capabilities:
            raise RuntimeRejected(REJECT_EMPTY_REGISTRY)
        return self._registry

    @staticmethod
    def _normalize_permission_id(permission_id: object) -> str:
        """Normaliza un id de permiso (`strip`, sin alterar semantica)."""
        if not isinstance(permission_id, str):
            raise RuntimeRejected(REJECT_UNKNOWN_PERMISSION)
        normalized = permission_id.strip()
        if not normalized:
            raise RuntimeRejected(REJECT_UNKNOWN_PERMISSION)
        return normalized


    def get_permission(
        self,
        permission_id: str,
        specialty: Optional[str] = None,
    ) -> PermissionDefinition:
        """Permiso nominal del catalogo, dentro de su capacidad."""
        capability = self.get_capability(permission_id, specialty=specialty)
        normalized = self._normalize_permission_id(permission_id)
        for permission in capability.permissions:
            if permission.id == normalized:
                return permission
        raise RuntimeRejected(REJECT_UNKNOWN_PERMISSION)


    # ── Evaluacion (el metodo de la fase) ────────────────────────

    def evaluate(
        self,
        identity_context: Optional[IdentityContext],
        permission_id: str,
        specialty: Optional[str] = None,
    ) -> AuthorizationDecision:
        """Evalua una peticion SIN politica -> decision UNKNOWN.

        Pasos: valida identidad -> capacidad -> permiso -> request ->
        decision. Siempre `status=UNKNOWN`, `basis` =
        `policy_not_implemented`, `productive=False`, `enforced=False`.

        Si la evaluacion no puede ejecutarse (identidad invalida,
        catalogo vacio, capacidad/permiso inexistente) NO devuelve
        decision: lanza `RuntimeRejected` (fail-closed). Esta via jamas
        produce ALLOW ni DENY.
        """
        # 1. Validar IdentityContext (fail-closed: sin identidad
        #    utilizable no existe peticion, luego no existe decision).
        context = self._require_usable_context(identity_context)

        # 2 y 3. Capacidad y permiso del catalogo (solo lectura).
        capability = self.get_capability(permission_id, specialty=specialty)
        permission = self.get_permission(permission_id, specialty=specialty)

        # 4. Peticion contractual (pydantic revalida identidad
        #    utilizable: doble barrera, ambas fail-closed).
        request = AuthorizationRequest(
            identity_context=context,
            action=permission.action,
            resource=permission.resource,
            request_ref=f"runtime:{capability.id}",
        )

        # 5 y 6. Decision SIEMPRE UNKNOWN, nunca ALLOW ni DENY.
        decision = AuthorizationDecision(
            identity_context=request.identity_context,
            action=request.action,
            resource=request.resource,
            basis=RUNTIME_BASIS,
            status=RUNTIME_STATUS,
        )

        # Guard de invariante: si alguna vez el modelo permitiera otra
        # cosa, el runtime aborta en lugar de emitirla.
        if (
            decision.status != RUNTIME_STATUS
            or decision.basis != RUNTIME_BASIS
            or decision.enforced is not False
            or decision.productive is not False
        ):
            raise RuntimeRejected(REJECT_INVARIANT_VIOLATION)
        return decision

    # ── Validaciones internas (todas fallan cerrado) ──────────────

    @staticmethod
    def _require_usable_context(
        identity_context: Optional[IdentityContext],
    ) -> IdentityContext:
        if identity_context is None:
            raise RuntimeRejected(REJECT_MISSING_CONTEXT)
        if not isinstance(identity_context, IdentityContext):
            raise RuntimeRejected(REJECT_INVALID_CONTEXT)
        if not identity_context.is_usable():
            raise RuntimeRejected(REJECT_INVALID_CONTEXT)
        return identity_context


# -- Constantes de separacion arquitectonica -----------------------------

CORE_AUTHORIZATION_RUNTIME_TYPES = [
    "CoreAuthorizationRuntime",
    "RuntimeRejected",
    "evaluate",
    "get_capability",
    "get_permission",
]

SYSTEM_AUTHORIZATION_RUNTIME_TYPES = [
    "workspace_authorization",
    "tenant_authorization",
    "organization_authorization",
    "consumer_authorization",
]

VERTICAL_AUTHORIZATION_RUNTIME_TYPES = [
    "legal_authorization",
    "medical_authorization",
    "business_authorization",
    "one_authorization",
]

__all__ = [
    "RUNTIME_BASIS",
    "RUNTIME_STATUS",
    "REJECT_MISSING_CONTEXT",
    "REJECT_INVALID_CONTEXT",
    "REJECT_EMPTY_REGISTRY",
    "REJECT_MALFORMED_PERMISSION",
    "REJECT_UNKNOWN_CAPABILITY",
    "REJECT_UNKNOWN_PERMISSION",
    "REJECT_UNKNOWN_SPECIALTY",
    "REJECT_SPECIALTY_NOT_MEDICAL",
    "REJECT_INVARIANT_VIOLATION",
    "RuntimeRejected",
    "CoreAuthorizationRuntime",
    "CORE_AUTHORIZATION_RUNTIME_TYPES",
    "SYSTEM_AUTHORIZATION_RUNTIME_TYPES",
    "VERTICAL_AUTHORIZATION_RUNTIME_TYPES",
]
