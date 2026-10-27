"""Identity Core Models — Punto Cero System (Core L1).

Fundación del modelo de identidad universal. Un usuario = una identidad
Punto Cero System. Separación de responsabilidades:

    IDENTITY      (este módulo)   → identificación única, proveedores externos,
                                    trazabilidad, eventos.
    PROFILE       (existente)     → presentación, profesión, verticales (models/user.py).
    AUTHORIZATION (separado)      → RBAC: roles/permisos/scopes (models/authorization.py). NO se toca.

Contrato con FASE B:
    `user_id_core` es el identificador canónico futuro (hoy inexistente en BD;
    la resolución actual vive en email — ver services/identity_resolution_service.py).
    Los modelos aceptan `user_id_core=None` para representar el estado vigente
    sin migrar nada.

Privacidad (heredada de FASE A):
    `metadata` usa siempre `safe_metadata()` del servicio de observabilidad:
    filtra claves sensibles (password/secret/token/jwt...) y valores tipo JWT.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional
from uuid import uuid4

from pydantic import BaseModel, Field

try:
    # FASE A — filtro de metadata segura (non-fatal si falta).
    from services.identity_observability_service import _safe_metadata as safe_metadata
except ImportError:  # pragma: no cover
    safe_metadata = None


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


# ═══════════════════════════════════════════════════════════════════════════
# UserIdentity — la identidad canónica (una por usuario)
# ═══════════════════════════════════════════════════════════════════════════

IDENTITY_STATUS = Literal["active", "suspended", "disabled", "merged"]


class UserIdentity(BaseModel):
    """Identidad canónica de un usuario Punto Cero System.

    Un usuario = una identidad. El `user_id_core` es el identificador estable
    que sobrevive a cambios de email, proveedor externo o vertical.
    """

    user_id_core: str = Field(
        ...,
        min_length=8,
        max_length=64,
        description="Identificador canónico único (futuro `sub` del JWT ver=2).",
    )
    status: IDENTITY_STATUS = Field(
        default="active",
        description="Estado de la identidad (active | suspended | disabled | merged).",
    )
    created_at: datetime = Field(default_factory=_utc_now)
    updated_at: datetime = Field(default_factory=_utc_now)
    legacy_ids: List[str] = Field(
        default_factory=list,
        description="Identificadores legacy trazables (users._id ObjectId, ids históricos).",
    )

    def model_post_init(self, __context: Any) -> None:
        # Normaliza y garantiza trazabilidad legacy sin duplicados.
        self.legacy_ids = [str(i) for i in self.legacy_ids if i]
        seen, unique = set(), []
        for i in self.legacy_ids:
            if i not in seen:
                seen.add(i)
                unique.append(i)
        self.legacy_ids = unique


# ═══════════════════════════════════════════════════════════════════════════
# IdentityProvider — vinculación a proveedor externo (Google, Apple, email)
# ═══════════════════════════════════════════════════════════════════════════

PROVIDER_NAME = Literal["google", "apple", "email", "legacy"]


# ═══════════════════════════════════════════════════════════════════════════
# IdentityProvider — vinculación a proveedor externo (Google, Apple, email)
# ═══════════════════════════════════════════════════════════════════════════

PROVIDER_NAME = Literal["google", "apple", "email", "legacy"]


class IdentityProvider(BaseModel):
    """Vinculación de una identidad a un proveedor de autenticación externo.

    Un usuario puede tener varios proveedores vinculados (Google + Apple + email
    legacy). `provider_user_id` es el `sub` del provider.
    """

    provider: PROVIDER_NAME = Field(
        ...,
        description="Proveedor (google | apple | email | legacy).",
    )
    provider_user_id: str = Field(
        ...,
        min_length=1,
        max_length=256,
        description="Identificador del usuario EN el proveedor (subject del provider).",
    )
    user_id_core: str = Field(
        ...,
        min_length=8,
        max_length=64,
        description="Identidad canónica vinculada.",
    )
    email_verified: bool = Field(
        default=False,
        description="El proveedor verificó el email del usuario.",
    )
    metadata: Dict[str, Any] = Field(
        default_factory=dict,
        description="Metadata SEGURA del proveedor (filtrada por safe_metadata).",
    )

    def model_post_init(self, __context: Any) -> None:
        # FASE A: la metadata del proveedor nunca contiene secretos ni tokens.
        self.metadata = safe_metadata(self.metadata) if safe_metadata else {}


# ═══════════════════════════════════════════════════════════════════════════
# IdentityMapping — trazabilidad entre sistemas
# ═══════════════════════════════════════════════════════════════════════════

KNOWN_SOURCE_SYSTEMS = Literal["punto_cero_legal", "punto_cero_one", "medical", "legacy"]


class IdentityMapping(BaseModel):
    """Mapping trazable source_system + source_id → user_id_core.

    Permite que cualquier sistema (Legal actual, One, Medical futuro, legacy)
    resuelva su identificador local a la identidad canónica — sin duplicar
    usuarios. (Contrato de lectura: services.identity_resolution_service).
    """

    source_system: KNOWN_SOURCE_SYSTEMS = Field(
        ...,
        description="Sistema de origen (punto_cero_legal | punto_cero_one | medical | legacy).",
    )
    source_id: str = Field(
        ...,
        min_length=1,
        max_length=128,
        description="Identificador del usuario EN el sistema de origen.",
    )
    user_id_core: str = Field(
        ...,
        min_length=8,
        max_length=64,
        description="Identidad canónica a la que se mapea.",
    )
    created_at: datetime = Field(default_factory=_utc_now)


# ═══════════════════════════════════════════════════════════════════════════
# IdentityEvent — trazabilidad de identidad (append-only)
# ═══════════════════════════════════════════════════════════════════════════

KNOWN_EVENT_TYPES = Literal[
    "IDENTITY_CORE_CREATED",
    "IDENTITY_MAPPING_CREATED",
    "IDENTITY_PROVIDER_LINKED",
    "IDENTITY_STATUS_CHANGED",
    "IDENTITY_MERGED",
]


class IdentityEvent(BaseModel):
    """Evento append-only de identidad (auditoría / trazabilidad).

    Un evento nunca se modifica ni se elimina. `metadata` siempre segura.
    """

    event_id: str = Field(
        default_factory=lambda: str(uuid4()),
        min_length=1,
        max_length=64,
        description="Identificador único del evento (uuid4, autogenerado).",
    )
    event_type: KNOWN_EVENT_TYPES = Field(
        ...,
        description="Tipo de evento de identidad.",
    )
    user_id_core: str = Field(
        ...,
        min_length=8,
        max_length=64,
        description="Identidad canónica implicada.",
    )
    timestamp: datetime = Field(default_factory=_utc_now)
    metadata: Dict[str, Any] = Field(
        default_factory=dict,
        description="Metadata SEGURA del evento (filtrada por safe_metadata).",
    )

    def model_post_init(self, __context: Any) -> None:
        self.metadata = safe_metadata(self.metadata) if safe_metadata else {}

class IdentityProvider(BaseModel):
    """Vinculación de una identidad a un proveedor de autenticación externo.

    Un usuario puede tener varios proveedores vinculados (Google + Apple + email
    legacy). `provider_user_id` es el `sub` del provider.
    """

    provider: PROVIDER_NAME = Field(
        ...,
        description="Proveedor (google | apple | email | legacy).",
    )
    provider_user_id: str = Field(
        ...,
        min_length=1,
        max_length=256,
        description="Identificador del usuario EN el proveedor (subject del provider).",
    )
    user_id_core: str = Field(
        ...,
        min_length=8,
        max_length=64,
        description="Identidad canónica vinculada.",
    )
    email_verified: bool = Field(
        default=False,
        description="El proveedor verificó el email del usuario.",
    )
    metadata: Dict[str, Any] = Field(
        default_factory=dict,
        description="Metadata SEGURA del proveedor (filtrada por safe_metadata).",
    )

    def model_post_init(self, __context: Any) -> None:
        # FASE A: la metadata del proveedor nunca contiene secretos ni tokens.
        self.metadata = safe_metadata(self.metadata) if safe_metadata else {}
