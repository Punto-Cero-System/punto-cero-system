"""Vertical Context - Punto Cero System (Core L1).

Lenguaje comun del Core: el contexto profesional/productivo resuelto
para una persona en un workspace. DECLARATIVO, sin routing, sin
autorizacion.

MIGRACION DESDE LEGAL:
    Este archivo contiene la separacion arquitectonica entre Core L1,
    System Layer y Vertical:

    CORE L1 (universal):
        - VerticalContext (modelo con entity_id, tenant_id, workspace_id, vertical, specialty, destination, status)
        - ContextStatus (Literal["RESOLVED", "PARTIAL", "UNKNOWN", "INVALID"])
        - KNOWN_CONTEXT_VERTICALS (legal, medical)
        - KNOWN_CONTEXT_SPECIALTIES (doctor, dentist, nurse, psychologist)
        - KNOWN_DESTINATIONS (legal_workspace, medical_workspace)
        - FORBIDDEN_CONTEXT_FIELDS (campos prohibidos)
        - is_usable() (validacion universal)

    SYSTEM LAYER (system-specific):
        - SYSTEM_VERTICAL_CONTEXT_TYPES (workspace_vertical, tenant_vertical, organization_vertical, consumer_vertical)

    VERTICAL (vertical-specific):
        - VERTICAL_CONTEXT_TYPES (legal_vertical, medical_vertical, business_vertical, one_vertical)

    Separacion de constantes:
        CORE_VERTICAL_CONTEXT_TYPES / SYSTEM_VERTICAL_CONTEXT_TYPES / VERTICAL_CONTEXT_TYPES
"""
from __future__ import annotations

from typing import Literal, Optional, Tuple

from pydantic import BaseModel, Field, field_validator, model_validator


# -- Constantes de separacion arquitectonica -----------------------------

CORE_VERTICAL_CONTEXT_TYPES = [
    "KNOWN_CONTEXT_VERTICALS",
    "KNOWN_CONTEXT_SPECIALTIES",
    "KNOWN_DESTINATIONS",
    "ContextStatus",
    "FORBIDDEN_CONTEXT_FIELDS",
    "VerticalContext",
]

SYSTEM_VERTICAL_CONTEXT_TYPES = [
    "workspace_vertical",
    "tenant_vertical",
    "organization_vertical",
    "consumer_vertical",
]

VERTICAL_CONTEXT_TYPES = [
    "legal_vertical",
    "medical_vertical",
    "business_vertical",
    "one_vertical",
]

# -- Core L1: Constantes universales -----------------------------------

#: Verticales ruteables por contexto. `one`/`system` existen como
#: workspaces pero no son destinos profesionales de esta fase.
KNOWN_CONTEXT_VERTICALS: Tuple[str, ...] = ("legal", "medical")

#: Especialidades Medical (vocabulario 8.8). Solo existen en `medical`.
KNOWN_CONTEXT_SPECIALTIES: Tuple[str, ...] = (
    "doctor",
    "dentist",
    "nurse",
    "psychologist",
)

#: Destinos declarativos (etiquetas de ruteo futuro, no rutas reales).
KNOWN_DESTINATIONS: Tuple[str, ...] = (
    "legal_workspace",
    "medical_workspace",
)

#: Estados del contexto (documentados, no implementados como maquina).
ContextStatus = Literal["RESOLVED", "PARTIAL", "UNKNOWN", "INVALID"]

#: Campos que el contexto NUNCA puede contener (sin permisos por forma).
FORBIDDEN_CONTEXT_FIELDS: Tuple[str, ...] = (
    "permissions",
    "roles",
    "allowed",
    "authorized",
    "token",
    "password",
    "enforced",
)


# -- Core L1: Modelo universal -----------------------------------------

class VerticalContext(BaseModel):
    """Contexto profesional resuelto por el Core. Solo describe."""

    entity_id: str = Field(..., min_length=1, max_length=128)
    tenant_id: str = Field(..., min_length=2, max_length=128)
    workspace_id: str = Field(..., min_length=2, max_length=128)
    vertical: str = Field(..., min_length=1, max_length=32)
    specialty: Optional[str] = Field(default=None, max_length=32)
    destination: Optional[str] = Field(default=None, max_length=64)
    status: ContextStatus = "RESOLVED"

    @field_validator("vertical")
    @classmethod
    def _valid_vertical(cls, v: str) -> str:
        v = (v or "").strip()
        if v not in KNOWN_CONTEXT_VERTICALS:
            raise ValueError("vertical debe ser legal|medical")
        return v

    @model_validator(mode="after")
    def _coherencia_fail_closed(self) -> "VerticalContext":
        if self.entity_id.strip() == self.workspace_id.strip():
            raise ValueError(
                "persona y workspace son entidades distintas (fail-closed)"
            )
        spec = (self.specialty or "").strip() or None
        if self.vertical == "legal" and spec is not None:
            raise ValueError(
                "specialty solo existe en medical (fail-closed)"
            )
        if spec is not None and spec not in KNOWN_CONTEXT_SPECIALTIES:
            raise ValueError(f"specialty desconocida: '{spec}'")
        dest = (self.destination or "").strip() or None
        if dest is not None and dest not in KNOWN_DESTINATIONS:
            raise ValueError(f"destination desconocido: '{dest}'")
        if dest == "legal_workspace" and self.vertical != "legal":
            raise ValueError("destination incoherente con vertical (fail-closed)")
        if dest == "medical_workspace" and self.vertical != "medical":
            raise ValueError("destination incoherente con vertical (fail-closed)")
        object.__setattr__(self, "specialty", spec)
        object.__setattr__(self, "destination", dest)
        return self

    def is_usable(self) -> bool:
        """Solo RESOLVED es utilizable. PARTIAL/UNKNOWN/INVALID: no."""
        return self.status == "RESOLVED"


__all__ = [
    "KNOWN_CONTEXT_VERTICALS",
    "KNOWN_CONTEXT_SPECIALTIES",
    "KNOWN_DESTINATIONS",
    "ContextStatus",
    "FORBIDDEN_CONTEXT_FIELDS",
    "CORE_VERTICAL_CONTEXT_TYPES",
    "SYSTEM_VERTICAL_CONTEXT_TYPES",
    "VERTICAL_CONTEXT_TYPES",
    "VerticalContext",
]
