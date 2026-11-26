"""
Identity Resolution Service — Punto Cero System (FASE B).

Capa de COMPATIBILIDAD de identidad (solo lectura, sin migración ejecutada).

Prepara el Core para una transición futura de  sub=email  hacia  sub=user_id_core
SIN cambiar JWT productivo: NO toca create_access_token / decode_token /
SECRET_KEY / ALGORITHM / login / registro / modelos / MongoDB.

Orden de resolución oficial:
    1. user_id_core        (identidad futura, si existe)
    2. identidad legacy    (_id ObjectId — usuario actual)
    3. email actual        (estado productivo vigente)

Estructura devuelta (contrato interno):
    {
        "user_id_core":       None | str,
        "legacy_identifier":  None | str,
        "email":              None | str,
        "resolution_source":  "user_id_core" | "legacy_objectid" | "email" | "none",
        "confidence":         1.0 | 0.9 | 0.7 | 0.0,
        "timestamp":          ISO-8601 UTC,
    }

Observabilidad: emite IDENTITY_RESOLUTION_ATTEMPT / _SUCCESS / _FAILED vía el
servicio de FASE A (non-fatal, email enmascarado, sin tokens).

NO crea colecciones, migraciones ni endpoints. El resolver async contra BD
(`resolve_identity_from_db`) queda disponible para FASE C pero NO está wireado
a ninguna ruta.
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from bson import ObjectId

try:
    # FASE A — observabilidad no intrusiva (si falta, la resolución sigue sin eventos).
    from services.identity_observability_service import IdentityObservabilityService
except ImportError:  # pragma: no cover
    try:
        from backend.services.identity_observability_service import IdentityObservabilityService  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        IdentityObservabilityService = None

logger = logging.getLogger("pcl.identity.resolution")

# Fuentes de resolución y confianza asociada (orden oficial de precedencia).
RESOLUTION_SOURCES = {
    "user_id_core": 1.0,      # identidad futura
    "legacy_objectid": 0.9,   # identidad legacy actual (users._id)
    "email": 0.7,             # estado productivo vigente (sub=email)
    "none": 0.0,              # no resoluble (nunca lanza)
}


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def detect_subject_type(sub: Optional[str]) -> str:
    """Detecta el tipo de subject de un JWT: 'email' | 'objectid' | 'unknown'."""
    if not sub:
        return "unknown"
    s = str(sub).strip()
    if not s:
        return "unknown"
    if "@" in s:
        local, _, domain = s.partition("@")
        if local and "." in domain:
            return "email"
    if ObjectId.is_valid(s):
        return "objectid"
    return "unknown"


def build_resolution(user: Optional[Dict[str, Any]] = None, sub: Optional[str] = None) -> Dict[str, Any]:
    """Construye la estructura de resolución (FUNCIÓN PURA, sin BD ni eventos).

    Prioridad: user_id_core → legacy (_id/id) → email → none.
    """
    user_id_core = None
    legacy_identifier = None
    email = None

    if isinstance(user, dict):
        user_id_core = user.get("user_id_core")
        legacy_identifier = user.get("_id") or user.get("id")
        email = user.get("email")
        if user_id_core:
            source = "user_id_core"
        elif legacy_identifier:
            source = "legacy_objectid"
        elif email:
            source = "email"
        else:
            source = "none"
    else:
        subject_type = detect_subject_type(sub)
        if subject_type == "email":
            email = str(sub)
            source = "email"
        elif subject_type == "objectid":
            legacy_identifier = str(sub)
            source = "legacy_objectid"
        else:
            source = "none"

    return {
        "user_id_core": str(user_id_core) if user_id_core else None,
        "legacy_identifier": str(legacy_identifier) if legacy_identifier else None,
        "email": email,
        "resolution_source": source,
        "confidence": RESOLUTION_SOURCES[source],
        "timestamp": _utc_now_iso(),
    }


def _fail_resolution(sub: Optional[str], reason: str) -> Dict[str, Any]:
    """Estructura de resolución fallida + evento FAILED (non-fatal)."""
    if IdentityObservabilityService is not None:
        try:
            IdentityObservabilityService.record(
                "IDENTITY_RESOLUTION_FAILED",
                email=sub if (sub and "@" in str(sub)) else None,
                result="failure",
                metadata={"reason": reason},
            )
        except Exception:  # pragma: no cover
            pass
    return {
        "user_id_core": None,
        "legacy_identifier": None,
        "email": None,
        "resolution_source": "none",
        "confidence": RESOLUTION_SOURCES["none"],
        "timestamp": _utc_now_iso(),
    }


def resolve_identity_subject(sub: Optional[str] = None, user: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Resuelve la identidad de un subject JWT con trazabilidad observada.

    Nunca lanza: una identidad no resoluble devuelve la estructura con
    `resolution_source="none"`, `confidence=0.0` y emite IDENTITY_RESOLUTION_FAILED.
    """
    email_for_events = sub if (sub and "@" in str(sub)) else (user or {}).get("email")

    if IdentityObservabilityService is not None:
        try:
            IdentityObservabilityService.record(
                "IDENTITY_RESOLUTION_ATTEMPT",
                email=email_for_events,
                user_id=(user or {}).get("user_id_core") or (user or {}).get("_id"),
                result="started",
                metadata={"subject_type": detect_subject_type(sub)},
            )
        except Exception:  # pragma: no cover — observabilidad non-fatal
            pass

    try:
        resolution = build_resolution(user=user, sub=sub)
    except Exception as exc:  # pragma: no cover — defensa extra
        return _fail_resolution(sub, f"build_error:{type(exc).__name__}")

    if IdentityObservabilityService is not None:
        try:
            if resolution["resolution_source"] == "none":
                IdentityObservabilityService.record(
                    "IDENTITY_RESOLUTION_FAILED",
                    email=email_for_events,
                    result="failure",
                    metadata={"reason": "unresolvable_identity"},
                )
            else:
                IdentityObservabilityService.record(
                    "IDENTITY_RESOLUTION_SUCCESS",
                    user_id=resolution["user_id_core"] or resolution["legacy_identifier"],
                    email=resolution["email"],
                    result="success",
                    metadata={
                        "resolution_source": resolution["resolution_source"],
                        "confidence": resolution["confidence"],
                        "subject_type": detect_subject_type(sub),
                    },
                )
        except Exception:  # pragma: no cover
            pass

    return resolution


async def resolve_identity_from_db(db: Any, sub: Optional[str]) -> Dict[str, Any]:
    """Resolución dual contra BD (SOLO LECTURA) para uso futuro (FASE C).

    Orden oficial:
        1. users.user_id_core == sub
        2. users._id == ObjectId(sub)   (identidad legacy)
        3. users.email == sub           (estado productivo actual)

    NO está wireado a ninguna ruta. Nunca lanza; con db=None o sub vacío
    devuelve resolución fallida.
    """
    if db is None or not sub:
        return _fail_resolution(sub, "missing_db_or_subject")

    doc = None
    try:
        # 1) user_id_core (futuro)
        doc = await db.users.find_one({"user_id_core": str(sub)})
        # 2) identidad legacy (_id ObjectId)
        if doc is None and ObjectId.is_valid(str(sub)):
            doc = await db.users.find_one({"_id": ObjectId(str(sub))})
        # 3) email actual (estado productivo)
        if doc is None and "@" in str(sub):
            doc = await db.users.find_one({"email": str(sub)})
    except Exception as exc:  # pragma: no cover — BD no disponible no rompe
        if IdentityObservabilityService is not None:
            try:
                IdentityObservabilityService.record(
                    "IDENTITY_RESOLUTION_FAILED",
                    email=sub if "@" in str(sub) else None,
                    result="failure",
                    metadata={"reason": f"db_error:{type(exc).__name__}"},
                )
            except Exception:
                pass
        return build_resolution(sub=sub)

    if isinstance(doc, dict):
        user = dict(doc)
        if doc.get("_id") is not None:
            user["_id"] = str(doc["_id"])
        return build_resolution(user=user, sub=sub)

    return build_resolution(sub=sub)
# -- Constantes de separacion arquitectonica -----------------------------

CORE_IDENTITY_RESOLUTION_TYPES = [
    "RESOLUTION_SOURCES",
    "detect_subject_type",
    "build_resolution",
    "_fail_resolution",
    "resolve_identity_subject",
    "resolve_identity_from_db",
]

SYSTEM_IDENTITY_RESOLUTION_TYPES = [
    "consumer_resolution",
    "workspace_resolution",
    "organization_resolution",
    "tenant_resolution",
]

VERTICAL_IDENTITY_RESOLUTION_TYPES = [
    "legal_resolution",
    "medical_resolution",
    "business_resolution",
    "one_resolution",
]

__all__ = [
    "RESOLUTION_SOURCES",
    "detect_subject_type",
    "build_resolution",
    "_fail_resolution",
    "resolve_identity_subject",
    "resolve_identity_from_db",
    "CORE_IDENTITY_RESOLUTION_TYPES",
    "SYSTEM_IDENTITY_RESOLUTION_TYPES",
    "VERTICAL_IDENTITY_RESOLUTION_TYPES",
]
