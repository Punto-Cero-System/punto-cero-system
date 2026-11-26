"""IPC Transport — Punto Cero System (BLOQUE 9B.1).

Transporte IPC (in-process) para desarrollo y tests.
Solo biblioteca estandar. Sin logica de negocio. Sin verticales.
"""
from __future__ import annotations

try:
    from ..bridge.contract import BridgeRequest, BridgeResponse, RuntimeBridge
except ImportError:  # pragma: no cover
    try:
        from bridge.contract import BridgeRequest, BridgeResponse, RuntimeBridge  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        from runtime_bridge.bridge.contract import BridgeRequest, BridgeResponse, RuntimeBridge  # type: ignore[no-redef]


CONTRACT_VERSION = "1.0.0"


class IPCTransport:
    """Transporte IPC in-process (dev/test). Fail-closed."""

    def __init__(self, bridge: RuntimeBridge) -> None:
        self._bridge = bridge

    def send(self, request: BridgeRequest) -> BridgeResponse:
        try:
            return self._bridge.execute(request)
        except Exception:
            return BridgeResponse(
                contract_version=request.contract_version,
                success=False,
                execution_reference=request.execution_reference,
                execution_state="error",
                error="ipc transport failed",
            )

    def health(self):
        return self._bridge.health()

    def version(self) -> str:
        return self._bridge.version()


__all__ = ["IPCTransport", "CONTRACT_VERSION"]
