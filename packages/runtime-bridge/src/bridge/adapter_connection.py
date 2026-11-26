"""Adapter Connection — Punto Cero System (BLOQUE 9B.3).

Interfaz neutral entre Runtime Bridge y Universal Consumer Adapter.
Independiente de TypeScript, de consumidores y de verticales.
"""
from __future__ import annotations

from typing import Any, Optional

try:
    from .contract import BridgeRequest, BridgeResponse, RuntimeBridge
except ImportError:  # pragma: no cover
    try:
        from bridge.contract import BridgeRequest, BridgeResponse, RuntimeBridge  # type: ignore[no-redef]
    except ImportError:  # pragma: no cover
        from runtime_bridge.bridge.contract import BridgeRequest, BridgeResponse, RuntimeBridge  # type: ignore[no-redef]


CONTRACT_VERSION = "1.0.0"


class AdapterConnection:
    """Conexion neutral entre bridge y adapter (fundacion)."""

    def __init__(self, bridge: RuntimeBridge) -> None:
        self._bridge = bridge

    def send(self, request: BridgeRequest) -> BridgeResponse:
        """Envia una solicitud al bridge (fail-closed)."""
        try:
            return self._bridge.execute(request)
        except Exception:
            return BridgeResponse(
                contract_version=request.contract_version,
                success=False,
                execution_reference=request.execution_reference,
                execution_state="error",
                error="adapter connection failed",
            )

    def health(self):
        return self._bridge.health()

    def version(self) -> str:
        return self._bridge.version()


__all__ = ["AdapterConnection", "CONTRACT_VERSION"]
