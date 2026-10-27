"""Core Event Model — Punto Cero System (Core L1).

Evento universal del CORE CENTRAL (no frontend, no analytics de usuario,
no logica externa). Una identidad → multiples eventos, append-only,
auditables, versionados, idempotencia preparada (event_id unico).

Contrato FASE D §3: event_id, event_type, aggregate_type/id, user_id_core,
organization/tenant/vertical_id, timestamp UTC, source, version,
metadata filtrada, correlation/request_id.

Seguridad: sanitize_metadata() + filter_sensitive_fields() bloquean
password/token/secret/refresh_token/authorization y valores tipo JWT.
SIN Mongo, SIN Kafka/Redis/streaming. Pydantic en memoria, reversible.

MIGRACION DESDE LEGAL:
    Este archivo contiene la separacion arquitectonica entre Core L1 y
    System Layer:

    CORE L1 (universal):
        - CoreEvent model (event_id, event_type, aggregate_type/id, user_id_core,
          organization/tenant/vertical_id, timestamp UTC, source, version,
          metadata filtrada, correlation/request_id)
        - filter_sensitive_fields() (security function)
        - sanitize_metadata() (metadata sanitization)
        - SENSITIVE_FIELD_FRAGMENTS (security constant)
        - CORE_EVENT_TYPES (universal event types)

    SYSTEM LAYER (system-specific):
        - SYSTEM_EVENT_TYPES (system lifecycle, workspace, consumer, license events)

    VERTICAL (vertical-specific):
        - VERTICAL_EVENT_TYPES (legal, medical, business events)

    Separacion de constantes:
        CORE_EVENT_TYPES / SYSTEM_EVENT_TYPES / VERTICAL_EVENT_TYPES
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, Literal, Optional
from uuid import uuid4

from pydantic import BaseModel, Field

try:
    # FASE A — filtro de metadata segura (non-fatal si falta).
    from services.identity_observability_service import _safe_metadata as safe_metadata
except ImportError:  # pragma: no cover
    safe_metadata = None

import re

_JWT_RE = re.compile(r"^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$")

SENSITIVE_FIELD_FRAGMENTS = frozenset({
    "password", "passwd", "pwd", "secret", "api_key", "apikey",
    "token", "refresh_token", "access_token", "jwt", "credential",
    "private_key", "authorization", "bearer", "cookie", "session_token",
})

# -- Core L1: Eventos universales --------------------------------------

CORE_EVENT_TYPES = Literal[
    "USER_IDENTITY_CREATED",
    "IDENTITY_MAPPING_CREATED",
    "EXTERNAL_IDENTITY_LINKED",
    "IDENTITY_RESOLVED",
    # FASE E3 — preparados (reservados, SESSION sin uso aun).
    "SESSION_CREATED",
    "CORE_REGISTERED",
]

# -- System Layer: Eventos de sistema ----------------------------------

SYSTEM_EVENT_TYPES = Literal[
    "SYSTEM_LIFECYCLE_STARTED",
    "SYSTEM_LIFECYCLE_STOPPED",
    "WORKSPACE_CREATED",
    "WORKSPACE_UPDATED",
    "CONSUMER_REGISTERED",
    "CONSUMER_ACTIVATED",
    "LICENSE_GRANTED",
    "LICENSE_REVOKED",
]

# -- Vertical: Eventos de vertical --------------------------------------

VERTICAL_EVENT_TYPES = Literal[
    "LEGAL_CASE_CREATED",
    "LEGAL_CASE_UPDATED",
    "LEGAL_DOCUMENT_CREATED",
    "MEDICAL_PATIENT_CREATED",
    "MEDICAL_APPOINTMENT_CREATED",
    "BUSINESS_ORDER_CREATED",
]


def filter_sensitive_fields(metadata: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """Elimina claves sensibles y valores con forma de JWT."""
    cleaned: Dict[str, Any] = {}
    for key, value in (dict(metadata or {})).items():
        lowered = str(key).strip().lower().replace("-", "_").replace(" ", "_")
        if any(frag in lowered for frag in SENSITIVE_FIELD_FRAGMENTS):
            continue
        if isinstance(value, str) and _JWT_RE.match(value):
            continue
        cleaned[key] = value
    return cleaned


def sanitize_metadata(metadata: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """Filtro combinado: safe_metadata FASE A + bloqueo E3 (non-fatal)."""
    filtered = filter_sensitive_fields(metadata)
    if safe_metadata is not None:
        try:
            return dict(safe_metadata(filtered))
        except Exception:  # pragma: no cover — degradacion segura
            pass
    return filtered


class CoreEvent(BaseModel):
    """Evento universal del Core (append-only conceptual, memoria)."""

    event_id: str = Field(
        default_factory=lambda: str(uuid4()),
        min_length=1, max_length=64,
        description="UUID v4 obligatorio, inmutable y unico (idempotencia).",
    )
    event_type: CORE_EVENT_TYPES = Field(...)
    aggregate_type: str = Field(default="user", max_length=64)
    aggregate_id: str = Field(default="", max_length=256)
    user_id_core: Optional[str] = Field(default=None, max_length=64)
    organization_id: Optional[str] = Field(default=None, max_length=128)
    tenant_id: Optional[str] = Field(default=None, max_length=128)
    vertical_id: Optional[str] = Field(default=None, max_length=64)
    timestamp: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
    source: str = Field(default="identity_core", max_length=128)
    version: int = Field(default=1, ge=1)
    metadata: Dict[str, Any] = Field(default_factory=dict)
    correlation_id: Optional[str] = Field(default=None, max_length=64)
    request_id: Optional[str] = Field(default=None, max_length=64)

    def model_post_init(self, __context: Any) -> None:
        if not self.event_id or not str(self.event_id).strip():
            raise ValueError("event_id obligatorio")
        if not self.aggregate_id and self.user_id_core:
            self.aggregate_id = str(self.user_id_core)
        self.metadata = sanitize_metadata(self.metadata)
