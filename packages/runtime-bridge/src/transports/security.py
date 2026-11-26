"""Transport Security — Punto Cero System (BLOQUE 9B.4)."""
from __future__ import annotations

from typing import Dict, Optional

CONTRACT_VERSION = "1.0.0"
REQUIRED_HEADERS = ("X-Contract-Version",)


def validate_headers(headers: Dict[str, str]) -> bool:
    """Valida headers requeridos (fundacion)."""
    for h in REQUIRED_HEADERS:
        if h not in headers or not str(headers.get(h, "")).strip():
            return False
    return True


def validate_contract_version(version: Optional[str], expected: str = CONTRACT_VERSION) -> bool:
    """Valida version de contrato."""
    if version is None:
        return False
    return str(version).strip() == expected


def validate_tls_config(tls_enabled: bool, certificate_path: str) -> bool:
    """Valida configuracion TLS (fundacion)."""
    if not tls_enabled:
        return True
    if not certificate_path or not certificate_path.strip():
        return False
    return True


__all__ = [
    "CONTRACT_VERSION",
    "REQUIRED_HEADERS",
    "validate_headers",
    "validate_contract_version",
    "validate_tls_config",
]
