"""HTTP Transport Configuration — Punto Cero System (BLOQUE 9B.3)."""
from __future__ import annotations

from dataclasses import dataclass


CONTRACT_VERSION = "1.0.0"
API_VERSION = "v1"
DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 0
DEFAULT_TIMEOUT = 30.0
MAX_PAYLOAD_BYTES = 1024 * 1024  # 1 MB


@dataclass(frozen=True)
class HttpTransportConfig:
    """Configuracion del transporte HTTP (fundacion)."""

    host: str = DEFAULT_HOST
    port: int = DEFAULT_PORT
    timeout: float = DEFAULT_TIMEOUT
    api_version: str = API_VERSION
    max_payload_bytes: int = MAX_PAYLOAD_BYTES
    contract_version: str = CONTRACT_VERSION


__all__ = [
    "CONTRACT_VERSION",
    "API_VERSION",
    "DEFAULT_HOST",
    "DEFAULT_PORT",
    "DEFAULT_TIMEOUT",
    "MAX_PAYLOAD_BYTES",
    "HttpTransportConfig",
]
