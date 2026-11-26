"""RFC 8785-style canonical JSON and SHA-256 grant payload hashing."""
from __future__ import annotations

import hashlib
import math
import json
from dataclasses import dataclass
from typing import Any, Mapping


_SAFE_INTEGER = 9007199254740991


class CanonicalPayloadError(ValueError):
    """Input cannot be represented by the grant canonicalization profile."""


def _string(value: str) -> str:
    try:
        value.encode("utf-8", errors="strict")
    except UnicodeEncodeError as exc:
        raise CanonicalPayloadError("Unpaired Unicode surrogate is not permitted") from exc
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def _number(value: int | float) -> str:
    if isinstance(value, bool):
        raise CanonicalPayloadError("Boolean must not be serialized as a number")
    if isinstance(value, int):
        if abs(value) <= _SAFE_INTEGER:
            return str(value)
        try:
            return _number(float(value))
        except OverflowError as exc:
            raise CanonicalPayloadError("Integer is outside the IEEE 754 range") from exc
    if not math.isfinite(value):
        raise CanonicalPayloadError("Non-finite JSON numbers are not permitted")
    if value == 0:
        return "0"

    negative = value < 0
    raw = repr(abs(value)).lower()
    if "e" in raw:
        mantissa, exponent_text = raw.split("e", 1)
        exponent = int(exponent_text)
    else:
        mantissa, exponent = raw, 0

    if "." in mantissa:
        integer_part, fraction_part = mantissa.split(".", 1)
        decimal_position = len(integer_part) + exponent
        digits = integer_part + fraction_part
    else:
        decimal_position = len(mantissa) + exponent
        digits = mantissa

    leading = len(digits) - len(digits.lstrip("0"))
    digits = digits[leading:]
    decimal_position -= leading
    digits = digits.rstrip("0") or "0"
    sign = "-" if negative else ""

    magnitude = abs(value)
    if 1e-6 <= magnitude < 1e21:
        if decimal_position <= 0:
            return sign + "0." + ("0" * -decimal_position) + digits
        if decimal_position >= len(digits):
            return sign + digits + ("0" * (decimal_position - len(digits)))
        return sign + digits[:decimal_position] + "." + digits[decimal_position:]

    scientific_exponent = decimal_position - 1
    significand = digits[0]
    if len(digits) > 1:
        significand += "." + digits[1:]
    exponent_sign = "+" if scientific_exponent >= 0 else ""
    return sign + significand + "e" + exponent_sign + str(scientific_exponent)


def _encode(value: Any) -> str:
    if value is None:
        return "null"
    if value is True:
        return "true"
    if value is False:
        return "false"
    if isinstance(value, str):
        return _string(value)
    if isinstance(value, (int, float)):
        return _number(value)
    if isinstance(value, list):
        return "[" + ",".join(_encode(item) for item in value) + "]"
    if isinstance(value, Mapping):
        keys = list(value.keys())
        if any(not isinstance(key, str) for key in keys):
            raise CanonicalPayloadError("JSON object property names must be strings")
        keys.sort(key=lambda key: key.encode("utf-16-be"))
        return "{" + ",".join(
            _string(key) + ":" + _encode(value[key]) for key in keys
        ) + "}"
    raise CanonicalPayloadError("Value is outside the supported JSON data model")


@dataclass(frozen=True)
class PayloadHash:
    canonical_payload: str
    payload_hash: str


class PayloadHashService:
    def canonicalize(self, value: Any) -> str:
        return _encode(value)

    def hash(self, value: Any) -> PayloadHash:
        canonical = self.canonicalize(value)
        digest = hashlib.sha256(canonical.encode("utf-8", errors="strict")).hexdigest()
        return PayloadHash(canonical_payload=canonical, payload_hash="sha256:" + digest)

    def matches(self, unsigned_grant: Mapping[str, Any], payload_hash: str) -> bool:
        return self.hash(unsigned_grant).payload_hash == payload_hash

