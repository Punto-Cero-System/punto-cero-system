"""Process-local public-key registry for Runtime grant verification."""
from __future__ import annotations

from dataclasses import dataclass, replace
from datetime import datetime, timezone
from threading import RLock
from typing import Literal, Optional

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey


KeyStatus = Literal["active", "retired", "revoked"]


@dataclass(frozen=True)
class KeyRecord:
    key_id: str
    version: str
    algorithm: str
    public_key_pem: str
    status: KeyStatus
    valid_from: str
    valid_until: Optional[str]
    public_key: Ed25519PublicKey


class KeyRegistry:
    """Explicit in-memory key records; rotation is controlled by callers."""

    def __init__(self) -> None:
        self._records: dict[tuple[str, str], KeyRecord] = {}
        self._lock = RLock()

    def register_key(
        self,
        key_id: str,
        version: str,
        algorithm: str,
        public_key_pem: str,
        valid_from: str,
        valid_until: Optional[str] = None,
        status: KeyStatus = "active",
    ) -> None:
        if not all(isinstance(item, str) and item.strip() for item in (
            key_id, version, algorithm, public_key_pem, valid_from
        )):
            raise ValueError("Key id, version, algorithm, public key, and valid_from are required")
        if algorithm != "Ed25519":
            raise ValueError("Only Ed25519 keys are supported")
        if status not in ("active", "retired", "revoked"):
            raise ValueError("Invalid key status")
        start = self._parse_time(valid_from)
        end = self._parse_time(valid_until) if valid_until else None
        if start is None or (valid_until and end is None):
            raise ValueError("Key validity dates must be timezone-aware ISO timestamps")
        if end is not None and end <= start:
            raise ValueError("Key validity interval is empty")
        try:
            public_key = serialization.load_pem_public_key(public_key_pem.encode("ascii"))
        except Exception as exc:
            raise ValueError("Public key PEM is invalid") from exc
        if not isinstance(public_key, Ed25519PublicKey):
            raise ValueError("Public key must be Ed25519")

        record = KeyRecord(
            key_id=key_id,
            version=version,
            algorithm=algorithm,
            public_key_pem=public_key_pem,
            status=status,
            valid_from=valid_from,
            valid_until=valid_until,
            public_key=public_key,
        )
        index = (key_id, version)
        with self._lock:
            if index in self._records:
                raise ValueError("Key id and version are already registered")
            if status == "active" and any(
                item.key_id == key_id and item.status == "active"
                for item in self._records.values()
            ):
                raise ValueError("Only one key version may be active for a key id")
            self._records[index] = record

    def lookup(self, key_id: str, version: str) -> Optional[KeyRecord]:
        with self._lock:
            return self._records.get((key_id, version))

    def find_by_key_id(self, key_id: str) -> tuple[KeyRecord, ...]:
        with self._lock:
            return tuple(sorted(
                (record for record in self._records.values() if record.key_id == key_id),
                key=lambda record: record.version,
            ))

    def versions_for(self, key_id: str) -> tuple[str, ...]:
        return tuple(record.version for record in self.find_by_key_id(key_id))

    def verification_key(
        self,
        key_id: str,
        version: str,
        now: Optional[datetime] = None,
    ) -> Optional[Ed25519PublicKey]:
        current = now or datetime.now(timezone.utc)
        record = self.lookup(key_id, version)
        if record is None or record.status == "revoked":
            return None
        start = self._parse_time(record.valid_from)
        end = self._parse_time(record.valid_until) if record.valid_until else None
        if start is None or current < start or (end is not None and current >= end):
            return None
        return record.public_key

    def set_status(self, key_id: str, version: str, status: KeyStatus) -> None:
        if status not in ("active", "retired", "revoked"):
            raise ValueError("Invalid key status")
        index = (key_id, version)
        with self._lock:
            record = self._records.get(index)
            if record is None:
                raise KeyError("Key version was not found")
            if status == "active" and any(
                item.key_id == key_id and item.version != version and item.status == "active"
                for item in self._records.values()
            ):
                raise ValueError("Another key version is already active")
            self._records[index] = replace(record, status=status)

    @staticmethod
    def _parse_time(value: Optional[str]) -> Optional[datetime]:
        if value is None:
            return None
        try:
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except (AttributeError, ValueError):
            return None
        if parsed.tzinfo is None or parsed.utcoffset() is None:
            return None
        return parsed
