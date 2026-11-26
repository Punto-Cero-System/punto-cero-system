"""
Identity Mapping Service — Punto Cero System (FASE E2.1).

Capa interna aislada de resolucion de mappings legacy → user_id_core.

    - SOLO memoria (dict) + estructuras Pydantic, SIN Mongo.
    - Resuelve mappings, prepara asociacion futura, evita duplicados
      conceptuales (unicidad de legacy_identifier).
    - NO conectado a login, NO emite JWT, NO toca usuarios reales.
    - Reversible: eliminar este servicio no afecta produccion.
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional

try:
    from models.user_identity import IdentityMapping
except ImportError:  # pragma: no cover
    try:
        from backend.models.user_identity import IdentityMapping  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        IdentityMapping = None


try:
    from services.identity_observability_service import IdentityObservabilityService
except ImportError:  # pragma: no cover
    try:
        from backend.services.identity_observability_service import IdentityObservabilityService  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        IdentityObservabilityService = None


class IdentityMappingService:
    """Registro en memoria de mappings (aislado, no productivo)."""

    def __init__(self) -> None:
        self._by_legacy: Dict[str, Dict[str, Any]] = {}

    def _emit(self, event_type: str, mapping: Dict[str, Any]) -> None:
        if IdentityObservabilityService is None:  # pragma: no cover
            return
        try:
            IdentityObservabilityService.record(
                event_type,
                user_id=mapping.get("user_id_core"),
                result="success",
                metadata={
                    "scope": "e2_1_isolated",
                    "source": mapping.get("source"),
                },
            )
        except Exception:  # pragma: no cover — observabilidad non-fatal
            pass

    def register_mapping(
        self,
        *,
        user_id_core: str,
        legacy_identifier: str,
        source: str = "email",
        confidence: float = 0.7,
    ) -> Dict[str, Any]:
        """Registra un mapping; rechaza duplicados conceptuales (mismo legacy)."""
        key = str(legacy_identifier or "").strip().lower()
        if not key:
            raise ValueError("legacy_identifier vacio")
        if key in self._by_legacy:
            existing = self._by_legacy[key]
            if existing.get("user_id_core") != user_id_core:
                raise ValueError("mapping duplicado: legacy ya asociado a otro user_id_core")
            return existing
        mapping = IdentityMapping(
            user_id_core=user_id_core,
            legacy_identifier=key,
            source=source,  # type: ignore[arg-type]
            confidence=confidence,
        )
        dumped = mapping.model_dump()
        self._by_legacy[key] = dumped
        self._emit("IDENTITY_MAPPING_CREATED", dumped)
        return dumped

    def resolve(self, legacy_identifier: str) -> Optional[Dict[str, Any]]:
        """Resuelve un identificador legacy a su mapping (solo lectura)."""
        key = str(legacy_identifier or "").strip().lower()
        return self._by_legacy.get(key)

    def prepare_association(
        self, *, user_id_core: str, legacy_identifier: str, source: str = "email"
    ) -> Dict[str, Any]:
        """Prepara (sin persistir en BD) la asociacion futura legacy → core."""
        return {
            "user_id_core": user_id_core,
            "legacy_identifier": str(legacy_identifier or "").strip().lower(),
            "source": source,
            "action": "pending",
            "persisted": False,
        }

    def list_mappings(self) -> List[Dict[str, Any]]:
        return list(self._by_legacy.values())


identity_mappings = IdentityMappingService()

# -- Constantes de separacion arquitectonica -----------------------------

CORE_IDENTITY_MAPPING_TYPES = [
    "IdentityMappingService",
    "register_mapping",
    "resolve",
    "prepare_association",
    "list_mappings",
]

SYSTEM_IDENTITY_MAPPING_TYPES = [
    "workspace_mapping",
    "tenant_mapping",
    "organization_mapping",
    "consumer_mapping",
]

VERTICAL_IDENTITY_MAPPING_TYPES = [
    "legal_mapping",
    "medical_mapping",
    "business_mapping",
    "one_mapping",
]

__all__ = [
    "IdentityMappingService",
    "identity_mappings",
    "CORE_IDENTITY_MAPPING_TYPES",
    "SYSTEM_IDENTITY_MAPPING_TYPES",
    "VERTICAL_IDENTITY_MAPPING_TYPES",
]
