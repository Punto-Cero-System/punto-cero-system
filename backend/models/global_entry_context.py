"""Global Entry Context — Punto Cero System (Core L1).

Describe el contexto de entrada derivado por el Core, sin navegar ni elegir.

MIGRACION DESDE LEGAL:
    Este archivo contiene la separacion arquitectonica entre Core L1,
    System Layer y Vertical:

    CORE L1 (universal):
        - GlobalEntryContext (modelo con session, core_context, destination, status)
        - GlobalEntryStatus (Literal["RESOLVED"])
        - FORBIDDEN_GLOBAL_ENTRY_FIELDS (campos prohibidos)
        - _coherent_entry() (validacion fail-closed)

    SYSTEM LAYER (system-specific):
        - SYSTEM_GLOBAL_ENTRY_TYPES (consumer_routing, workspace_routing, organization_routing)

    VERTICAL (vertical-specific):
        - VERTICAL_GLOBAL_ENTRY_TYPES (legal_entry, medical_entry, business_entry, one_entry)

    Separacion de constantes:
        CORE_GLOBAL_ENTRY_TYPES / SYSTEM_GLOBAL_ENTRY_TYPES / VERTICAL_GLOBAL_ENTRY_TYPES
"""
from __future__ import annotations

from typing import Literal, Tuple

from pydantic import BaseModel, ConfigDict, Field, model_validator

try:
    from models.core_context import CoreContext
    from models.core_session_context import CoreSessionContext
except ImportError:  # pragma: no cover
    try:
        from backend.models.core_context import CoreContext  # type: ignore[no-redef]
        from backend.models.core_session_context import (  # type: ignore[no-redef]
            CoreSessionContext,
        )
    except ImportError:  # pragma: no cover
        CoreContext = None  # type: ignore[assignment]
        CoreSessionContext = None  # type: ignore[assignment]


# -- Constantes de separacion arquitectonica -----------------------------

CORE_GLOBAL_ENTRY_TYPES = [
    "GlobalEntryStatus",
    "FORBIDDEN_GLOBAL_ENTRY_FIELDS",
    "GlobalEntryContext",
]

SYSTEM_GLOBAL_ENTRY_TYPES = [
    "consumer_routing",
    "workspace_routing",
    "organization_routing",
]

VERTICAL_GLOBAL_ENTRY_TYPES = [
    "legal_entry",
    "medical_entry",
    "business_entry",
    "one_entry",
]

# -- Core L1: Constantes universales -----------------------------------

GlobalEntryStatus = Literal["RESOLVED"]

FORBIDDEN_GLOBAL_ENTRY_FIELDS: Tuple[str, ...] = (
    "permissions",
    "roles",
    "token",
    "password",
    "selected_vertical",
    "manual_choice",
    "launcher_state",
)


# -- Core L1: Modelo universal -----------------------------------------

class GlobalEntryContext(BaseModel):
    """Contexto declarativo de entrada derivado de sesion y CoreContext."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    session: CoreSessionContext
    core_context: CoreContext
    destination: str = Field(..., min_length=1, max_length=64)
    status: GlobalEntryStatus = "RESOLVED"

    @model_validator(mode="after")
    def _coherent_entry(self) -> "GlobalEntryContext":
        if self.session.status != "ACTIVE":
            raise ValueError("session debe estar activa (fail-closed)")
        if not self.core_context.is_resolved():
            raise ValueError("core_context debe estar resuelto (fail-closed)")
        if self.core_context != self.session.core_context:
            raise ValueError("core_context debe coincidir con la sesion")
        if self.destination != self.core_context.destination:
            raise ValueError("destination debe derivarse del CoreContext")
        if self.destination != f"{self.core_context.vertical}_workspace":
            raise ValueError("destination incoherente con vertical")
        return self


__all__ = [
    "GlobalEntryStatus",
    "FORBIDDEN_GLOBAL_ENTRY_FIELDS",
    "CORE_GLOBAL_ENTRY_TYPES",
    "SYSTEM_GLOBAL_ENTRY_TYPES",
    "VERTICAL_GLOBAL_ENTRY_TYPES",
    "GlobalEntryContext",
]
