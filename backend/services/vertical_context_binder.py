"""
Vertical Context Binder — Punto Cero System (FASE 8.16, READ-ONLY).

Compone un VerticalContext desde identidad y alcance declarativo resuelto.
No elige workspaces, autoriza, redirecciona ni crea identidad.
"""
from __future__ import annotations

from typing import Optional

from pydantic import ValidationError

try:
    from models.identity_context import IdentityContext
    from models.vertical_context import (
        KNOWN_CONTEXT_SPECIALTIES,
        VerticalContext,
    )
except ImportError:  # pragma: no cover
    from backend.models.identity_context import IdentityContext  # type: ignore[no-redef]
    from backend.models.vertical_context import (  # type: ignore[no-redef]
        KNOWN_CONTEXT_SPECIALTIES,
        VerticalContext,
    )

try:
    from models.workspace_context import WorkspaceContext
except ImportError:  # pragma: no cover
    try:
        from backend.models.workspace_context import WorkspaceContext  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        WorkspaceContext = None

try:
    from models.workspace_context import WorkspaceContext
except ImportError:  # pragma: no cover
    try:
        from backend.models.workspace_context import WorkspaceContext  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        WorkspaceContext = None

try:
    from models.workspace_foundation import WorkspaceFoundation
except ImportError:  # pragma: no cover
    try:
        from backend.models.workspace_foundation import WorkspaceFoundation  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        WorkspaceFoundation = None

try:
    from services.workspace_resolver import ResolverRejected, WorkspaceResolver
except ImportError:  # pragma: no cover
    try:
        from backend.services.workspace_resolver import ResolverRejected, WorkspaceResolver  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        ResolverRejected = None
        WorkspaceResolver = None

try:
    from models.workspace_foundation import WorkspaceFoundation
except ImportError:  # pragma: no cover
    try:
        from backend.models.workspace_foundation import WorkspaceFoundation  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        WorkspaceFoundation = None

try:
    from services.workspace_resolver import ResolverRejected, WorkspaceResolver
except ImportError:  # pragma: no cover
    try:
        from backend.services.workspace_resolver import ResolverRejected, WorkspaceResolver  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        ResolverRejected = None
        WorkspaceResolver = None



REJECT_INVALID_IDENTITY = "invalid_identity"
REJECT_MISSING_WORKSPACE = "missing_workspace"
REJECT_INVALID_WORKSPACE_CONTEXT = "invalid_workspace_context"
REJECT_AMBIGUOUS_WORKSPACE = "ambiguous_workspace"
REJECT_INVALID_COMBINATION = "invalid_combination"
REJECT_UNROUTABLE_VERTICAL = "unroutable_vertical"

_DESTINATION_BY_VERTICAL = {
    "legal": "legal_workspace",
    "medical": "medical_workspace",
}


class BinderRejected(Exception):
    """El binder no puede componer. Codigo estable, no prosa."""

    def __init__(self, reason: str) -> None:
        super().__init__(reason)
        self.reason = reason


class VerticalContextBinder:
    """Fabrica read-only: valida y compone el contexto resuelto."""

    def bind(
        self,
        identity: IdentityContext | None,
        workspace_context: WorkspaceContext | None,
        resolver: WorkspaceResolver,
        specialty: Optional[str] = None,
    ) -> VerticalContext:
        """Compone el contexto o falla cerrado con un codigo estable."""
        if (
            identity is None
            or not identity.is_usable()
            or not identity.entity_id.strip()
            or identity.entity_id != identity.entity_id.strip()
        ):
            raise BinderRejected(REJECT_INVALID_IDENTITY)
        if workspace_context is None:
            raise BinderRejected(REJECT_MISSING_WORKSPACE)
        if workspace_context.entity_id != identity.entity_id:
            raise BinderRejected(REJECT_INVALID_WORKSPACE_CONTEXT)

        try:
            resolved_context = resolver.resolve_by_entity(identity.entity_id)
        except ResolverRejected as exc:
            raise BinderRejected(exc.reason) from exc

        if workspace_context != resolved_context:
            raise BinderRejected(REJECT_INVALID_WORKSPACE_CONTEXT)
        if not resolved_context.workspace_ids:
            raise BinderRejected(REJECT_MISSING_WORKSPACE)

        workspaces: list[WorkspaceFoundation] = []
        for workspace_id in resolved_context.workspace_ids:
            try:
                workspace, _tenant = resolver.resolve_workspace(workspace_id)
            except ResolverRejected as exc:
                raise BinderRejected(exc.reason) from exc
            workspaces.append(workspace)

        bindable = [
            workspace
            for workspace in workspaces
            if workspace.is_usable()
            and workspace.vertical in _DESTINATION_BY_VERTICAL
        ]
        if len(bindable) > 1:
            raise BinderRejected(REJECT_AMBIGUOUS_WORKSPACE)
        if len(workspaces) != 1 or len(bindable) != 1:
            if workspaces and all(
                workspace.vertical not in _DESTINATION_BY_VERTICAL
                for workspace in workspaces
            ):
                raise BinderRejected(REJECT_UNROUTABLE_VERTICAL)
            raise BinderRejected(REJECT_INVALID_WORKSPACE_CONTEXT)

        workspace = bindable[0]
        spec = (specialty or "").strip() or None
        if workspace.vertical == "legal" and spec is not None:
            raise BinderRejected(REJECT_INVALID_COMBINATION)
        if spec is not None and spec not in KNOWN_CONTEXT_SPECIALTIES:
            raise BinderRejected(REJECT_INVALID_COMBINATION)

        try:
            return VerticalContext(
                entity_id=identity.entity_id,
                tenant_id=workspace.tenant_id,
                workspace_id=workspace.workspace_id,
                vertical=workspace.vertical,
                specialty=spec,
                destination=_DESTINATION_BY_VERTICAL[workspace.vertical],
                status="RESOLVED",
            )
        except ValidationError as exc:
            raise BinderRejected(REJECT_INVALID_COMBINATION) from exc


__all__ = [
    "REJECT_INVALID_IDENTITY",
    "REJECT_MISSING_WORKSPACE",
    "REJECT_INVALID_WORKSPACE_CONTEXT",
    "REJECT_AMBIGUOUS_WORKSPACE",
    "REJECT_INVALID_COMBINATION",
    "REJECT_UNROUTABLE_VERTICAL",
    "BinderRejected",
    "VerticalContextBinder",
]

# -- Constantes de separacion arquitectonica -----------------------------

CORE_VERTICAL_CONTEXT_BINDER_TYPES = [
    "VerticalContextBinder",
    "BinderRejected",
    "bind",
]

SYSTEM_VERTICAL_CONTEXT_BINDER_TYPES = [
    "workspace_binder",
    "tenant_binder",
    "organization_binder",
    "consumer_binder",
]

VERTICAL_VERTICAL_CONTEXT_BINDER_TYPES = [
    "legal_binder",
    "medical_binder",
    "business_binder",
    "one_binder",
]

__all__ = [
    "REJECT_INVALID_IDENTITY",
    "REJECT_MISSING_WORKSPACE",
    "REJECT_INVALID_WORKSPACE_CONTEXT",
    "REJECT_AMBIGUOUS_WORKSPACE",
    "REJECT_INVALID_COMBINATION",
    "REJECT_UNROUTABLE_VERTICAL",
    "BinderRejected",
    "VerticalContextBinder",
    "CORE_VERTICAL_CONTEXT_BINDER_TYPES",
    "SYSTEM_VERTICAL_CONTEXT_BINDER_TYPES",
    "VERTICAL_VERTICAL_CONTEXT_BINDER_TYPES",
]
