"""Bridge Errors — Punto Cero System (BLOQUE 9B.3)."""
from __future__ import annotations


CONTRACT_VERSION = "1.0.0"


class BridgeError(Exception):
    """Error base del puente."""

    def __init__(self, message: str, code: str = "BRIDGE_ERROR") -> None:
        super().__init__(message)
        self.message = message
        self.code = code


class BridgeValidationError(BridgeError):
    """Error de validacion de payload/version."""

    def __init__(self, message: str) -> None:
        super().__init__(message, code="BRIDGE_VALIDATION_ERROR")


class BridgeExecutionError(BridgeError):
    """Error de ejecucion del bridge."""

    def __init__(self, message: str) -> None:
        super().__init__(message, code="BRIDGE_EXECUTION_ERROR")


class BridgeUnavailableError(BridgeError):
    """Bridge no disponible."""

    def __init__(self, message: str) -> None:
        super().__init__(message, code="BRIDGE_UNAVAILABLE_ERROR")


__all__ = [
    "BridgeError",
    "BridgeValidationError",
    "BridgeExecutionError",
    "BridgeUnavailableError",
    "CONTRACT_VERSION",
]
