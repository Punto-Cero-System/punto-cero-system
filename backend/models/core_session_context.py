"""Core Session Context - Punto Cero System (Core L1).

Representa una sesion logica del Core. No es autenticacion ni concede acceso.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal, Tuple

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

try:
    from models.core_context import CoreContext
    from models.identity_context import IdentityContext
except ImportError:  # pragma: no cover
    try:
        from backend.models.core_context import CoreContext  # type: ignore[no-redef]
        from backend.models.identity_context import IdentityContext  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        CoreContext = None  # type: ignore[assignment]
        IdentityContext = None  # type: ignore[assignment]


# -- Constantes de separacion arquitectonica -----------------------------

CORE_SESSION_CONTEXT_TYPES = [
    "CoreSessionStatus",
    "FORBIDDEN_CORE_SESSION_FIELDS",
    "CoreSessionContext",
]

SYSTEM_SESSION_CONTEXT_TYPES = [
    "workspace_context",
    "tenant_context",
    "organization_context",
    "consumer_context",
]

VERTICAL_SESSION_CONTEXT_TYPES = [
    "legal_context",
    "medical_context",
    "business_context",
]

# -- Core L1: Constantes universales -----------------------------------

CoreSessionStatus = Literal["ACTIVE", "INVALID"]

FORBIDDEN_CORE_SESSION_FIELDS: Tuple[str, ...] = (
    "password",
    "jwt",
    "token",
    "permissions",
    "roles",
    "authorization",
    "workspace_access",
)


# -- Core L1: Modelo universal -----------------------------------------

class CoreSessionContext(BaseModel):
    """Descriptor inmutable de una sesion logica del Core."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    session_id: str = Field(..., min_length=1, max_length=64)
    identity: IdentityContext
    core_context: CoreContext
    created_at: datetime
    status: CoreSessionStatus = "ACTIVE"

    @field_validator("session_id")
    @classmethod
    def _valid_session_id(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("session_id es obligatorio")
        return value

    @field_validator("created_at")
    @classmethod
    def _timezone_aware(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("created_at debe incluir zona horaria")
        return value.astimezone(timezone.utc)

    @model_validator(mode="after")
    def _valid_session_context(self) -> "CoreSessionContext":
        if self.status != "INVALID" and not self.identity.is_usable():
            raise ValueError("identity debe ser utilizable (fail-closed)")
        if self.identity != self.core_context.identity:
            raise ValueError("identity no coincide con core_context.identity")
        if self.status == "ACTIVE" and not self.core_context.is_resolved():
            raise ValueError("core_context debe estar resuelto (fail-closed)")
        return self


__all__ = [
    "CoreSessionStatus",
    "FORBIDDEN_CORE_SESSION_FIELDS",
    "CORE_SESSION_CONTEXT_TYPES",
    "SYSTEM_SESSION_CONTEXT_TYPES",
    "VERTICAL_SESSION_CONTEXT_TYPES",
    "CoreSessionContext",
]
