"""Tests for runtime-contracts Python models."""
import sys
sys.path.insert(0, "python")

import pytest

from models import (
    CONTRACT_VERSION,
    RuntimeAudit,
    RuntimeAuthorization,
    RuntimeCapability,
    RuntimeContext,
    RuntimeExecution,
    RuntimeIdentity,
    RuntimeNotification,
    RuntimeRequest,
    RuntimeResponse,
)


def test_runtime_request_valid():
    r = RuntimeRequest(
        request_id="r1",
        consumer_id="c1",
        consumer_type="legal",
        identity_reference="id1",
        capability_reference="cap1",
        action="read",
        timestamp="2026-01-01T00:00:00Z",
    )
    assert r.contract_version == CONTRACT_VERSION
    assert r.request_id == "r1"
    assert r.payload == {}


def test_runtime_request_missing_required():
    with pytest.raises(Exception):
        RuntimeRequest(consumer_id="c1")  # type: ignore[call-arg]


def test_runtime_response_valid():
    r = RuntimeResponse(execution_id="e1", execution_state="completed")
    assert r.contract_version == CONTRACT_VERSION
    assert r.success is False
    assert r.identity is None


def test_runtime_response_with_nested():
    r = RuntimeResponse(
        execution_id="e1",
        execution_state="completed",
        identity=RuntimeIdentity(identity_reference="id1"),
        authorization=RuntimeAuthorization(decision="ALLOW"),
    )
    assert r.identity is not None
    assert r.authorization is not None
    assert r.authorization.decision.value == "ALLOW"


def test_runtime_identity_defaults():
    i = RuntimeIdentity(identity_reference="id1")
    assert i.identity_state.value == "unknown"
    assert i.verified is False
    assert i.contract_version == CONTRACT_VERSION


def test_runtime_context():
    c = RuntimeContext(tenant="t1", workspace="w1", organization="o1", vertical="legal", environment="prod")
    assert c.contract_version == CONTRACT_VERSION
    assert c.vertical == "legal"


def test_runtime_authorization_defaults():
    a = RuntimeAuthorization()
    assert a.decision.value == "UNKNOWN"
    assert a.scopes == []
    assert a.roles == []
    assert a.enforced is False


def test_runtime_capability():
    c = RuntimeCapability(capability_reference="cap1")
    assert c.state.value == "unknown"
    assert c.allowed is False


def test_runtime_audit():
    a = RuntimeAudit(event_reference="ev1", state="recorded")
    assert a.evidence is None


def test_runtime_notification():
    n = RuntimeNotification(notification_reference="n1", state="sent")
    assert n.state == "sent"


def test_runtime_execution():
    e = RuntimeExecution(execution_reference="ex1", stage="received", status="success")
    assert e.contract_version == CONTRACT_VERSION


def test_contract_version_present_in_all():
    models = [
        RuntimeIdentity(identity_reference="x"),
        RuntimeContext(tenant="t", workspace="w", organization="o", vertical="v", environment="e"),
        RuntimeAuthorization(),
        RuntimeCapability(capability_reference="c"),
        RuntimeAudit(event_reference="e", state="s"),
        RuntimeNotification(notification_reference="n", state="s"),
        RuntimeExecution(execution_reference="x", stage="received", status="success"),
        RuntimeRequest(request_id="r", consumer_id="c", identity_reference="i", capability_reference="cap", action="a", timestamp="t"),
        RuntimeResponse(execution_id="e", execution_state="s"),
    ]
    for m in models:
        assert m.contract_version == CONTRACT_VERSION
