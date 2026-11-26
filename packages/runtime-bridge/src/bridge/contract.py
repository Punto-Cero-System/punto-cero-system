"""Neutral transport contract between the Runtime client and System Runtime."""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Callable, Dict, Optional, Protocol


CORE_RUNTIME_BRIDGE_TYPES = [
    "BridgeRequest",
    "BridgeResponse",
    "BridgeHealth",
    "RuntimeBridge",
]

SYSTEM_RUNTIME_BRIDGE_TYPES = [
    "workspace_bridge",
    "tenant_bridge",
    "organization_bridge",
    "consumer_bridge",
]

VERTICAL_RUNTIME_BRIDGE_TYPES = [
    "legal_bridge",
    "medical_bridge",
    "business_bridge",
    "one_bridge",
]


@dataclass(frozen=True)
class BridgeRequest:
    """Opaque request transport; Bridge does not inspect the grant or payload."""

    contract_version: str
    request_id: str
    execution_reference: str
    payload: Dict[str, Any] = field(default_factory=dict)
    consumer_id: Optional[str] = None
    consumer_type: Optional[str] = None
    identity_reference: Optional[str] = None
    organization_reference: Optional[str] = None
    workspace_reference: Optional[str] = None
    capability_reference: Optional[str] = None
    action: Optional[str] = None
    timestamp: Optional[str] = None
    execution_grant: Optional[Dict[str, Any]] = None


@dataclass(frozen=True)
class BridgeResponse:
    """Transport response; execution meaning is supplied by the downstream Runtime."""

    contract_version: str
    success: bool
    execution_reference: str
    execution_state: str
    error: Optional[str] = None


@dataclass(frozen=True)
class BridgeHealth:
    status: str
    version: str


BridgeHandler = Callable[[BridgeRequest], BridgeResponse]


class RuntimeBridge(Protocol):
    def execute(self, request: BridgeRequest) -> BridgeResponse:
        """Forward an opaque request to the configured downstream handler."""
        ...

    def health(self) -> BridgeHealth:
        ...

    def version(self) -> str:
        ...


__all__ = [
    "BridgeRequest",
    "BridgeResponse",
    "BridgeHealth",
    "BridgeHandler",
    "RuntimeBridge",
    "CORE_RUNTIME_BRIDGE_TYPES",
    "SYSTEM_RUNTIME_BRIDGE_TYPES",
    "VERTICAL_RUNTIME_BRIDGE_TYPES",
]