"""Bridge Response model — Punto Cero System (BLOQUE 9B.1)."""
from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field


CONTRACT_VERSION = "1.0.0"


class BridgeResponse(BaseModel):
    """Respuesta transportada por el puente (validada)."""

    contract_version: str = CONTRACT_VERSION
    success: bool = False
    execution_reference: str = Field(..., min_length=1)
    execution_state: str = Field(..., min_length=1)
    error: Optional[str] = None


__all__ = ["BridgeResponse", "CONTRACT_VERSION"]
