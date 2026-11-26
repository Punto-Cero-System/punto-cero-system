"""Runtime Bridge implementation — Punto Cero System (BLOQUE 9B.1).

Implementacion de la interfaz RuntimeBridge con handler inyectable.
Solo biblioteca estandar. Sin logica de negocio. Sin verticales.
"""
from __future__ import annotations

from .contract import (
    BridgeHandler,
    BridgeHealth,
    BridgeRequest,
    BridgeResponse,
    RuntimeBridge,
)

CONTRACT_VERSION = "1.0.0"


class RuntimeBridgeImpl:
    """Implementacion del puente con handler inyectable (fail-closed)."""

    def __init__(self, handler: BridgeHandler) -> None:
        self._handler = handler

    def execute(self, request: BridgeRequest) -> BridgeResponse:
        try:
            return self._handler(request)
        except Exception:
            return BridgeResponse(
                contract_version=request.contract_version,
                success=False,
                execution_reference=request.execution_reference,
                execution_state="error",
                error="bridge execution failed",
            )

    def health(self) -> BridgeHealth:
        return BridgeHealth(status="ok", version=CONTRACT_VERSION)

    def version(self) -> str:
        return CONTRACT_VERSION


__all__ = ["RuntimeBridgeImpl", "CONTRACT_VERSION"]
