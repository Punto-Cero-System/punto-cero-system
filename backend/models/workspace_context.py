"""
Workspace Context — Punto Cero System (FASE 8.13).

Contexto espacial DECLARATIVO: lo que el Resolver devuelve para un
`entity_id`. Solo datos, sin decisiones.

Que SI hay:
    - `WorkspaceContext` : entity_id + workspace_ids + tenant_ids
                           + verticals (listas declarativas).

Que NO hay — y es lo importante:
    - NO permisos, NO roles ejecutables, NO acceso, NO enforcement.
    - NO BD, NO API. Este modulo no importa nada mas que pydantic.
"""
from __future__ import annotations

from typing import List

from pydantic import BaseModel, Field, field_validator


class WorkspaceContext(BaseModel):
    """Alcance espacial declarado de una persona. Sin acceso real."""

    entity_id: str = Field(..., min_length=1, max_length=128)
    workspace_ids: List[str] = Field(default_factory=list)
    tenant_ids: List[str] = Field(default_factory=list)
    verticals: List[str] = Field(default_factory=list)

    @field_validator("entity_id")
    @classmethod
    def _valid_entity(cls, v: str) -> str:
        v = (v or "").strip()
        if not v:
            raise ValueError("entity_id es obligatorio")
        return v

    def is_empty(self) -> bool:
        """Sin workspaces: la persona no tiene alcance declarado."""
        return len(self.workspace_ids) == 0


__all__ = ["WorkspaceContext"]

# -- Constantes de separacion arquitectonica -----------------------------

CORE_WORKSPACE_CONTEXT_TYPES = [
    "WorkspaceContext",
]

SYSTEM_WORKSPACE_CONTEXT_TYPES = [
    "workspace_workspace",
    "tenant_workspace",
    "organization_workspace",
    "consumer_workspace",
]

VERTICAL_WORKSPACE_CONTEXT_TYPES = [
    "legal_workspace",
    "medical_workspace",
    "business_workspace",
    "one_workspace",
]

__all__ = [
    "WorkspaceContext",
    "CORE_WORKSPACE_CONTEXT_TYPES",
    "SYSTEM_WORKSPACE_CONTEXT_TYPES",
    "VERTICAL_WORKSPACE_CONTEXT_TYPES",
]
