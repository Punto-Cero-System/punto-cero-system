"""
Identity Bridge Service — Punto Cero System (FASE 8.3).

Resuelve o crea la identidad tecnica System a partir de un usuario One.

Que hace:
    One user (one_user_id / entity_id) -> system_identities persistente
    -> core_subject_id estable (formato idcore_*)

Que NO hace:
    - NO autoriza
    - NO cambia login ni JWT
    - NO mueve usuarios
    - NO escribe en `users`
    - NO activa Identity Core / contratos OMEGA
"""
from __future__ import annotations

import inspect
from typing import Any, Dict, Optional

try:
    from models.system_identity import SOURCE_PUNTO_CERO_ONE
except ImportError:  # pragma: no cover
    try:
        from backend.models.system_identity import SOURCE_PUNTO_CERO_ONE  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        SOURCE_PUNTO_CERO_ONE = 'punto_cero_one'



async def _call(method: Any, *args: Any, **kwargs: Any) -> Any:
    result = method(*args, **kwargs)
    if inspect.isawaitable(result):
        return await result
    return result


class IdentityBridgeService:
    """get-or-create idempotente de identidad puente."""

    def __init__(self, repository: Any) -> None:
        self._repo = repository

    async def resolve_or_create(
        self,
        *,
        one_user_id: str,
        entity_id: Optional[str] = None,
        source_system: str = SOURCE_PUNTO_CERO_ONE,
    ) -> Dict[str, Any]:
        one_id = str(one_user_id or "").strip()
        if not one_id:
            raise ValueError("one_user_id vacio")
        entity = str(entity_id or one_id).strip()
        source = str(source_system or SOURCE_PUNTO_CERO_ONE).strip()

        pair = await _call(
            self._repo.get_or_create,
            one_user_id=one_id,
            entity_id=entity,
            source_system=source,
        )
        doc, created = pair
        out = dict(doc)
        out["created"] = bool(created)
        # Alias estable para Security / contrato 8.2: mismo valor, no otro id.
        out["user_id_core"] = out.get("core_subject_id")
        return out

    async def get_by_one_user_id(self, one_user_id: str) -> Optional[Dict[str, Any]]:
        return await _call(self._repo.get_by_one_user_id, one_user_id)

    async def count(self) -> int:
        return int(await _call(self._repo.count))

# -- Constantes de separacion arquitectonica -----------------------------

CORE_IDENTITY_BRIDGE_TYPES = [
    "IdentityBridgeService",
    "resolve_or_create",
    "get_by_one_user_id",
    "count",
]

SYSTEM_IDENTITY_BRIDGE_TYPES = [
    "workspace_bridge",
    "tenant_bridge",
    "organization_bridge",
    "consumer_bridge",
]

VERTICAL_IDENTITY_BRIDGE_TYPES = [
    "legal_bridge",
    "medical_bridge",
    "business_bridge",
    "one_bridge",
]

__all__ = [
    "IdentityBridgeService",
    "CORE_IDENTITY_BRIDGE_TYPES",
    "SYSTEM_IDENTITY_BRIDGE_TYPES",
    "VERTICAL_IDENTITY_BRIDGE_TYPES",
]
