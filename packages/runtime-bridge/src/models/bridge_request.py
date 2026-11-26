"""Bridge Request model — Punto Cero System (BLOQUE 9B.1)."""
from __future__ import annotations

from typing import Any, Dict, Optional

from pydantic import BaseModel, Field


CONTRACT_VERSION = "1.0.0"


class BridgeRequest(BaseModel):
    """Solicitud transportada por el puente (validada)."""

    contract_version: str = CONTRACT_VERSION
    request_id: str = Field(..., min_length=1)
    execution_reference: str = Field(..., min_length=1)
    payload: Dict[str, Any] = Field(default_factory=dict)

    # Opaque passthrough fields; Bridge transports but does not interpret them.
    consumer_id: str = ""
    consumer_type: str = ""
    identity_reference: str = ""
    organization_reference: str = ""
    workspace_reference: str = ""
    capability_reference: str = ""
    action: str = ""
    timestamp: str = ""
    execution_grant: Optional[Dict[str, Any]] = None


__all__ = ["BridgeRequest", "CONTRACT_VERSION"]
