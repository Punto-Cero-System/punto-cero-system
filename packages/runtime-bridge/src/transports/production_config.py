"""Production Transport Configuration — Punto Cero System (BLOQUE 9B.4)."""
from __future__ import annotations

from dataclasses import dataclass


CONTRACT_VERSION = "1.0.0"
DEFAULT_HOST = "0.0.0.0"
DEFAULT_PORT = 8080
DEFAULT_TIMEOUT = 30.0
MAX_PAYLOAD_BYTES = 1024 * 1024  # 1 MB
RATE_LIMIT_RPS = 100.0
RATE_LIMIT_BURST = 200


@dataclass(frozen=True)
class ProductionTransportConfig:
    """Configuracion de transporte HTTP para produccion (fundacion)."""

    host: str = DEFAULT_HOST
    port: int = DEFAULT_PORT
    timeout: float = DEFAULT_TIMEOUT
    max_payload_bytes: int = MAX_PAYLOAD_BYTES
    rate_limit_rps: float = RATE_LIMIT_RPS
    rate_limit_burst: int = RATE_LIMIT_BURST
    contract_version: str = CONTRACT_VERSION
    tls_enabled: bool = False
    certificate_path: str = ""
    environment: str = "production"

    def validate_tls(self) -> bool:
        """Valida configuracion TLS (fundacion)."""
        if not self.tls_enabled:
            return True
        if not self.certificate_path or not self.certificate_path.strip():
            return False
        return True


__all__ = [
    "CONTRACT_VERSION",
    "DEFAULT_HOST",
    "DEFAULT_PORT",
    "DEFAULT_TIMEOUT",
    "MAX_PAYLOAD_BYTES",
    "RATE_LIMIT_RPS",
    "RATE_LIMIT_BURST",
    "ProductionTransportConfig",
]
