"""Authorization Core Models — Punto Cero System (Core L1).

Capa conceptual interna de autorizacion sobre Identity Core.
Aislada, reversible, SIN permisos productivos, SIN panel/UI,
SIN migracion de roles, SIN Mongo. Pydantic en memoria.

    user_id_core = autoridad unica. Email NUNCA autoridad.
    Separacion vertical Legal/Medical + aislamiento tenant.

MIGRACIÓN DESDE LEGAL:
    Este archivo contiene ÚNICAMENTE las capacidades universales (Core L1).
    Los scopes y roles verticales (legal:*, medical:*) permanecen en Legal
    o se gestionan a través de System Layer.

    Scopes universales (Core L1):
        one:access, one:community, organization:access, organization:users, organization:billing

    Roles universales (Core L1):
        one_member, org_admin

    Scopes/roles verticales (System Layer o Legal):
        legal:access, legal:clients, legal:cases → lawyer role
        medical:access, medical:patients, medical:appointments → doctor role
"""
from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field

try:
    from models.core_event import sanitize_metadata
except ImportError:  # pragma: no cover
    try:
        from backend.models.core_event import sanitize_metadata  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        # Fallback: metadata sin sanitización (solo para desarrollo)
        def sanitize_metadata(m: dict) -> dict:
            return m


VERTICALS = Literal["one", "legal", "medical", "organization", "core"]


class PermissionScope(BaseModel):
    """Scope atomico del catalogo (p.ej. one:access)."""
    scope_id: str = Field(..., min_length=1, max_length=128)
    name: str = Field(..., min_length=1, max_length=128)
    description: str = Field(default="", max_length=512)
    vertical_id: str = Field(default="core", max_length=64)
    active: bool = Field(default=True)


class Role(BaseModel):
    """Rol = conjunto de scopes (p.ej. one_member → one:access + one:community)."""
    role_id: str = Field(..., min_length=1, max_length=128)
    name: str = Field(..., min_length=1, max_length=128)
    scopes: List[str] = Field(default_factory=list)


class UserAuthorization(BaseModel):
    """Autorizacion de una identidad: roles + scopes efectivos."""
    user_id_core: str = Field(..., min_length=8, max_length=64)
    roles: List[str] = Field(default_factory=list)
    scopes: List[str] = Field(default_factory=list)
    organization_id: Optional[str] = Field(default=None, max_length=128)
    tenant_id: Optional[str] = Field(default=None, max_length=128)
    vertical_id: Optional[str] = Field(default=None, max_length=64)
    metadata: Dict[str, Any] = Field(default_factory=dict)

    def model_post_init(self, __context: Any) -> None:
        self.roles = sorted(set(self.roles))
        self.scopes = sorted(set(self.scopes))
        self.metadata = sanitize_metadata(self.metadata)


# ═══════════════════════════════════════════════════════════════════════════
# CORE L1 — SCOPES Y ROLES UNIVERSALES
# ═══════════════════════════════════════════════════════════════════════════

ONE_SCOPES: List[Dict[str, Any]] = [
    # ONE
    {"scope_id": "one:access", "name": "one:access",
     "description": "Acceso a Punto Cero One", "vertical_id": "one"},
    {"scope_id": "one:community", "name": "one:community",
     "description": "Comunidad One", "vertical_id": "one"},
    # ORGANIZATION
    {"scope_id": "organization:access", "name": "organization:access",
     "description": "Acceso organizacional", "vertical_id": "organization"},
    {"scope_id": "organization:users", "name": "organization:users",
     "description": "Gestion de usuarios org", "vertical_id": "organization"},
    {"scope_id": "organization:billing", "name": "organization:billing",
     "description": "Facturacion org", "vertical_id": "organization"},
]

ONE_ROLES: List[Dict[str, Any]] = [
    {"role_id": "one_member", "name": "Miembro One",
     "scopes": ["one:access", "one:community"]},
    {"role_id": "org_admin", "name": "Admin Organizacion",
     "scopes": ["organization:access", "organization:users", "organization:billing"]},
]

# ═══════════════════════════════════════════════════════════════════════════
# SYSTEM LAYER — SCOPES Y ROLES VERTICALES (referencia, no Core L1)
# ═══════════════════════════════════════════════════════════════════════════
# Estos scopes/roles son verticales y NO pertenecen a Core L1.
# Se gestionan a través de System Layer o permanecen en Legal/Medical.
# Se incluyen aquí como referencia de compatibilidad, NO como Core L1.

LEGAL_SCOPES: List[Dict[str, Any]] = [
    {"scope_id": "legal:access", "name": "legal:access",
     "description": "Acceso a Punto Cero Legal", "vertical_id": "legal"},
    {"scope_id": "legal:clients", "name": "legal:clients",
     "description": "Gestion de clientes legales", "vertical_id": "legal"},
    {"scope_id": "legal:cases", "name": "legal:cases",
     "description": "Gestion de casos legales", "vertical_id": "legal"},
]

MEDICAL_SCOPES: List[Dict[str, Any]] = [
    {"scope_id": "medical:access", "name": "medical:access",
     "description": "Acceso a Punto Cero Medical", "vertical_id": "medical"},
    {"scope_id": "medical:patients", "name": "medical:patients",
     "description": "Gestion de pacientes", "vertical_id": "medical"},
    {"scope_id": "medical:appointments", "name": "medical:appointments",
     "description": "Gestion de citas medicas", "vertical_id": "medical"},
]

# Roles verticales (System Layer, no Core L1)
VERTICAL_ROLES: List[Dict[str, Any]] = [
    {"role_id": "lawyer", "name": "Abogado",
     "scopes": ["legal:access", "legal:clients", "legal:cases"]},
    {"role_id": "doctor", "name": "Medico",
     "scopes": ["medical:access", "medical:patients", "medical:appointments"]},
]
