"""Global Entry Resolver — Punto Cero System (Core L1).

Deriva el destino existente; nunca lo selecciona.

MIGRACION DESDE LEGAL:
    Este archivo contiene la separacion arquitectonica entre Core L1,
    System Layer y Vertical:

    CORE L1 (universal):
        - GlobalEntryRejected (excepcion con codigo estable)
        - GlobalEntryResolver (resolver con validacion)
        - REJECT_INVALID_SESSION, REJECT_INVALID_CORE_CONTEXT, REJECT_INVALID_DESTINATION
        - Validacion de compatibilidad session/core_context/identity
        - Resolucion de destino (deriva, no selecciona)

    SYSTEM LAYER (system-specific):
        - Consumer routing (enrutamiento de consumidores)
        - Workspace routing (enrutamiento de workspaces)
        - Organization routing (enrutamiento organizacional)

    VERTICAL (vertical-specific):
        - Legal entry (entrada legal)
        - Medical entry (entrada medica)
        - Business entry (entrada business)
        - One entry (entrada one)

    Separacion de constantes:
        CORE_ENTRY_OPERATIONS / SYSTEM_ENTRY_OPERATIONS / VERTICAL_ENTRY_OPERATIONS
"""
from __future__ import annotations

from pydantic import ValidationError

try:
    from models.core_context import CoreContext
    from models.core_session_context import CoreSessionContext
    from models.global_entry_context import GlobalEntryContext
    from models.identity_context import IdentityContext
except ImportError:  # pragma: no cover
    try:
        from backend.models.core_context import CoreContext  # type: ignore[no-redef]
        from backend.models.core_session_context import (  # type: ignore[no-redef]
            CoreSessionContext,
        )
        from backend.models.global_entry_context import (  # type: ignore[no-redef]
            GlobalEntryContext,
        )
        from backend.models.identity_context import IdentityContext  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        CoreContext = None  # type: ignore[assignment]
        CoreSessionContext = None  # type: ignore[assignment]
        GlobalEntryContext = None  # type: ignore[assignment]
        IdentityContext = None  # type: ignore[assignment]


REJECT_INVALID_SESSION = "invalid_session"
REJECT_INVALID_CORE_CONTEXT = "invalid_core_context"
REJECT_INVALID_DESTINATION = "invalid_destination"

# -- Constantes de separacion arquitectonica -----------------------------

CORE_ENTRY_OPERATIONS = [
    "GlobalEntryRejected",
    "GlobalEntryResolver",
    "REJECT_INVALID_SESSION",
    "REJECT_INVALID_CORE_CONTEXT",
    "REJECT_INVALID_DESTINATION",
]

SYSTEM_ENTRY_OPERATIONS = [
    "consumer_routing",
    "workspace_routing",
    "organization_routing",
]

VERTICAL_ENTRY_OPERATIONS = [
    "legal_entry",
    "medical_entry",
    "business_entry",
    "one_entry",
]


class GlobalEntryRejected(Exception):
    """No se puede resolver la entrada global. Codigo estable, no prosa."""

    def __init__(self, reason: str) -> None:
        super().__init__(reason)
        self.reason = reason


class GlobalEntryResolver:
    """Deriva el destino existente; nunca lo selecciona."""

    def resolve(self, session: CoreSessionContext | None) -> GlobalEntryContext:
        if not isinstance(session, CoreSessionContext):
            raise GlobalEntryRejected(REJECT_INVALID_SESSION)

        try:
            identity = IdentityContext.model_validate(
                session.identity.model_dump()
            )
        except (AttributeError, ValidationError) as exc:
            raise GlobalEntryRejected(REJECT_INVALID_SESSION) from exc
        if not identity.is_usable() or session.status != "ACTIVE":
            raise GlobalEntryRejected(REJECT_INVALID_SESSION)

        try:
            core_context = CoreContext.model_validate(
                session.core_context.model_dump()
            )
        except (AttributeError, ValidationError) as exc:
            raise GlobalEntryRejected(REJECT_INVALID_CORE_CONTEXT) from exc

        try:
            validated_session = CoreSessionContext.model_validate(
                {
                    **session.model_dump(exclude={"identity", "core_context"}),
                    "identity": identity,
                    "core_context": core_context,
                }
            )
        except (AttributeError, ValidationError) as exc:
            raise GlobalEntryRejected(REJECT_INVALID_SESSION) from exc

        if validated_session.status != "ACTIVE":
            raise GlobalEntryRejected(REJECT_INVALID_SESSION)
        if not core_context.is_resolved():
            raise GlobalEntryRejected(REJECT_INVALID_CORE_CONTEXT)
        if core_context.identity != identity:
            raise GlobalEntryRejected(REJECT_INVALID_SESSION)
        if core_context.destination != f"{core_context.vertical}_workspace":
            raise GlobalEntryRejected(REJECT_INVALID_DESTINATION)

        try:
            return GlobalEntryContext(
                session=validated_session,
                core_context=core_context,
                destination=core_context.destination,
                status="RESOLVED",
            )
        except ValidationError as exc:
            raise GlobalEntryRejected(REJECT_INVALID_DESTINATION) from exc


__all__ = [
    "REJECT_INVALID_SESSION",
    "REJECT_INVALID_CORE_CONTEXT",
    "REJECT_INVALID_DESTINATION",
    "CORE_ENTRY_OPERATIONS",
    "SYSTEM_ENTRY_OPERATIONS",
    "VERTICAL_ENTRY_OPERATIONS",
    "GlobalEntryRejected",
    "GlobalEntryResolver",
]
