"""
Core Context Consumer — Punto Cero System (FASE 8.17, READ-ONLY).

Primer consumidor del contexto completo. Encadena exclusivamente:

    IdentityContext -> WorkspaceResolver -> WorkspaceContext
    -> VerticalContextBinder -> VerticalContext -> CoreContext

Que SI hace:

    1. recibe IdentityContext
    2. resuelve Workspace con WorkspaceResolver (solo memoria)
    3. pide VerticalContext al VerticalContextBinder
    4. valida coherencia entre identidad, alcance y contexto vertical
    5. devuelve CoreContext  —  o rechazo estable fail-closed

Que NO hace (limite absoluto):

    - NO autoriza, NO decide, NO redirige.
    - NO selecciona launcher ni vertical, NO hace login.
    - NO usa JWT, NO usa BD, NO usa APIs, NO usa middleware,
      NO usa frontend, NO usa routing.
    - NO modifica lo que recibe y NO almacena resultados: cada
      consume() construye un CoreContext nuevo y lo devuelve.
"""
from __future__ import annotations

from typing import Optional

from pydantic import ValidationError

try:
    from models.core_context import CoreContext
    from models.identity_context import IdentityContext
    from models.vertical_context import (
        KNOWN_CONTEXT_SPECIALTIES,
        KNOWN_CONTEXT_VERTICALS,
        KNOWN_DESTINATIONS,
        VerticalContext,
    )
except ImportError:  # pragma: no cover
    from backend.models.core_context import CoreContext  # type: ignore[no-redef]
    from backend.models.identity_context import IdentityContext  # type: ignore[no-redef]
    from backend.models.vertical_context import (  # type: ignore[no-redef]
        KNOWN_CONTEXT_SPECIALTIES,
        KNOWN_CONTEXT_VERTICALS,
        KNOWN_DESTINATIONS,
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
    from services.vertical_context_binder import BinderRejected, VerticalContextBinder
except ImportError:  # pragma: no cover
    try:
        from backend.services.vertical_context_binder import BinderRejected, VerticalContextBinder  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        BinderRejected = None
        VerticalContextBinder = None

try:
    from services.workspace_resolver import ResolverRejected, WorkspaceResolver
except ImportError:  # pragma: no cover
    try:
        from backend.services.workspace_resolver import ResolverRejected, WorkspaceResolver  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        ResolverRejected = None
        WorkspaceResolver = None



# ── Codigos del consumidor (estables, sin prosa) ─────────────────────
#: Identidad ausente, no activa o mal formada. Mismo codigo 8.16.
REJECT_INVALID_IDENTITY = "invalid_identity"
#: La persona no tiene workspaces declarados. Mismo codigo 8.16.
REJECT_MISSING_WORKSPACE = "missing_workspace"
#: VerticalContext ausente o sin estado RESOLVED (contexto incompleto).
REJECT_INCOMPLETE_CONTEXT = "incomplete_context"
#: Identidad, alcance y contexto vertical no coinciden entre si.
REJECT_INCOHERENT_CONTEXT = "incoherent_context"
#: vertical/specialty/destination fuera del vocabulario 8.15.
#: Defensa en profundidad: solo alcanzable con un binder defectuoso.
REJECT_INVALID_VERTICAL = "invalid_vertical"


class ConsumerRejected(Exception):
    """El consumidor no puede entregar CoreContext. Codigo estable."""

    def __init__(self, reason: str) -> None:
        super().__init__(reason)
        self.reason = reason


class CoreContextConsumer:
    """Consumidor read-only: encadena, valida y devuelve. Nunca decide."""

    def __init__(
        self,
        resolver: WorkspaceResolver,
        binder: Optional[VerticalContextBinder] = None,
    ) -> None:
        # Referencias de solo lectura: el consumidor no guarda resultados.
        self._resolver = resolver
        # El binder puede inyectarse en pruebas; la coherencia se
        # revalida aqui igual, venga de donde venga el VerticalContext.
        self._binder = binder if binder is not None else VerticalContextBinder()

    def consume(
        self,
        identity: IdentityContext | None,
        specialty: Optional[str] = None,
    ) -> CoreContext:
        """Devuelve CoreContext o ConsumerRejected con codigo estable."""
        if (
            identity is None
            or not identity.is_usable()
            or not identity.entity_id.strip()
            or identity.entity_id != identity.entity_id.strip()
        ):
            raise ConsumerRejected(REJECT_INVALID_IDENTITY)

        workspace_context = self._resolve_workspace(identity)
        vertical_context = self._check_coherence(
            identity,
            workspace_context,
            self._bind(identity, workspace_context, specialty),
        )
        return self._build(identity, vertical_context)

    def _resolve_workspace(self, identity: IdentityContext) -> WorkspaceContext:
        """Alcance declarado del Workspace. Fallo = rechazo estable."""
        try:
            workspace_context = self._resolver.resolve_by_entity(identity.entity_id)
        except ResolverRejected as exc:
            raise ConsumerRejected(exc.reason) from exc
        if workspace_context.entity_id != identity.entity_id:
            raise ConsumerRejected(REJECT_INCOHERENT_CONTEXT)
        if workspace_context.is_empty():
            raise ConsumerRejected(REJECT_MISSING_WORKSPACE)
        return workspace_context

    def _bind(
        self,
        identity: IdentityContext,
        workspace_context: WorkspaceContext,
        specialty: Optional[str],
    ) -> object:
        """Pide el VerticalContext al Binder. Binder que rechaza = rechazo."""
        try:
            return self._binder.bind(
                identity, workspace_context, self._resolver, specialty=specialty
            )
        except BinderRejected as exc:
            raise ConsumerRejected(exc.reason) from exc

    def _check_coherence(
        self,
        identity: IdentityContext,
        workspace_context: WorkspaceContext,
        vertical_context: object,
    ) -> VerticalContext:
        """Coherencia identity + alcance + vertical. Cualquier duda: no."""
        if not isinstance(vertical_context, VerticalContext):
            raise ConsumerRejected(REJECT_INCOMPLETE_CONTEXT)
        if not vertical_context.is_usable():
            raise ConsumerRejected(REJECT_INCOMPLETE_CONTEXT)
        if (
            not vertical_context.workspace_id.strip()
            or not vertical_context.tenant_id.strip()
            or not vertical_context.destination.strip()
        ):
            raise ConsumerRejected(REJECT_INCOMPLETE_CONTEXT)
        if vertical_context.vertical not in KNOWN_CONTEXT_VERTICALS:
            raise ConsumerRejected(REJECT_INVALID_VERTICAL)
        if vertical_context.destination not in KNOWN_DESTINATIONS:
            raise ConsumerRejected(REJECT_INVALID_VERTICAL)
        spec = vertical_context.specialty
        if spec is not None and spec not in KNOWN_CONTEXT_SPECIALTIES:
            raise ConsumerRejected(REJECT_INVALID_VERTICAL)
        if vertical_context.entity_id != identity.entity_id:
            raise ConsumerRejected(REJECT_INCOHERENT_CONTEXT)
        if vertical_context.workspace_id not in workspace_context.workspace_ids:
            raise ConsumerRejected(REJECT_INCOHERENT_CONTEXT)
        if vertical_context.tenant_id not in workspace_context.tenant_ids:
            raise ConsumerRejected(REJECT_INCOHERENT_CONTEXT)
        return vertical_context

    def _build(
        self, identity: IdentityContext, vertical_context: VerticalContext
    ) -> CoreContext:
        """Compone el CoreContext. Forma invalida = rechazo estable."""
        try:
            return CoreContext(
                identity=identity,
                workspace=vertical_context.workspace_id,
                tenant=vertical_context.tenant_id,
                vertical=vertical_context.vertical,
                specialty=vertical_context.specialty,
                destination=vertical_context.destination,
                status=vertical_context.status,
            )
        except ValidationError as exc:
            raise ConsumerRejected(REJECT_INCOMPLETE_CONTEXT) from exc


__all__ = [
    "REJECT_INVALID_IDENTITY",
    "REJECT_MISSING_WORKSPACE",
    "REJECT_INCOMPLETE_CONTEXT",
    "REJECT_INCOHERENT_CONTEXT",
    "REJECT_INVALID_VERTICAL",
    "ConsumerRejected",
    "CoreContextConsumer",
]


# -- Constantes de separacion arquitectonica -----------------------------

CORE_AUTHORIZATION_RUNTIME_TYPES = [
    "CoreContextConsumer",
    "ConsumerRejected",
    "REJECT_INVALID_IDENTITY",
    "REJECT_MISSING_WORKSPACE",
    "REJECT_INCOMPLETE_CONTEXT",
    "REJECT_INCOHERENT_CONTEXT",
    "REJECT_INVALID_VERTICAL",
]

SYSTEM_AUTHORIZATION_RUNTIME_TYPES = [
    "workspace_consumer",
    "tenant_consumer",
    "organization_consumer",
    "consumer_consumer",
]

VERTICAL_AUTHORIZATION_RUNTIME_TYPES = [
    "legal_consumer",
    "medical_consumer",
    "business_consumer",
    "one_consumer",
]

__all__ = [
    "REJECT_INVALID_IDENTITY",
    "REJECT_MISSING_WORKSPACE",
    "REJECT_INCOMPLETE_CONTEXT",
    "REJECT_INCOHERENT_CONTEXT",
    "REJECT_INVALID_VERTICAL",
    "ConsumerRejected",
    "CoreContextConsumer",
    "CORE_AUTHORIZATION_RUNTIME_TYPES",
    "SYSTEM_AUTHORIZATION_RUNTIME_TYPES",
    "VERTICAL_AUTHORIZATION_RUNTIME_TYPES",
]
