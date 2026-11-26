"""Rate Limiting — Punto Cero System (BLOQUE 9B.4)."""
from __future__ import annotations

import time
from typing import Dict, Optional


CONTRACT_VERSION = "1.0.0"
DEFAULT_LIMIT = 100.0
DEFAULT_BURST = 200


class RateLimiter:
    """Rate limiter neutral (token bucket simplificado)."""

    def __init__(self, rate: float = DEFAULT_LIMIT, burst: int = DEFAULT_BURST) -> None:
        self._rate = rate
        self._burst = burst
        self._tokens = float(burst)
        self._last = time.monotonic()
        self._lock = False

    def allow(self, key: str = "default") -> bool:
        """Retorna True si la request esta permitida."""
        now = time.monotonic()
        elapsed = now - self._last
        self._last = now
        self._tokens = min(self._burst, self._tokens + elapsed * self._rate)
        if self._tokens >= 1.0:
            self._tokens -= 1.0
            return True
        return False

    def reset(self) -> None:
        self._tokens = float(self._burst)
        self._last = time.monotonic()


__all__ = ["RateLimiter", "CONTRACT_VERSION", "DEFAULT_LIMIT", "DEFAULT_BURST"]
