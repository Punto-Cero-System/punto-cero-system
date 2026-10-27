"""Capability Registry + Vertical Foundation — Punto Cero System (Core L1).

Catalogo declarativo de capacidades y permisos. Es la capa de DATOS que
materializa el vocabulario contractivo de la authorization_foundation.

MIGRACION DESDE LEGAL:
    Este archivo contiene la separacion arquitectonica entre Core L1 y
    System Layer:

    CORE L1 (universal):
        - PermissionDefinition, CapabilityDefinition, CapabilityRegistry
        - owner_for() (mapeo dominio -> owner canonico)
        - Vocabulario de validacion (_PERM_ID_RE, _CAP_ID_RE, KNOWN_DOMAINS, KNOWN_ACTIONS)
        - _capability() helper (constructor universal)
        - foundation_compat() (puente con authorization_foundation)

    SYSTEM LAYER (vertical-specific):
        - KNOWN_MEDICAL_SPECIALTIES (constante medica)
        - legal_capabilities() (capacidades verticales de LEGAL)
        - medical_capabilities() (capacidades verticales de MEDICAL)
        - build_registry() (catalogo inicial: LEGAL + MEDICAL)

    Separacion de constantes:
        CORE_CAPABILITIES / SYSTEM_CAPABILITIES / VERTICAL_CAPABILITIES
"""
from __future__ import annotations

import re
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field, model_validator

KNOWN_DOMAINS = ("legal", "medical", "one", "system")

KNOWN_ACTIONS = (
    "read", "create", "update", "delete",
    "assign", "list", "export", "manage",
)

CORE_CAPABILITIES = [
    "identity", "authorization", "workspace", "context", "consumer_registry",
]

SYSTEM_CAPABILITIES = [
    "identity_core_service", "identity_resolution", "identity_mapping",
    "session_context", "global_entry_resolver",
]

VERTICAL_CAPABILITIES = [
    "legal.*", "medical.*", "business.*",
]

_PERM_ID_RE = re.compile(r"^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$")
_CAP_ID_RE = re.compile(r"^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$")


def owner_for(domain: str) -> str:
    """Owner canonico de un dominio: las verticales son duenas de lo suyo."""
    return f"vertical:{domain}" if domain in ("legal", "medical") else domain


def _require(condition: bool, message: str) -> None:
    if not condition:
        raise ValueError(message)


class PermissionDefinition(BaseModel):
    """Un permiso nominal del catalogo. Formato: <domain>.<resource>.<action>."""
    id: str = Field(..., min_length=5, max_length=96)

    domain: str = ""
    resource: str = ""
    action: str = ""
    vertical: str = ""
    owner: str = ""

    specialty: Optional[Literal[
        "doctor", "dentist", "nurse", "psychologist"
    ]] = None

    status: Literal["contractual"] = "contractual"
    productive: Literal[False] = False

    @model_validator(mode="after")
    def _derive_and_check(self) -> "PermissionDefinition":
        pid = (self.id or "").strip()
        _require(bool(_PERM_ID_RE.match(pid)),
                 "id debe ser <domain>.<resource>.<action> (tres segmentos)")
        domain, resource, action = pid.split(".")
        _require(domain in KNOWN_DOMAINS, f"dominio desconocido: '{domain}'")
        _require(action in KNOWN_ACTIONS, f"accion desconocida: '{action}'")

        _require(not self.domain or self.domain == domain,
                 f"domain declarado '{self.domain}' no coincide con el id")
        _require(not self.vertical or self.vertical == domain,
                 f"vertical declarada '{self.vertical}' no coincide con el id")
        expected_owner = owner_for(domain)
        _require(not self.owner or self.owner == expected_owner,
                 f"owner declarado '{self.owner}' no coincide "
                 f"con el owner canonico '{expected_owner}'")
        if self.specialty is not None:
            _require(domain == "medical",
                     "specialty solo existe en el dominio 'medical'")

        self.id = pid
        self.domain = domain
        self.resource = resource
        self.action = action
        self.vertical = domain
        self.owner = expected_owner
        return self

# -- Capability --------------------------------------------------------

class CapabilityDefinition(BaseModel):
    """Capacidad del catalogo: contenedor <domain>.<resource> de permisos."""
    id: str = Field(..., min_length=3, max_length=64)

    domain: str = ""
    resource: str = ""
    vertical: str = ""
    owner: str = ""

    specialty: Optional[Literal[
        "doctor", "dentist", "nurse", "psychologist"
    ]] = None

    permissions: List[PermissionDefinition] = Field(..., min_length=1)
    actions: List[str] = []

    status: Literal["contractual"] = "contractual"
    productive: Literal[False] = False

    @model_validator(mode="after")
    def _derive_and_check(self) -> "CapabilityDefinition":
        cid = (self.id or "").strip()
        _require(bool(_CAP_ID_RE.match(cid)),
                 "id debe ser <domain>.<resource> (dos segmentos)")
        domain, resource = cid.split(".")
        _require(domain in KNOWN_DOMAINS, f"dominio desconocido: '{domain}'")

        _require(not self.vertical or self.vertical == domain,
                 f"vertical declarada '{self.vertical}' no coincide con el id")
        expected_owner = owner_for(domain)
        _require(not self.owner or self.owner == expected_owner,
                 f"owner declarado '{self.owner}' no coincide "
                 f"con el owner canonico '{expected_owner}'")
        if self.specialty is not None:
            _require(domain == "medical",
                     "specialty solo existe en el dominio 'medical'")

        seen: set = set()
        for perm in self.permissions:
            _require(perm.domain == domain,
                     f"permiso '{perm.id}' no pertenece al dominio '{domain}'")
            _require(perm.resource == resource,
                     f"permiso '{perm.id}' no pertenece al recurso "
                     f"'{resource}' de la capacidad")
            _require(perm.specialty == self.specialty,
                     f"permiso '{perm.id}' tiene specialty "
                     f"'{perm.specialty}' desalineada de la capacidad "
                     f"'{self.specialty}'")
            _require(perm.id not in seen,
                     f"permiso duplicado en la capacidad: '{perm.id}'")
            seen.add(perm.id)

        self.id = cid
        self.domain = domain
        self.resource = resource
        self.vertical = domain
        self.owner = expected_owner
        self.actions = sorted({p.action for p in self.permissions})
        return self

# -- System Layer (vertical-specific) ---------------------------------

KNOWN_MEDICAL_SPECIALTIES = ("doctor", "dentist", "nurse", "psychologist")


def legal_capabilities() -> List[CapabilityDefinition]:
    """Capacidades verticales de LEGAL (sin specialty: es de Medical)."""
    return [
        _capability("legal", "case",
                    ("read", "list", "create", "update", "assign")),
        _capability("legal", "client",
                    ("read", "list", "create", "update")),
        _capability("legal", "document",
                    ("read", "create", "update", "delete", "export")),
        _capability("legal", "calendar",
                    ("read", "list", "create", "update")),
    ]


def medical_capabilities(
    specialty: Optional[str] = None,
) -> List[CapabilityDefinition]:
    """Capacidades verticales de MEDICAL."""
    if specialty is not None and specialty not in KNOWN_MEDICAL_SPECIALTIES:
        raise ValueError(f"especialidad medica desconocida: '{specialty}'")
    return [
        _capability("medical", "patient",
                    ("read", "list", "create", "update"), specialty),
        _capability("medical", "appointment",
                    ("read", "list", "create", "update", "assign"),
                    specialty),
        _capability("medical", "record",
                    ("read", "create", "update"), specialty),
    ]


def build_registry(
    include_medical_specialties: bool = True,
) -> CapabilityRegistry:
    """Catalogo inicial: LEGAL + MEDICAL (+ sus 4 especialidades)."""
    caps: List[CapabilityDefinition] = legal_capabilities()
    caps.extend(medical_capabilities())
    if include_medical_specialties:
        for spec in KNOWN_MEDICAL_SPECIALTIES:
            caps.extend(medical_capabilities(specialty=spec))
    return CapabilityRegistry(capabilities=caps)


__all__ = [
    "KNOWN_DOMAINS",
    "KNOWN_ACTIONS",
    "CORE_CAPABILITIES",
    "SYSTEM_CAPABILITIES",
    "VERTICAL_CAPABILITIES",
    "KNOWN_MEDICAL_SPECIALTIES",
    "owner_for",
    "PermissionDefinition",
    "CapabilityDefinition",
    "CapabilityRegistry",
    "legal_capabilities",
    "medical_capabilities",
    "build_registry",
]
# -- Registry (catalogo con unicidad) ---------------------------------

class CapabilityRegistry(BaseModel):
    """Catalogo declarativo de capacidades. SOLO lectura de datos."""
    capabilities: List[CapabilityDefinition] = Field(..., min_length=1)

    @model_validator(mode="after")
    def _unique(self) -> "CapabilityRegistry":
        seen_caps: set = set()
        seen_perms: set = set()
        for cap in self.capabilities:
            key = (cap.id, cap.specialty)
            _require(key not in seen_caps,
                     f"capacidad duplicada en el catalogo: "
                     f"'{cap.id}' (specialty={cap.specialty})")
            seen_caps.add(key)
            for perm in cap.permissions:
                pkey = (perm.id, perm.specialty)
                _require(pkey not in seen_perms,
                         f"permiso duplicado en el catalogo: "
                         f"'{perm.id}' (specialty={perm.specialty})")
                seen_perms.add(pkey)
        return self

    def capability_ids(self) -> List[str]:
        """Ids del catalogo, orden estables. Solo lectura."""
        return [c.id for c in self.capabilities]

    def diagnostic(self) -> Dict[str, Any]:
        """Que es y que NO es este catalogo. Solo lectura."""
        return {
            "module": "capability_registry",
            "phase": "8.8",
            "productive": False,
            "catalog_only": True,
            "enforces": False,
            "emits_allow": False,
            "emits_deny": False,
            "connects_real_users": False,
            "reads_workspace_access": False,
            "touches_login_jwt": False,
            "touches_rbac_or_matrix": False,
        }

    def foundation_compat(self) -> Dict[str, Any]:
        """Puente con la 8.7 (SOLO lectura)."""
        try:
            from models.authorization_foundation import (
                CapabilityDescriptor,
                PermissionDescriptor,
            )
        except ImportError:
            try:
                from backend.models.authorization_foundation import (
                    CapabilityDescriptor,
                    PermissionDescriptor,
                )
            except ImportError:
                return {
                    "permission_ids_accepted": 0,
                    "capability_ids_accepted": 0,
                    "divergences": -1,
                    "note": "authorization_foundation not available (System Core L1)",
                }
        perms = 0
        caps = 0
        for cap in self.capabilities:
            descriptors = [
                PermissionDescriptor(permission_id=p.id)
                for p in cap.permissions
            ]
            CapabilityDescriptor(
                capability_id=cap.id,
                domain=cap.domain,
                owner=cap.owner,
                description=f"{cap.id} (catalogo 8.8)",
                permissions=descriptors,
            )
            perms += len(descriptors)
            caps += 1
        return {
            "permission_ids_accepted": perms,
            "capability_ids_accepted": caps,
            "divergences": 0,
        }


# -- Helper universal -------------------------------------------------

def _capability(
    domain: str,
    resource: str,
    actions: tuple,
    specialty: Optional[str] = None,
) -> CapabilityDefinition:
    """Construye una capacidad con sus permisos derivados del id."""
    base = f"{domain}.{resource}"
    return CapabilityDefinition(
        id=base,
        specialty=specialty,
        permissions=[
            PermissionDefinition(id=f"{base}.{a}", specialty=specialty)
            for a in actions
        ],
    )

# -- System Layer (vertical-specific) ---------------------------------

KNOWN_MEDICAL_SPECIALTIES = ("doctor", "dentist", "nurse", "psychologist")


def legal_capabilities() -> List[CapabilityDefinition]:
    """Capacidades verticales de LEGAL (sin specialty: es de Medical)."""
    return [
        _capability("legal", "case",
                    ("read", "list", "create", "update", "assign")),
        _capability("legal", "client",
                    ("read", "list", "create", "update")),
        _capability("legal", "document",
                    ("read", "create", "update", "delete", "export")),
        _capability("legal", "calendar",
                    ("read", "list", "create", "update")),
    ]


def medical_capabilities(
    specialty: Optional[str] = None,
) -> List[CapabilityDefinition]:
    """Capacidades verticales de MEDICAL."""
    if specialty is not None and specialty not in KNOWN_MEDICAL_SPECIALTIES:
        raise ValueError(f"especialidad medica desconocida: '{specialty}'")
    return [
        _capability("medical", "patient",
                    ("read", "list", "create", "update"), specialty),
        _capability("medical", "appointment",
                    ("read", "list", "create", "update", "assign"),
                    specialty),
        _capability("medical", "record",
                    ("read", "create", "update"), specialty),
    ]


def build_registry(
    include_medical_specialties: bool = True,
) -> CapabilityRegistry:
    """Catalogo inicial: LEGAL + MEDICAL (+ sus 4 especialidades)."""
    caps: List[CapabilityDefinition] = legal_capabilities()
    caps.extend(medical_capabilities())
    if include_medical_specialties:
        for spec in KNOWN_MEDICAL_SPECIALTIES:
            caps.extend(medical_capabilities(specialty=spec))
    return CapabilityRegistry(capabilities=caps)


__all__ = [
    "KNOWN_DOMAINS",
    "KNOWN_ACTIONS",
    "CORE_CAPABILITIES",
    "SYSTEM_CAPABILITIES",
    "VERTICAL_CAPABILITIES",
    "KNOWN_MEDICAL_SPECIALTIES",
    "owner_for",
    "PermissionDefinition",
    "CapabilityDefinition",
    "CapabilityRegistry",
    "legal_capabilities",
    "medical_capabilities",
    "build_registry",
]

