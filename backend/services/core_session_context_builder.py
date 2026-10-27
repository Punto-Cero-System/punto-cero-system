"""Core Session Context Builder — Punto Cero System (Core L1).

Construye una representacion logica; no autentica ni autoriza.

MIGRACION DESDE LEGAL:
    Este archivo contiene la separacion arquitectonica entre Core L1,
    System Layer y Vertical:

    CORE L1 (universal):
        - CoreSessionContextRejected (excepcion con codigo estable)
        - CoreSessionContextBuilder (builder con validacion)
        - REJECT_INVALID_IDENTITY, REJECT_INVALID_CORE_CONTEXT, REJECT_IDENTITY_MISMATCH
        - Validacion de compatibilidad IdentityContext/CoreContext

    SYSTEM LAYER (system-specific):
        - SYSTEM_SESSION_CONTEXT (contexto de sesion del sistema)
        - Workspace context resolution
        - Tenant context resolution
        - Organization context resolution
        - Consumer context resolution

    VERTICAL (vertical-specific):
        - VERTICAL_SESSION_CONTEXT (contexto de sesion vertical)
        - Legal context
        - Medical context
        - Business context

    Separacion de constantes:
        CORE_SESSION_CONTEXT / SYSTEM_SESSION_CONTEXT / VERTICAL_SESSION_CONTEXT
"""
from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from pydantic import ValidationError

try:
    from models.core_context import CoreContext
    from models.core_session_context import CoreSessionContext
    from models.identity_context import IdentityContext
except ImportError:  # pragma: no cover
    try:
        from backend.models.core_context import CoreContext  # type: ignore[no-redef]
        from backend.models.core_session_context import (  # type: ignore[no-redef]
            CoreSessionContext,
        )
        from backend.models.identity_context import IdentityContext  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        CoreContext = None  # type: ignore[assignment]
        CoreSessionContext = None  # type: ignore[assignment]
        IdentityContext = None  # type: ignore[assignment]


REJECT_INVALID_IDENTITY = "invalid_identity"
REJECT_INVALID_CORE_CONTEXT = "invalid_core_context"
REJECT_IDENTITY_MISMATCH = "identity_mismatch"

# -- Constantes de separacion arquitectonica -----------------------------

CORE_SESSION_CONTEXT = [
    "CoreSessionContextRejected",
    "CoreSessionContextBuilder",
    "REJECT_INVALID_IDENTITY",
    "REJECT_INVALID_CORE_CONTEXT",
    "REJECT_IDENTITY_MISMATCH",
]

SYSTEM_SESSION_CONTEXT = [
    "workspace_context",
    "tenant_context",
    "organization_context",
    "consumer_context",
]

VERTICAL_SESSION_CONTEXT = [
    "legal_context",
    "medical_context",
    "business_context",
]


class CoreSessionContextRejected(Exception):
    """El builder no puede crear una sesion. Codigo estable, no prosa."""

    def __init__(self, reason: str) -> None:
        super().__init__(reason)
        self.reason = reason


class CoreSessionContextBuilder:
    """Construye una representacion logica; no autentica ni autoriza."""

    def build(
        self,
        identity: IdentityContext | None,
        core_context: CoreContext | None,
    ) -> CoreSessionContext:
        if not isinstance(identity, IdentityContext) or not identity.is_usable():
            raise CoreSessionContextRejected(REJECT_INVALID_IDENTITY)
        if not isinstance(core_context, CoreContext):
            raise CoreSessionContextRejected(REJECT_INVALID_CORE_CONTEXT)

        try:
            validated_context = CoreContext.model_validate(
                core_context.model_dump()
            )
        except ValidationError as exc:
            raise CoreSessionContextRejected(
                REJECT_INVALID_CORE_CONTEXT
            ) from exc

        if not validated_context.is_resolved():
            raise CoreSessionContextRejected(REJECT_INVALID_CORE_CONTEXT)
        if identity != validated_context.identity:
            raise CoreSessionContextRejected(REJECT_IDENTITY_MISMATCH)

        return CoreSessionContext(
            session_id=str(uuid4()),
            identity=identity,
            core_context=validated_context,
            created_at=datetime.now(timezone.utc),
            status="ACTIVE",
        )


__all__ = [
    "REJECT_INVALID_IDENTITY",
    "REJECT_INVALID_CORE_CONTEXT",
    "REJECT_IDENTITY_MISMATCH",
    "CORE_SESSION_CONTEXT",
    "SYSTEM_SESSION_CONTEXT",
    "VERTICAL_SESSION_CONTEXT",
    "CoreSessionContextRejected",
    "CoreSessionContextBuilder",
]
