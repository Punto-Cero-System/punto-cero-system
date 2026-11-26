"""
Authorization Core Service — Punto Cero System (FASE E5).

Autorizacion central interna sobre Identity Core. Memoria, reversible.
user_id_core = autoridad; email NUNCA autoridad; no crea ni modifica
usuarios. Eventos AUTHORIZATION_CREATED / ROLE_ASSIGNED|REMOVED /
SCOPE_GRANTED|REVOKED / PERMISSION_CHECKED via IdentityEventService
(non-fatal, sin passwords/tokens/sensibles).

Separacion vertical Legal/Medical: check exige vertical del scope.
Aislamiento tenant: si la autorizacion tiene tenant_id, el contexto con
tenant distinto es denegado. SIN permisos productivos, SIN UI, SIN Mongo.
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional, Set

try:
    from models.authorization import PermissionScope, Role, UserAuthorization
except ImportError:  # pragma: no cover
    from backend.models.authorization import PermissionScope, Role, UserAuthorization  # type: ignore[no-redef]

try:
    from models.authorization import SYSTEM_ROLES, SYSTEM_SCOPES
except ImportError:  # pragma: no cover
    try:
        from backend.models.authorization import SYSTEM_ROLES, SYSTEM_SCOPES  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        SYSTEM_ROLES = []
        SYSTEM_SCOPES = []


try:
    from services.identity_event_service import IdentityEventService
except ImportError:  # pragma: no cover
    try:
        from backend.services.identity_event_service import IdentityEventService  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        IdentityEventService = None



class AuthorizationCoreService:
    """Autorizacion en memoria (aislada, reversible)."""

    def __init__(self) -> None:
        self._scopes: Dict[str, Dict[str, Any]] = {}
        self._roles: Dict[str, Dict[str, Any]] = {}
        self._authz: Dict[str, Dict[str, Any]] = {}
        for scope in SYSTEM_SCOPES:
            self._scopes[scope["scope_id"]] = PermissionScope(**scope).model_dump()
        for role in SYSTEM_ROLES:
            self._roles[role["role_id"]] = Role(**role).model_dump()

    def _emit(self, event_type: str, user_id_core: str,
              scope: Optional[str] = None) -> None:
        try:
            IdentityEventService.build_event(
                event_type=event_type, user_id_core=user_id_core,
                metadata={"scope": "e5_authorization", "target": scope},
                aggregate_type="authorization", aggregate_id=user_id_core,
                source="authorization_core",
            )
        except Exception:  # pragma: no cover — eventing non-fatal
            pass

    def _require_core(self, user_id_core: str) -> str:
        core = str(user_id_core or "").strip()
        if not core:
            raise ValueError("user_id_core obligatorio")
        return core

    def _get_or_create(self, user_id_core: str) -> Dict[str, Any]:
        core = self._require_core(user_id_core)
        dumped = self._authz.get(core)
        if dumped is None:
            dumped = UserAuthorization(user_id_core=core).model_dump()
            self._authz[core] = dumped
            self._emit("AUTHORIZATION_CREATED", core)
        return dumped

    def assign_role(self, user_id_core: str, role_id: str) -> Dict[str, Any]:
        if role_id not in self._roles:
            raise ValueError(f"rol desconocido: {role_id}")
        authz = self._get_or_create(user_id_core)
        if role_id not in authz["roles"]:
            authz["roles"].append(role_id)
            for scope in self._roles[role_id]["scopes"]:
                if scope not in authz["scopes"]:
                    authz["scopes"].append(scope)
            authz["roles"] = sorted(set(authz["roles"]))
            authz["scopes"] = sorted(set(authz["scopes"]))
        self._emit("ROLE_ASSIGNED", authz["user_id_core"], role_id)
        return authz

    def remove_role(self, user_id_core: str, role_id: str) -> Dict[str, Any]:
        authz = self._get_or_create(user_id_core)
        if role_id in authz["roles"]:
            authz["roles"].remove(role_id)
            remaining: Set[str] = set()
            for rid in authz["roles"]:
                remaining.update(self._roles.get(rid, {}).get("scopes", []))
            direct = set(authz.get("_direct_scopes", []))
            authz["scopes"] = sorted(remaining | direct)
        self._emit("ROLE_REMOVED", authz["user_id_core"], role_id)
        return authz

    def grant_scope(self, user_id_core: str, scope_id: str) -> Dict[str, Any]:
        scope = self._scopes.get(scope_id)
        if not scope or not scope.get("active", True):
            raise ValueError(f"scope desconocido o inactivo: {scope_id}")
        authz = self._get_or_create(user_id_core)
        direct = set(authz.get("_direct_scopes", []))
        direct.add(scope_id)
        authz["_direct_scopes"] = sorted(direct)
        if scope_id not in authz["scopes"]:
            authz["scopes"].append(scope_id)
            authz["scopes"] = sorted(set(authz["scopes"]))
        self._emit("SCOPE_GRANTED", authz["user_id_core"], scope_id)
        return authz

    def revoke_scope(self, user_id_core: str, scope_id: str) -> Dict[str, Any]:
        authz = self._get_or_create(user_id_core)
        direct = set(authz.get("_direct_scopes", []))
        direct.discard(scope_id)
        authz["_direct_scopes"] = sorted(direct)
        remaining: Set[str] = set(direct)
        for rid in authz["roles"]:
            remaining.update(self._roles.get(rid, {}).get("scopes", []))
        authz["scopes"] = sorted(remaining)
        self._emit("SCOPE_REVOKED", authz["user_id_core"], scope_id)
        return authz

    def resolve_permissions(self, user_id_core: str) -> Dict[str, Any]:
        authz = self._get_or_create(user_id_core)
        return {
            "user_id_core": authz["user_id_core"],
            "roles": list(authz["roles"]),
            "scopes": list(authz["scopes"]),
            "organization_id": authz.get("organization_id"),
            "tenant_id": authz.get("tenant_id"),
            "vertical_id": authz.get("vertical_id"),
        }

    def check_permission(self, user_id_core: str, scope_id: str,
                         *, vertical_id: Optional[str] = None,
                         tenant_id: Optional[str] = None) -> bool:
        """Valida scope + vertical del scope + aislamiento tenant."""
        authz = self._authz.get(self._require_core(user_id_core))
        allowed = False
        if authz and scope_id in authz.get("scopes", []):
            scope = self._scopes.get(scope_id, {})
            vertical_ok = (vertical_id is None or
                           scope.get("vertical_id") in (None, vertical_id))
            bound_tenant = authz.get("tenant_id")
            tenant_ok = (not bound_tenant or tenant_id is None or
                         bound_tenant == tenant_id)
            allowed = bool(vertical_ok and tenant_ok)
        self._emit("PERMISSION_CHECKED", self._require_core(user_id_core), scope_id)
        return allowed


authorization_core = AuthorizationCoreService()

# -- Constantes de separacion arquitectonica -----------------------------

CORE_AUTHORIZATION_RUNTIME_TYPES = [
    "AuthorizationCoreService",
    "assign_role",
    "remove_role",
    "grant_scope",
    "revoke_scope",
    "resolve_permissions",
    "check_permission",
]

SYSTEM_AUTHORIZATION_RUNTIME_TYPES = [
    "workspace_authorization",
    "tenant_authorization",
    "organization_authorization",
    "consumer_authorization",
]

VERTICAL_AUTHORIZATION_RUNTIME_TYPES = [
    "legal_authorization",
    "medical_authorization",
    "business_authorization",
    "one_authorization",
]

__all__ = [
    "AuthorizationCoreService",
    "authorization_core",
    "CORE_AUTHORIZATION_RUNTIME_TYPES",
    "SYSTEM_AUTHORIZATION_RUNTIME_TYPES",
    "VERTICAL_AUTHORIZATION_RUNTIME_TYPES",
]
