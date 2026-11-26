"""
Workspace + Tenancy Foundation — Punto Cero System (FASE 8.12).

Base DECLARATIVA de espacios y organizaciones. Representa:

    Persona -> Organizacion (Tenant) -> Workspace -> Vertical

pero todavia SIN acceso real.

Que SI hay:
    - `TenantFoundation`    : organizacion (tenant_id, owner_entity_id)
    - `WorkspaceFoundation` : espacio (workspace_id, tenant_id, vertical,
                              name, status)
    - `WorkspaceMembership` : persona + workspace + relacion futura

Que NO hay — y es lo importante:
    - NO BD. NO API. NO permisos. NO acceso. NO enforcement.
    - NO usuarios nuevos, NO organizaciones reales, NO migraciones.
    - NO conexion con users/JWT/login/One/Legal/Medical/Access Bridge/
      Identity Bridge/workspace_access actual. Este modulo no los importa.
    - Nombres con sufijo Foundation/Membership para no chocar con
      `enterprise_core.TenantContext`, `entity_identity.Membership`,
      `workspace_access.WorkspaceAccess` (existentes, NO se tocan).
"""
from __future__ import annotations

import re
from typing import Literal, Tuple

from pydantic import BaseModel, Field, field_validator, model_validator

#: Verticales que pueden hospedar un workspace. Un workspace NACE atado
#: a una vertical; cambiarla es crear otro workspace, no mutar este.
KNOWN_WORKSPACE_VERTICALS: Tuple[str, ...] = (
    "legal",
    "medical",
    "one",
    "system",
)

#: Estados del workspace como ENTIDAD (no es acceso, no es permiso).
WorkspaceStatus = Literal["active", "suspended", "archived"]

#: Relaciones persona->workspace. Son VINCULOS, no permisos:
#: describen que la persona pertenece, no que puede hacer.
#: `owner` / `administrator` / `member` sin enforcement (8.12).
WorkspaceRelationship = Literal["owner", "administrator", "member"]

_ID_RE = re.compile(r"^[a-z0-9][a-z0-9_.-]{1,126}$")
_SLUG_RE = re.compile(r"^[a-z][a-z0-9_.-]*$")

#: Campos que la fundacion NUNCA puede contener (sin permisos por forma).
FORBIDDEN_WORKSPACE_FIELDS: Tuple[str, ...] = (
    "permissions",
    "roles",
    "allowed",
    "authorized",
    "token",
    "password",
    "enforced",
)


class TenantFoundation(BaseModel):
    """Organizacion propietaria. Independiente del workspace."""

    tenant_id: str = Field(..., min_length=2, max_length=128)
    owner_entity_id: str = Field(..., min_length=1, max_length=128)

    @field_validator("tenant_id")
    @classmethod
    def _valid_tenant(cls, v: str) -> str:
        v = (v or "").strip()
        if not _ID_RE.match(v):
            raise ValueError("tenant_id debe ser un identificador en minusculas")
        return v


class WorkspaceFoundation(BaseModel):
    """Espacio de trabajo: firma, clinica, consultorio u organizacion."""

    workspace_id: str = Field(..., min_length=2, max_length=128)
    tenant_id: str = Field(..., min_length=2, max_length=128)
    vertical: str = Field(..., min_length=1, max_length=32)
    name: str = Field(..., min_length=1, max_length=160)
    status: WorkspaceStatus = "active"

    @field_validator("workspace_id", "tenant_id")
    @classmethod
    def _valid_ids(cls, v: str) -> str:
        v = (v or "").strip()
        if not _ID_RE.match(v):
            raise ValueError("id debe ser un identificador en minusculas")
        return v

    @field_validator("vertical")
    @classmethod
    def _valid_vertical(cls, v: str) -> str:
        v = (v or "").strip()
        if v not in KNOWN_WORKSPACE_VERTICALS:
            raise ValueError(f"vertical desconocida: '{v}'")
        return v

    def is_usable(self) -> bool:
        """Solo `active` es utilizable. Fail-closed por forma."""
        return self.status == "active"


class WorkspaceMembership(BaseModel):
    """Persona + workspace + relacion futura. Sin permisos."""

    entity_id: str = Field(..., min_length=1, max_length=128)
    workspace_id: str = Field(..., min_length=2, max_length=128)
    relationship: WorkspaceRelationship = "member"

    @model_validator(mode="after")
    def _persona_distinta_de_workspace(self) -> "WorkspaceMembership":
        if self.entity_id.strip() == self.workspace_id.strip():
            raise ValueError(
                "persona y workspace son entidades distintas: "
                "entity_id no puede ser el workspace_id (fail-closed)"
            )
        return self


__all__ = [
    "KNOWN_WORKSPACE_VERTICALS",
    "FORBIDDEN_WORKSPACE_FIELDS",
    "WorkspaceStatus",
    "WorkspaceRelationship",
    "TenantFoundation",
    "WorkspaceFoundation",
    "WorkspaceMembership",
]

# -- Constantes de separacion arquitectonica -----------------------------

CORE_WORKSPACE_FOUNDATION_TYPES = [
    "KNOWN_WORKSPACE_VERTICALS",
    "WorkspaceStatus",
    "WorkspaceRelationship",
    "FORBIDDEN_WORKSPACE_FIELDS",
    "TenantFoundation",
    "WorkspaceFoundation",
    "WorkspaceMembership",
]

SYSTEM_WORKSPACE_FOUNDATION_TYPES = [
    "workspace_foundation",
    "tenant_foundation",
    "organization_foundation",
    "consumer_foundation",
]

VERTICAL_WORKSPACE_FOUNDATION_TYPES = [
    "legal_foundation",
    "medical_foundation",
    "business_foundation",
    "one_foundation",
]

__all__ = [
    "KNOWN_WORKSPACE_VERTICALS",
    "FORBIDDEN_WORKSPACE_FIELDS",
    "WorkspaceStatus",
    "WorkspaceRelationship",
    "TenantFoundation",
    "WorkspaceFoundation",
    "WorkspaceMembership",
    "CORE_WORKSPACE_FOUNDATION_TYPES",
    "SYSTEM_WORKSPACE_FOUNDATION_TYPES",
    "VERTICAL_WORKSPACE_FOUNDATION_TYPES",
]
