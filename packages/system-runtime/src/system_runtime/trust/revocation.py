"""Local grant-revocation index populated through a Core-controlled boundary."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from threading import RLock
from typing import Optional


@dataclass(frozen=True)
class GrantRevocation:
    grant_id: str
    reason_code: str
    issued_at: str


class GrantRevocationRegistry:
    """In-memory revocation state; not durable and not a policy engine."""

    def __init__(self) -> None:
        self._records: dict[str, GrantRevocation] = {}
        self._lock = RLock()

    def register(self, grant_id: str, reason_code: str, issued_at: Optional[str] = None) -> GrantRevocation:
        if not grant_id.strip() or not reason_code.strip():
            raise ValueError("grant_id and reason_code are required")
        timestamp = issued_at or datetime.now(timezone.utc).isoformat()
        try:
            parsed = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
        except ValueError as exc:
            raise ValueError("issued_at must be an ISO timestamp") from exc
        if parsed.tzinfo is None or parsed.utcoffset() is None:
            raise ValueError("issued_at must include a timezone")
        record = GrantRevocation(grant_id, reason_code, timestamp)
        with self._lock:
            existing = self._records.get(grant_id)
            if existing is not None:
                return existing
            self._records[grant_id] = record
        return record

    def get(self, grant_id: str) -> Optional[GrantRevocation]:
        with self._lock:
            return self._records.get(grant_id)

    def is_revoked(self, grant_id: str) -> bool:
        return self.get(grant_id) is not None
