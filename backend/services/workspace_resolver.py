"""
Workspace Tenancy Resolver — Punto Cero System (FASE 8.13, READ-ONLY).

Resuelve la relacion declarativa:

    entity_id -> workspace -> tenant

Que SI hace:
    - `resolve_by_entity` : alcance espacial declarado (WorkspaceContext).
    - `resolve_memberships` : vinculos declarados (con relationship).
    - `resolve_workspace` : par (workspace, tenant) por workspace_id.

Que NO hace (limite absoluto):
    - NO decide acceso, permisos, roles ni autorizacion.
    - NO consulta BD ni API: trabaja solo con fundaciones 8.12
      recibidas en memoria al construir el resolver.
    - NO modifica Identity Bridge, Access Bridge, workspace_access,
      login, JWT, users ni verticales. Todo es aditivo.
    - Si no existe: contexto vacio (entidad sin alcance) o
      `ResolverRejected` con codigo estable (semilla inconsistente).
"""
from __future__ import annotations

from typing import Dict, List, Tuple

try:
    from models.workspace_foundation import (
        TenantFoundation,
        WorkspaceFoundation,
        WorkspaceMembership,
    )
except ImportError:  # pragma: no cover
    try:
        from backend.models.workspace_foundation import (  # type: ignore[no-redef]
            TenantFoundation,
            WorkspaceFoundation,
            WorkspaceMembership,
        )
    except ImportError:  # pragma: no cover
        TenantFoundation = None
        WorkspaceFoundation = None
        WorkspaceMembership = None

try:
    from models.workspace_context import WorkspaceContext
except ImportError:  # pragma: no cover
    try:
        from backend.models.workspace_context import WorkspaceContext  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        WorkspaceContext = None




#: entity_id ausente o vacio.
REJECT_MISSING_ENTITY = "missing_entity"
#: workspace_id ausente o vacio.
REJECT_MISSING_WORKSPACE = "missing_workspace"
#: El workspace no esta registrado.
REJECT_UNKNOWN_WORKSPACE = "unknown_workspace"
#: El workspace no tiene tenant registrado (huerfano).
REJECT_ORPHAN_WORKSPACE = "orphan_workspace"


class ResolverRejected(Exception):
    """El resolver no puede resolver. Codigo estable, no prosa."""

    def __init__(self, reason: str) -> None:
        super().__init__(reason)
        self.reason = reason


class WorkspaceResolver:
    """Resolver read-only en memoria. Solo lee fundaciones 8.12."""

    def __init__(
        self,
        tenants: Tuple[TenantFoundation, ...] = (),
        workspaces: Tuple[WorkspaceFoundation, ...] = (),
        memberships: Tuple[WorkspaceMembership, ...] = (),
    ) -> None:
        self._tenants: Dict[str, TenantFoundation] = {
            t.tenant_id: t for t in tenants
        }
        self._workspaces: Dict[str, WorkspaceFoundation] = {
            w.workspace_id: w for w in workspaces
        }
        self._memberships: List[WorkspaceMembership] = list(memberships)

    def resolve_by_entity(self, entity_id: str) -> WorkspaceContext:
        """Alcance declarado de una persona. Sin alcance = contexto vacio."""
        eid = (entity_id or "").strip()
        if not eid:
            raise ResolverRejected(REJECT_MISSING_ENTITY)
        ws_ids: List[str] = []
        tenant_ids: List[str] = []
        verticals: List[str] = []
        for m in self.resolve_memberships(eid):
            ws = self._workspaces.get(m.workspace_id)
            if ws is None:
                raise ResolverRejected(REJECT_UNKNOWN_WORKSPACE)
            if ws.tenant_id not in self._tenants:
                raise ResolverRejected(REJECT_ORPHAN_WORKSPACE)
            ws_ids.append(ws.workspace_id)
            tenant_ids.append(ws.tenant_id)
            verticals.append(ws.vertical)
        return WorkspaceContext(
            entity_id=eid,
            workspace_ids=sorted(set(ws_ids)),
            tenant_ids=sorted(set(tenant_ids)),
            verticals=sorted(set(verticals)),
        )

    def resolve_memberships(self, entity_id: str) -> List[WorkspaceMembership]:
        """Vinculos declarados de una persona (incluye relationship)."""
        eid = (entity_id or "").strip()
        if not eid:
            raise ResolverRejected(REJECT_MISSING_ENTITY)
        return [m for m in self._memberships if m.entity_id == eid]

    def resolve_workspace(
        self, workspace_id: str
    ) -> Tuple[WorkspaceFoundation, TenantFoundation]:
        """Par (workspace, tenant). Huerfano o ausente = rechazo estable."""
        wid = (workspace_id or "").strip()
        if not wid:
            raise ResolverRejected(REJECT_MISSING_WORKSPACE)
        ws = self._workspaces.get(wid)
        if ws is None:
            raise ResolverRejected(REJECT_UNKNOWN_WORKSPACE)
        tenant = self._tenants.get(ws.tenant_id)
        if tenant is None:
            raise ResolverRejected(REJECT_ORPHAN_WORKSPACE)
        return (ws, tenant)


__all__ = [
    "REJECT_MISSING_ENTITY",
    "REJECT_MISSING_WORKSPACE",
    "REJECT_UNKNOWN_WORKSPACE",
    "REJECT_ORPHAN_WORKSPACE",
    "ResolverRejected",
    "WorkspaceResolver",
]

# -- Constantes de separacion arquitectonica -----------------------------

CORE_WORKSPACE_RESOLVER_TYPES = [
    "WorkspaceResolver",
    "resolve_by_entity",
    "resolve_memberships",
    "resolve_workspace",
    "ResolverRejected",
]

SYSTEM_WORKSPACE_RESOLVER_TYPES = [
    "workspace_resolver",
    "tenant_resolver",
    "organization_resolver",
    "consumer_resolver",
]

VERTICAL_WORKSPACE_RESOLVER_TYPES = [
    "legal_resolver",
    "medical_resolver",
    "business_resolver",
    "one_resolver",
]

__all__ = [
    "REJECT_MISSING_ENTITY",
    "REJECT_MISSING_WORKSPACE",
    "REJECT_UNKNOWN_WORKSPACE",
    "REJECT_ORPHAN_WORKSPACE",
    "ResolverRejected",
    "WorkspaceResolver",
    "CORE_WORKSPACE_RESOLVER_TYPES",
    "SYSTEM_WORKSPACE_RESOLVER_TYPES",
    "VERTICAL_WORKSPACE_RESOLVER_TYPES",
]
