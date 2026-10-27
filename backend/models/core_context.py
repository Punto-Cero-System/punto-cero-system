"""Core Context — Punto Cero System (Core L1).

Primer objeto que consume el contexto COMPLETO del Core:

    IdentityContext -> WorkspaceResolver -> WorkspaceContext
    -> VerticalContextBinder -> VerticalContext -> CoreContext

Que SI hay (exactamente siete campos):

    - identity   : IdentityContext minimo recibido (8.6).
    - workspace  : workspace_id resuelto.
    - tenant     : tenant_id resuelto.
    - vertical   : legal | medical (8.15).
    - specialty  : doctor | dentist | nurse | psychologist | None.
    - destination: legal_workspace | medical_workspace.
    - status     : RESOLVED (unico estado posible por forma).

Que NO hay:
    - NO permissions, NO roles, NO allow, NO deny, NO authorized,
      NO token, NO session. Sin permisos POR FORMA.
    - NO autorizacion, NO routing, NO launcher, NO redirects.
    - NO BD, NO API, NO JWT, NO frontend: solo pydantic/typing.
    - NO decision: CoreContext describe lo resuelto; no elige.

MIGRACION DESDE LEGAL:
    Este archivo contiene la separacion arquitectonica entre Core L1,
    System Layer y Vertical:

    CORE L1 (universal):
        - CoreContext (modelo con 7 campos exactos)
        - CoreContextStatus (Literal["RESOLVED"])
        - FORBIDDEN_CORE_CONTEXT_FIELDS (campos prohibidos)
        - is_resolved() (validacion)
        - describe() (serializacion)

    SYSTEM LAYER (system-specific):
        - SYSTEM_CONTEXT_TYPES (workspace_context, tenant_context, organization_context, consumer_context)

    VERTICAL (vertical-specific):
        - VERTICAL_CONTEXT_TYPES (legal_context, medical_context, business_context)
        - KNOWN_CONTEXT_VERTICALS (legal, medical)
        - KNOWN_CONTEXT_SPECIALTIES (doctor, dentist, nurse, psychologist)
        - KNOWN_DESTINATIONS (legal_workspace, medical_workspace)

    Separacion de constantes:
        CORE_CONTEXT_TYPES / SYSTEM_CONTEXT_TYPES / VERTICAL_CONTEXT_TYPES
"""
from __future__ import annotations

from typing import Literal, Optional, Tuple

from pydantic import BaseModel, Field, model_validator

try:
    from models.identity_context import IdentityContext
    from models.vertical_context import (
        KNOWN_CONTEXT_SPECIALTIES,
        KNOWN_CONTEXT_VERTICALS,
        KNOWN_DESTINATIONS,
    )
except ImportError:  # pragma: no cover
    try:
        from backend.models.identity_context import IdentityContext  # type: ignore[no-redef]
        from backend.models.vertical_context import (  # type: ignore[no-redef]
            KNOWN_CONTEXT_SPECIALTIES,
            KNOWN_CONTEXT_VERTICALS,
            KNOWN_DESTINATIONS,
        )
    except ImportError:  # pragma: no cover
        IdentityContext = None  # type: ignore[assignment]
        KNOWN_CONTEXT_SPECIALTIES = ("doctor", "dentist", "nurse", "psychologist")
        KNOWN_CONTEXT_VERTICALS = ("legal", "medical")
        KNOWN_DESTINATIONS = ("legal_workspace", "medical_workspace")

# -- Constantes de separacion arquitectonica -----------------------------

CORE_CONTEXT_TYPES = [
    "CoreContextStatus",
    "FORBIDDEN_CORE_CONTEXT_FIELDS",
    "CoreContext",
]

SYSTEM_CONTEXT_TYPES = [
    "workspace_context",
    "tenant_context",
    "organization_context",
    "consumer_context",
]

VERTICAL_CONTEXT_TYPES = [
    "legal_context",
    "medical_context",
    "business_context",
    "KNOWN_CONTEXT_VERTICALS",
    "KNOWN_CONTEXT_SPECIALTIES",
    "KNOWN_DESTINATIONS",
]

class CoreContext(BaseModel):
    """Contexto completo del Core. Descriptor final, sin decisiones."""

    identity: IdentityContext
    workspace: str = Field(..., min_length=2, max_length=128)
    tenant: str = Field(..., min_length=2, max_length=128)
    vertical: str = Field(..., min_length=1, max_length=32)
    specialty: Optional[str] = Field(default=None, max_length=32)
    destination: str = Field(..., min_length=1, max_length=64)
    status: CoreContextStatus = "RESOLVED"

    @model_validator(mode="after")
    def _coherencia_fail_closed(self) -> "CoreContext":
        if not self.identity.is_usable():
            raise ValueError("identity debe ser utilizable (fail-closed)")
        vert = (self.vertical or "").strip()
        if vert not in KNOWN_CONTEXT_VERTICALS:
            raise ValueError("vertical debe ser legal|medical (fail-closed)")
        spec = (self.specialty or "").strip() or None
        if vert == "legal" and spec is not None:
            raise ValueError("specialty solo existe en medical (fail-closed)")
        if spec is not None and spec not in KNOWN_CONTEXT_SPECIALTIES:
            raise ValueError(f"specialty desconocida: '{spec}'")
        dest = (self.destination or "").strip()
        if dest != f"{vert}_workspace":
            raise ValueError("destination incoherente con vertical (fail-closed)")
        object.__setattr__(self, "vertical", vert)
        object.__setattr__(self, "specialty", spec)
        object.__setattr__(self, "destination", dest)
        return self

    def is_resolved(self) -> bool:
        """Un CoreContext entregado siempre es RESOLVED (fail-closed)."""
        return self.status == "RESOLVED"

    def describe(self) -> dict:
        """Forma de transporte: exactamente los siete campos, sin decisiones."""
        return {
            "identity": self.identity.describe(),
            "workspace": self.workspace,
            "tenant": self.tenant,
            "vertical": self.vertical,
            "specialty": self.specialty,
            "destination": self.destination,
            "status": self.status,
        }


__all__ = [
    "CoreContextStatus",
    "FORBIDDEN_CORE_CONTEXT_FIELDS",
    "CORE_CONTEXT_TYPES",
    "SYSTEM_CONTEXT_TYPES",
    "VERTICAL_CONTEXT_TYPES",
    "CoreContext",
]

VERTICAL_CONTEXT_TYPES = [
    "legal_context",
    "medical_context",
    "business_context",
    "KNOWN_CONTEXT_VERTICALS",
    "KNOWN_CONTEXT_SPECIALTIES",
    "KNOWN_DESTINATIONS",
]

CoreContextStatus = Literal["RESOLVED"]

FORBIDDEN_CORE_CONTEXT_FIELDS: Tuple[str, ...] = (
    "permissions",
    "roles",
    "allow",
    "deny",
    "authorized",
    "token",
    "session",
)
