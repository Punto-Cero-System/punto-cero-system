"""Single-process, in-memory anti-replay window for verified grants."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from threading import RLock
from typing import Callable, Optional


class GrantReplayProtection:
    def __init__(
        self,
        max_grant_lifetime_seconds: int,
        clock_skew_seconds: int = 0,
        clock: Callable[[], datetime] = lambda: datetime.now(timezone.utc),
    ) -> None:
        if max_grant_lifetime_seconds <= 0 or clock_skew_seconds < 0:
            raise ValueError("Replay lifetime must be positive and skew non-negative")
        self._max_lifetime = timedelta(seconds=max_grant_lifetime_seconds)
        self._clock_skew = timedelta(seconds=clock_skew_seconds)
        self._clock = clock
        self._seen: dict[str, datetime] = {}
        self._lock = RLock()

    def check_window(
        self,
        issued_at: datetime,
        expires_at: datetime,
    ) -> tuple[bool, Optional[str]]:
        if expires_at <= issued_at or expires_at - issued_at > self._max_lifetime:
            return False, "grant_lifetime_outside_replay_window"
        try:
            now = self._clock()
        except Exception:
            return False, "replay_clock_unavailable"
        if (
            now.tzinfo is None
            or issued_at.tzinfo is None
            or expires_at.tzinfo is None
        ):
            return False, "replay_time_invalid"
        if issued_at > now + self._clock_skew:
            return False, "grant_not_yet_valid"
        if now - self._clock_skew >= expires_at:
            return False, "grant_expired"
        return True, None

    def accepts_issued_at(self, issued_at: datetime) -> bool:
        try:
            now = self._clock()
        except Exception:
            return False
        return (
            now.tzinfo is not None
            and issued_at.tzinfo is not None
            and issued_at <= now + self._clock_skew
        )

    def consume(
        self,
        grant_id: str,
        nonce: str,
        issued_at: datetime,
        expires_at: datetime,
    ) -> tuple[bool, Optional[str]]:
        if not grant_id or not nonce:
            return False, "replay_binding_missing"
        window_valid, window_reason = self.check_window(issued_at, expires_at)
        if not window_valid:
            return False, window_reason
        try:
            now = self._clock()
        except Exception:
            return False, "replay_clock_unavailable"

        cutoff = now - self._clock_skew
        with self._lock:
            self._seen = {
                token: expiration
                for token, expiration in self._seen.items()
                if expiration > cutoff
            }
            grant_key = "grant:" + grant_id
            nonce_key = "nonce:" + nonce
            if grant_key in self._seen or nonce_key in self._seen:
                return False, "grant_replay_detected"
            retained_until = expires_at + self._clock_skew
            self._seen[grant_key] = retained_until
            self._seen[nonce_key] = retained_until
        return True, None
