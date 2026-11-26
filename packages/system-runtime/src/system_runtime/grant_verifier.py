"""ExecutionGrant v4 verification and technical execution trust checks.

This verifier never evaluates authorization policy. It validates the Core-issued
signature, key status, grant/payload bindings, revocation, and single-use replay
state before an executor may be called.
"""
from __future__ import annotations

import base64
import hmac
from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Callable, Optional

from cryptography.exceptions import InvalidSignature

from system_runtime.trust.canonical_payload import CanonicalPayloadError, PayloadHashService
from system_runtime.trust.key_registry import KeyRegistry
from system_runtime.trust.replay_protection import GrantReplayProtection
from system_runtime.trust.revocation import GrantRevocationRegistry


@dataclass(frozen=True)
class GrantVerificationResult:
    valid: bool
    reason: Optional[str] = None
    structure_valid: bool = False
    signature_metadata_valid: bool = False
    payload_hash_valid: bool = False
    signature_verified: bool = False
    revocation_checked: bool = False
    replay_protected: bool = False


class GrantVerifier:
    """Cryptographically verifies grants; never produces an authorization decision."""

    def __init__(
        self,
        allowed_issuers: Iterable[str],
        audience: str,
        key_registry: Optional[KeyRegistry] = None,
        replay_protection: Optional[GrantReplayProtection] = None,
        revocation_registry: Optional[GrantRevocationRegistry] = None,
        clock: Callable[[], datetime] = lambda: datetime.now(timezone.utc),
        supported_versions: Iterable[str] = ("4",),
        allowed_algorithms: Iterable[str] = ("Ed25519",),
        payload_hash_service: Optional[PayloadHashService] = None,
    ) -> None:
        issuers = frozenset(
            item.strip() for item in allowed_issuers
            if isinstance(item, str) and item.strip()
        )
        versions = frozenset(
            item for item in supported_versions if isinstance(item, str) and item
        )
        algorithms = frozenset(
            item.strip() for item in allowed_algorithms
            if isinstance(item, str) and item.strip()
        )
        if not issuers:
            raise ValueError("At least one allowed issuer must be configured")
        if not isinstance(audience, str) or not audience.strip():
            raise ValueError("Runtime audience must be configured")
        if not versions or not algorithms:
            raise ValueError("Grant versions and signing algorithms must be configured")
        self._allowed_issuers = issuers
        self._audience = audience
        self._key_registry = key_registry
        self._replay_protection = replay_protection
        self._revocation_registry = revocation_registry
        self._clock = clock
        self._supported_versions = versions
        self._allowed_algorithms = algorithms
        self._payload_hash_service = payload_hash_service or PayloadHashService()

    def validate_structure(self, grant: Any, request: Any) -> GrantVerificationResult:
        if not isinstance(grant, Mapping):
            return self._invalid("execution_grant_missing_or_invalid")
        if not isinstance(request, Mapping):
            return self._invalid("runtime_request_missing_or_invalid")

        required = (
            "grant_id", "nonce", "request_id", "version", "issuer", "audience",
            "decision", "identity_reference", "organization_reference",
            "workspace_reference", "membership_reference", "consumer_reference",
            "capability_reference", "action", "license_reference",
            "entitlement_reference", "consumer_assignment_reference",
            "policy_reference", "payload_binding", "issued_at", "expires_at",
            "signature",
        )
        if any(key not in grant for key in required):
            return self._invalid("execution_grant_incomplete")
        string_fields = (
            "grant_id", "nonce", "request_id", "version", "issuer", "audience",
            "identity_reference", "organization_reference", "workspace_reference",
            "consumer_reference", "capability_reference", "action",
            "license_reference", "entitlement_reference",
            "consumer_assignment_reference", "policy_reference", "issued_at",
            "expires_at",
        )
        if any(
            not isinstance(grant.get(key), str) or not grant.get(key).strip()
            for key in string_fields
        ):
            return self._invalid("execution_grant_invalid_field")
        if grant.get("decision") != "ALLOW":
            return self._invalid("execution_grant_not_allowed")
        if grant.get("version") not in self._supported_versions:
            return self._invalid("execution_grant_version_unsupported")
        if grant.get("issuer") not in self._allowed_issuers:
            return self._invalid("execution_grant_issuer_not_allowed")
        if grant.get("audience") != self._audience:
            return self._invalid("execution_grant_audience_mismatch")

        memberships = grant.get("membership_reference")
        if not isinstance(memberships, Mapping) or any(
            not isinstance(memberships.get(key), str)
            or not memberships.get(key).strip()
            for key in (
                "organization_membership_reference",
                "workspace_membership_reference",
            )
        ):
            return self._invalid("execution_grant_membership_reference_invalid")

        issued_at = self._parse_time(grant.get("issued_at"))
        expires_at = self._parse_time(grant.get("expires_at"))
        try:
            now = self._clock()
        except Exception:
            return self._invalid("runtime_clock_unavailable")
        if (
            issued_at is None or expires_at is None or not isinstance(now, datetime)
            or now.tzinfo is None or now.utcoffset() is None
        ):
            return self._invalid("execution_grant_time_invalid")
        if issued_at > now:
            return self._invalid("execution_grant_not_yet_valid")
        if expires_at <= issued_at:
            return self._invalid("execution_grant_expiration_invalid")
        if self._replay_protection is not None:
            window_valid, window_reason = self._replay_protection.check_window(issued_at, expires_at)
            if not window_valid:
                return self._invalid(window_reason or "execution_grant_time_window_invalid")
        if now >= expires_at:
            return self._invalid("execution_grant_expired")

        request_consumer = request.get("consumer_reference")
        consumer_id = request.get("consumer_id")
        if request_consumer is not None and consumer_id is not None and request_consumer != consumer_id:
            return self._invalid("runtime_consumer_reference_conflict")
        if request_consumer is None:
            request_consumer = consumer_id
        bindings = (
            ("request_id", request.get("request_id")),
            ("consumer_reference", request_consumer),
            ("identity_reference", request.get("identity_reference")),
            ("organization_reference", request.get("organization_reference")),
            ("workspace_reference", request.get("workspace_reference")),
            ("capability_reference", request.get("capability_reference")),
            ("action", request.get("action")),
        )
        for grant_key, request_value in bindings:
            if not isinstance(request_value, str) or request_value != grant.get(grant_key):
                return self._invalid("execution_grant_request_binding_mismatch")

        payload = request.get("payload")
        payload_binding = grant.get("payload_binding")
        if not isinstance(payload, Mapping) or not isinstance(payload_binding, Mapping):
            return self._invalid("execution_grant_payload_binding_missing")
        if dict(payload_binding) != dict(payload):
            return self._invalid("execution_grant_payload_binding_mismatch")

        signature = grant.get("signature")
        if not isinstance(signature, Mapping):
            return self._invalid("execution_grant_signature_metadata_missing")
        signature_fields = ("algorithm", "key_id", "version", "payload_hash", "signature", "issued_at")
        if any(
            not isinstance(signature.get(key), str) or not signature.get(key).strip()
            for key in signature_fields
        ):
            return self._invalid("execution_grant_signature_metadata_invalid")
        if signature.get("algorithm") not in self._allowed_algorithms:
            return self._invalid("execution_grant_algorithm_not_allowed")
        signature_issued_at = self._parse_time(signature.get("issued_at"))
        if signature_issued_at is None:
            return self._invalid("execution_grant_signature_time_invalid")
        issued_at_accepted = (
            self._replay_protection.accepts_issued_at(signature_issued_at)
            if self._replay_protection is not None
            else signature_issued_at <= now
        )
        if signature_issued_at < issued_at or not issued_at_accepted or signature_issued_at >= expires_at:
            return self._invalid("execution_grant_signature_time_outside_grant")

        unsigned_grant = {key: value for key, value in grant.items() if key != "signature"}
        try:
            expected_hash = self._payload_hash_service.hash(unsigned_grant).payload_hash
        except (CanonicalPayloadError, TypeError, ValueError):
            return self._invalid("execution_grant_canonical_payload_invalid")
        actual_hash = signature.get("payload_hash")
        hash_valid = hmac.compare_digest(expected_hash, actual_hash)
        if not hash_valid:
            return GrantVerificationResult(
                valid=False,
                reason="execution_grant_payload_hash_mismatch",
                structure_valid=True,
                signature_metadata_valid=True,
                payload_hash_valid=False,
            )
        return GrantVerificationResult(
            valid=True,
            structure_valid=True,
            signature_metadata_valid=True,
            payload_hash_valid=True,
        )

    def verify(self, grant: Any, request: Any) -> GrantVerificationResult:
        structural = self.validate_structure(grant, request)
        if not structural.structure_valid or not structural.payload_hash_valid:
            return structural
        if self._key_registry is None:
            return self._fail("runtime_key_registry_unavailable", structure=True, hash_valid=True)
        if self._revocation_registry is None:
            return self._fail("runtime_revocation_registry_unavailable", structure=True, hash_valid=True)
        if self._replay_protection is None:
            return self._fail("runtime_replay_protection_unavailable", structure=True, hash_valid=True)

        signature_data = grant["signature"]
        try:
            public_key = self._key_registry.verification_key(
                signature_data["key_id"],
                signature_data["version"],
                self._clock(),
            )
        except Exception:
            return self._fail("runtime_key_registry_unavailable", structure=True, hash_valid=True)
        if public_key is None:
            return self._fail("execution_grant_key_unknown_expired_or_revoked", structure=True, hash_valid=True)

        try:
            raw_signature = self._decode_base64url(signature_data["signature"])
            unsigned_grant = {key: value for key, value in grant.items() if key != "signature"}
            canonical = self._payload_hash_service.canonicalize(unsigned_grant).encode("utf-8")
            public_key.verify(raw_signature, canonical)
        except InvalidSignature:
            return self._fail("execution_grant_signature_invalid", structure=True, hash_valid=True)
        except Exception:
            return self._fail("execution_grant_signature_encoding_invalid", structure=True, hash_valid=True)

        if self._revocation_registry.is_revoked(grant["grant_id"]):
            return GrantVerificationResult(
                valid=False,
                reason="execution_grant_revoked",
                structure_valid=True,
                signature_metadata_valid=True,
                payload_hash_valid=True,
                signature_verified=True,
                revocation_checked=True,
            )

        issued_at = self._parse_time(grant["issued_at"])
        expires_at = self._parse_time(grant["expires_at"])
        replay_ok, replay_reason = self._replay_protection.consume(
            grant["grant_id"],
            grant["nonce"],
            issued_at,
            expires_at,
        )
        if not replay_ok:
            return GrantVerificationResult(
                valid=False,
                reason=replay_reason or "execution_grant_replay_rejected",
                structure_valid=True,
                signature_metadata_valid=True,
                payload_hash_valid=True,
                signature_verified=True,
                revocation_checked=True,
            )
        return GrantVerificationResult(
            valid=True,
            structure_valid=True,
            signature_metadata_valid=True,
            payload_hash_valid=True,
            signature_verified=True,
            revocation_checked=True,
            replay_protected=True,
        )

    @staticmethod
    def _decode_base64url(value: str) -> bytes:
        if not value or any(character not in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_" for character in value):
            raise ValueError("Invalid base64url characters")
        decoded = base64.urlsafe_b64decode(value + ("=" * ((4 - len(value) % 4) % 4)))
        canonical = base64.urlsafe_b64encode(decoded).decode("ascii").rstrip("=")
        if canonical != value:
            raise ValueError("Non-canonical base64url")
        return decoded

    @staticmethod
    def _fail(
        reason: str,
        *,
        structure: bool = False,
        hash_valid: bool = False,
    ) -> GrantVerificationResult:
        return GrantVerificationResult(
            valid=False,
            reason=reason,
            structure_valid=structure,
            signature_metadata_valid=structure,
            payload_hash_valid=hash_valid,
        )

    @staticmethod
    def _invalid(reason: str) -> GrantVerificationResult:
        return GrantVerificationResult(valid=False, reason=reason)

    @staticmethod
    def _parse_time(value: Any) -> Optional[datetime]:
        if not isinstance(value, str) or not value.strip():
            return None
        try:
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            return None
        if parsed.tzinfo is None or parsed.utcoffset() is None:
            return None
        return parsed


