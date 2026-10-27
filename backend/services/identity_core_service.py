"""Identity Core Service — Punto Cero System (Core L1).

Servicio estructural del Identity Core. Genera la ESTRUCTURA FUTURA de
identidad universal, valida identidades, prepara mappings y registra
eventos — SIN crear usuarios reales, SIN cambiar login, SIN emitir JWT,
SIN modificar RBAC, SIN Mongo.

MIGRACION DESDE LEGAL:
    Este archivo contiene UNICAMENTE las operaciones universales de Core L1.
    Las operaciones de System Layer (workspace resolution, vertical context,
    consumer identity) y Legal-specific (lawyer, client, firm, case ownership)
    NO se migran a este archivo.

    CORE L1 (universal):
        - generate_user_id_core() (genera formato idcore_<16 chars>)
        - validate_user_id_core() (valida formato)
        - normalize_identity_key() (normalizacion NFD)
        - build_user_identity() (construye UserIdentity)
        - build_identity_mapping() (construye IdentityMapping)
        - build_identity_event() (construye IdentityEvent)
        - validate_user_identity() (valida UserIdentity)
        - validate_external_identity() (valida identidad externa)
        - IdentityCoreService (servicio estructural)

    SYSTEM LAYER (NO incluido):
        - resolve_workspace_identity() (resolucion de workspace)
        - resolve_legacy_workspace() (replica legacy)
        - compare_legacy() (comparador)
        - _PROFESSION_WORKSPACES (mapeo profesion->workspace)
        - _ROLE_WORKSPACES (mapeo rol->workspace)
        - _VERTICAL_WORKSPACES (mapeo vertical->workspace)
        - _LEGACY_MEDICAL_KEYS (claves medicas legacy)

    VERTICAL (NO incluido):
        - lawyer, client, firm, case ownership
        - legal workspace routing
        - medical workspace routing
"""
from __future__ import annotations

import logging
import os
import secrets
import unicodedata
from typing import Any, Dict, Optional

try:
    from backend.models.identity import (
        IdentityEvent,
        IdentityMapping,
        UserIdentity,
    )
except ImportError:  # pragma: no cover
    try:
        from models.identity import (
            IdentityEvent,
            IdentityMapping,
            UserIdentity,
        )
    except ImportError:  # pragma: no cover
        UserIdentity = None
        IdentityMapping = None
        IdentityEvent = None

logger = logging.getLogger("pcl.identity.core")

USER_ID_CORE_PREFIX = os.environ.get("IDENTITY_CORE_PREFIX", "idcore")
USER_ID_CORE_SECRET_BYTES = 12


def generate_user_id_core() -> str:
    """Genera el formato del identificador canonico FUTURO (read-only, sin BD)."""
    return f"{USER_ID_CORE_PREFIX}_{secrets.token_urlsafe(USER_ID_CORE_SECRET_BYTES)}"


def validate_user_id_core(user_id_core: Optional[str]) -> bool:
    """Valida formato del identificador canonico (prefijo + longitud minima)."""
    if not user_id_core or not isinstance(user_id_core, str):
        return False
    s = user_id_core.strip()
    return (
        s.startswith(f"{USER_ID_CORE_PREFIX}_")
        and len(s) >= len(f"{USER_ID_CORE_PREFIX}_") + 8
    )


def normalize_identity_key(value: Any) -> str:
    """Normaliza cualquier identificador de identidad (NFD, sin tildes, minusculas)."""
    normalized = unicodedata.normalize("NFD", str(value or "").lower())
    return "".join(
        ch for ch in normalized if not unicodedata.combining(ch)
    ).strip()


def build_user_identity(
    *,
    legacy_ids: Optional[list] = None,
    status: str = "active",
    user_id_core: Optional[str] = None,
) -> Dict[str, Any]:
    """Construye la estructura UserIdentity futura (SIN crear usuario real)."""
    core = user_id_core or generate_user_id_core()
    identity = UserIdentity(
        user_id_core=core,
        status=status,  # type: ignore[arg-type]
        legacy_ids=legacy_ids or [],
    )
    event = build_identity_event(
        event_type="IDENTITY_CORE_CREATED",
        user_id_core=core,
        metadata={"legacy_ids": legacy_ids or [], "status": status},
    )
    return {"identity": identity, "event": event}


def build_identity_mapping(
    *,
    source_system: str,
    source_id: str,
    user_id_core: str,
) -> IdentityMapping:
    """Prepara un IdentityMapping (SIN persistir)."""
    return IdentityMapping(
        source_system=source_system,  # type: ignore[arg-type]
        source_id=source_id,
        user_id_core=user_id_core,
    )


def build_identity_event(
    *,
    event_type: str,
    user_id_core: str,
    metadata: Optional[Dict[str, Any]] = None,
) -> IdentityEvent:
    """Prepara un IdentityEvent (SIN persistir)."""
    return IdentityEvent(
        event_type=event_type,  # type: ignore[arg-type]
        user_id_core=user_id_core,
        metadata=metadata or {},
    )


def validate_user_identity(identity: UserIdentity) -> bool:
    """Valida que una UserIdentity tenga formato correcto."""
    if not identity:
        return False
    if not identity.user_id_core or not validate_user_id_core(identity.user_id_core):
        return False
    if identity.status not in ("active", "suspended", "disabled", "merged"):
        return False
    return True
def validate_external_identity(
    provider: str,
    provider_user_id: str,
    user_id_core: str,
) -> bool:
    """Valida que una identidad externa tenga formato correcto."""
    if not provider or not provider_user_id or not user_id_core:
        return False
    if not validate_user_id_core(user_id_core):
        return False
    if provider not in ("google", "apple", "email", "legacy"):
        return False
    return True


class IdentityCoreService:
    """Servicio estructural del Identity Core (Core L1)."""

    @classmethod
    def build_user_identity(
        cls,
        *,
        legacy_ids: Optional[list] = None,
        status: str = "active",
        user_id_core: Optional[str] = None,
        emit_event: bool = True,
    ) -> Dict[str, Any]:
        """Construye la estructura UserIdentity futura (SIN crear usuario real)."""
        return build_user_identity(
            legacy_ids=legacy_ids,
            status=status,
            user_id_core=user_id_core,
            emit_event=emit_event,
        )

    @classmethod
    def build_identity_mapping(
        cls,
        *,
        source_system: str,
        source_id: str,
        user_id_core: str,
    ) -> IdentityMapping:
        """Prepara un IdentityMapping (SIN persistir)."""
        return build_identity_mapping(
            source_system=source_system,
            source_id=source_id,
            user_id_core=user_id_core,
        )

    @classmethod
    def build_identity_event(
        cls,
        *,
        event_type: str,
        user_id_core: str,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> IdentityEvent:
        """Prepara un IdentityEvent (SIN persistir)."""
        return build_identity_event(
            event_type=event_type,
            user_id_core=user_id_core,
            metadata=metadata,
        )

    @classmethod
    def generate_user_id_core(cls) -> str:
        """Genera el formato del identificador canonico FUTURO."""
        return generate_user_id_core()

    @classmethod
    def validate_user_id_core(cls, user_id_core: Optional[str]) -> bool:
        """Valida formato del identificador canonico."""
        return validate_user_id_core(user_id_core)

    @classmethod
    def validate_user_identity(cls, identity: UserIdentity) -> bool:
        """Valida que una UserIdentity tenga formato correcto."""
        return validate_user_identity(identity)

    @classmethod
    def validate_external_identity(
        cls,
        provider: str,
        provider_user_id: str,
        user_id_core: str,
    ) -> bool:
        """Valida que una identidad externa tenga formato correcto."""
        return validate_external_identity(provider, provider_user_id, user_id_core)

    @classmethod
    def normalize_identity_key(cls, value: Any) -> str:
        """Normaliza cualquier identificador de identidad."""
        return normalize_identity_key(value)


class IdentityCoreService:
    """Servicio estructural del Identity Core (Core L1)."""

class IdentityCoreService:
    """Servicio estructural del Identity Core (Core L1)."""

    @classmethod
    def build_user_identity(
        cls,
        *,
        legacy_ids: Optional[list] = None,
        status: str = "active",
        user_id_core: Optional[str] = None,
        emit_event: bool = True,
    ) -> Dict[str, Any]:
        """Construye la estructura UserIdentity futura (SIN crear usuario real)."""
        return build_user_identity(
            legacy_ids=legacy_ids,
            status=status,
            user_id_core=user_id_core,
            emit_event=emit_event,
        )

    @classmethod
    def build_identity_mapping(
        cls,
        *,
        source_system: str,
        source_id: str,
        user_id_core: str,
    ) -> IdentityMapping:
        """Prepara un IdentityMapping (SIN persistir)."""
        return build_identity_mapping(
            source_system=source_system,
            source_id=source_id,
            user_id_core=user_id_core,
        )

    @classmethod
    def build_identity_event(
        cls,
        *,
        event_type: str,
        user_id_core: str,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> IdentityEvent:
        """Prepara un IdentityEvent (SIN persistir)."""
        return build_identity_event(
            event_type=event_type,
            user_id_core=user_id_core,
            metadata=metadata,
        )

    @classmethod
    def generate_user_id_core(cls) -> str:
        """Genera el formato del identificador canonico FUTURO."""
        return generate_user_id_core()

    @classmethod
    def validate_user_id_core(cls, user_id_core: Optional[str]) -> bool:
        """Valida formato del identificador canonico."""
        return validate_user_id_core(user_id_core)

    @classmethod
    def validate_user_identity(cls, identity: UserIdentity) -> bool:
        """Valida que una UserIdentity tenga formato correcto."""
        return validate_user_identity(identity)

    @classmethod
    def validate_external_identity(
        cls,
        provider: str,
        provider_user_id: str,
        user_id_core: str,
    ) -> bool:
        """Valida que una identidad externa tenga formato correcto."""
        return validate_external_identity(provider, provider_user_id, user_id_core)

    @classmethod
    def normalize_identity_key(cls, value: Any) -> str:
        """Normaliza cualquier identificador de identidad."""
        return normalize_identity_key(value)


# Singleton conveniente para imports directos.
identity_core = IdentityCoreService()
