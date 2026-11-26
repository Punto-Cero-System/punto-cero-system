"""Observability — Punto Cero System (BLOQUE 9B.4)."""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Dict, Optional


CONTRACT_VERSION = "1.0.0"


@dataclass
class TransportEvent:
    """Evento de observabilidad del transporte."""

    request_id: str
    execution_reference: str
    contract_version: str = CONTRACT_VERSION
    timestamp: str = ""
    transport_status: str = ""
    metadata: Dict[str, Any] = field(default_factory=dict)


def build_event(
    request_id: str,
    execution_reference: str,
    transport_status: str,
    timestamp: str = "",
    metadata: Optional[Dict[str, Any]] = None,
) -> TransportEvent:
    """Construye un evento de observabilidad (sin datos personales)."""
    return TransportEvent(
        request_id=request_id,
        execution_reference=execution_reference,
        contract_version=CONTRACT_VERSION,
        timestamp=timestamp,
        transport_status=transport_status,
        metadata=metadata or {},
    )


__all__ = ["TransportEvent", "build_event", "CONTRACT_VERSION"]
