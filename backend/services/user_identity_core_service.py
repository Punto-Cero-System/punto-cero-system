"""
User Identity Core Service — Punto Cero System (FASE E2.4).

Capa de INTEGRACION: autoridad interna sobre Repository abstracto.

    Service → Repository → Storage (InMemory hoy; Mongo/Postgres futuro).
    user_id_core = autoridad unica; email SOLO atributo/busqueda legacy.
    Eventos non-fatal via IdentityEventService (sin secretos/passwords/tokens).
    NO login, NO JWT, NO migraciones, NO endpoints, NO Legal/Medical/Bridge.

Compatibilidad: __init__(repository=None, mappings=None); si no recibe
repository usa InMemory (nueva instancia aislada por servicio). Firma
antigua __init__(mappings) sigue funcionando (detecta tipo).
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional

try:
    from models.user_identity import ExternalIdentity, UserIdentity
except ImportError:  # pragma: no cover
    try:
        from backend.models.user_identity import ExternalIdentity, UserIdentity  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        ExternalIdentity = None
        UserIdentity = None


try:
    from services.identity_core_service import generate_user_id_core
except ImportError:  # pragma: no cover
    try:
        from backend.services.identity_core_service import generate_user_id_core  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        def generate_user_id_core():
            return None


try:
    from services.identity_event_service import IdentityEventService
except ImportError:  # pragma: no cover
    try:
        from backend.services.identity_event_service import IdentityEventService  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        IdentityEventService = None


try:
    from repositories.user_identity_repository import (
        IdentityRepository,
        InMemoryIdentityRepository,
    )
except ImportError:  # pragma: no cover
    try:
        from backend.repositories.user_identity_repository import (  # type: ignore[no-redef]
            IdentityRepository,
            InMemoryIdentityRepository,
        )
    except ImportError:  # pragma: no cover
        IdentityRepository = None
        InMemoryIdentityRepository = None


try:
    from services.identity_mapping_service import IdentityMappingService
except ImportError:  # pragma: no cover
    try:
        from backend.services.identity_mapping_service import IdentityMappingService  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        IdentityMappingService = None



class UserIdentityCoreService:
    """Autoridad interna de identidad sobre Repository (E2.4)."""

    def __init__(
        self,
        repository: Optional[Any] = None,
        mappings: Optional[IdentityMappingService] = None,
    ) -> None:
        # Compat: UserIdentityCoreService(mappings) o (repository, mappings).
        if repository is not None and not hasattr(repository, "get_by_user_id_core"):
            mappings = repository  # type: ignore[assignment]
            repository = None
        self.repository = repository or InMemoryIdentityRepository()
        self.mappings = mappings or IdentityMappingService()

    def _emit(self, event_type: str, user_id_core: str) -> None:
        try:
            IdentityEventService.build_event(
                event_type=event_type,
                user_id_core=user_id_core,
                metadata={"scope": "e2_4_integration"},
            )
        except Exception:  # pragma: no cover — eventos non-fatal
            pass

    def create_identity(
        self, *, email: str, legacy_user_id: Optional[str] = None,
        status: str = "active",
    ) -> Dict[str, Any]:
        """Crea via Repository; email duplicado (ci) → ValueError."""
        dumped = self.repository.create_identity(
            email=email, legacy_user_id=legacy_user_id, status=status)
        user_id_core = dumped["user_id_core"]
        key = str(email or "").strip().lower()
        self.mappings.register_mapping(
            user_id_core=user_id_core, legacy_identifier=key,
            source="email", confidence=0.7)
        if legacy_user_id:
            self.mappings.register_mapping(
                user_id_core=user_id_core,
                legacy_identifier=str(legacy_user_id),
                source="legacy_objectid", confidence=0.9)
        self._emit("USER_IDENTITY_CREATED", user_id_core)
        self._emit("IDENTITY_MAPPING_CREATED", user_id_core)
        return dumped

    def resolve_identity(self, identifier: str) -> Optional[Dict[str, Any]]:
        """Precedencia: user_id_core > mapping legacy > email (solo busqueda)."""
        raw = str(identifier or "").strip()
        if not raw:
            return None
        found = self.repository.get_by_user_id_core(raw)
        if found:
            self._emit("IDENTITY_RESOLVED", found["user_id_core"])
            return found
        mapping = self.mappings.resolve(raw.lower())
        if mapping:
            hit = self.repository.get_by_user_id_core(mapping.get("user_id_core", ""))
            if hit:
                self._emit("IDENTITY_RESOLVED", hit["user_id_core"])
            return hit
        hit = self.repository.get_by_email(raw.lower())
        if hit:
            self._emit("IDENTITY_RESOLVED", hit["user_id_core"])
        return hit

    def get_identity(self, user_id_core: str) -> Optional[Dict[str, Any]]:
        """Obtiene identidad SOLO por user_id_core (autoridad unica)."""
        return self.repository.get_by_user_id_core(user_id_core)

    def link_external_identity(
        self, *, user_id_core: str, provider: str = "local",
        provider_user_id: str, metadata: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Vinculo externo via Repository (Bridge CONGELADO, stub)."""
        dumped = self.repository.link_external_identity(
            user_id_core=user_id_core, provider=provider,
            provider_user_id=str(provider_user_id),
            metadata=dict(metadata or {}),
        )
        self._emit("EXTERNAL_IDENTITY_LINKED", user_id_core)
        return dumped

    def prepare_reconciliation(
        self, *, email: str, legacy_user_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Diagnostico de reconciliacion futura (sin mutar nada)."""
        key = str(email or "").strip().lower()
        by_email = self.repository.get_by_email(key)
        email_core = (by_email or {}).get("user_id_core")
        legacy_hit = self.mappings.resolve(str(legacy_user_id)) if legacy_user_id else None
        legacy_core = (legacy_hit or {}).get("user_id_core")
        duplicate = bool(email_core and legacy_core) and (email_core != legacy_core)
        return {
            "email": key, "legacy_user_id": legacy_user_id,
            "email_match": email_core, "legacy_match": legacy_core,
            "duplicate_detected": bool(duplicate),
            "action": "merge_review" if duplicate else "none",
            "persisted": False,
        }

    def list_identities(self) -> List[Dict[str, Any]]:
        return self.repository.list_identities()


try:
    identity_core_v2 = UserIdentityCoreService()
except Exception:  # pragma: no cover — repositorio no disponible en Core L1
    identity_core_v2 = None

# -- Constantes de separacion arquitectonica -----------------------------

CORE_USER_IDENTITY_TYPES = [
    "UserIdentityCoreService",
    "create_identity",
    "resolve_identity",
    "get_identity",
    "link_external_identity",
    "prepare_reconciliation",
    "list_identities",
]

SYSTEM_USER_IDENTITY_TYPES = [
    "workspace_user_identity",
    "tenant_user_identity",
    "organization_user_identity",
    "consumer_user_identity",
]

VERTICAL_USER_IDENTITY_TYPES = [
    "legal_user_identity",
    "medical_user_identity",
    "business_user_identity",
    "one_user_identity",
]
