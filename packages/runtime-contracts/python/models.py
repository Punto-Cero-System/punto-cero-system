"""Runtime Contracts — Shared neutral contract layer (BLOQUE 9A.2).

Modelos Pydantic neutrales compartidos entre System Runtime (Python) y
Universal Consumer Adapter (TypeScript). Sin logica de negocio, sin
verticales, sin dependencias de implementacion.
"""
from __future__ import annotations

from enum import Enum
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


CONTRACT_VERSION = "1.0.0"


# -- Constantes de separacion arquitectonica -----------------------------

CORE_RUNTIME_CONTRACTS_TYPES = [
    "RuntimeRequest",
    "RuntimeResponse",
    "RuntimeIdentity",
    "RuntimeContext",
    "RuntimeAuthorization",
    "RuntimeCapability",
    "RuntimeAudit",
    "RuntimeNotification",
    "RuntimeExecution",
]

SYSTEM_RUNTIME_CONTRACTS_TYPES = [
    "workspace_contract",
    "tenant_contract",
    "organization_contract",
    "consumer_contract",
]

VERTICAL_RUNTIME_CONTRACTS_TYPES = [
    "legal_contract",
    "medical_contract",
    "business_contract",
    "one_contract",
]


# -- Enums neutrales ----------------------------------------------------

class IdentityState(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    UNKNOWN = "unknown"


class ExecutionStage(str, Enum):
    RECEIVED = "received"
    VALIDATING = "validating"
    EXECUTING = "executing"
    COMPLETED = "completed"
    FAILED = "failed"


class ExecutionStatus(str, Enum):
    SUCCESS = "success"
    REJECTED = "rejected"
    ERROR = "error"


class AuthorizationDecision(str, Enum):
    ALLOW = "ALLOW"
    DENY = "DENY"
    UNKNOWN = "UNKNOWN"


class ConsumerType(str, Enum):
    LEGAL = "legal"
    MEDICAL = "medical"
    BUSINESS = "business"
    ONE = "one"


class CapabilityState(str, Enum):
    RESOLVED = "resolved"
    UNKNOWN = "unknown"
    UNAVAILABLE = "unavailable"
    INDETERMINATE = "indeterminate"
    INVALID = "invalid"


class AdmissionOutcome(str, Enum):
    ADMITTED = "admitted"
    REJECTED = "rejected"


# -- Modelos neutrales --------------------------------------------------

class RuntimeIdentity(BaseModel):
    """Identidad neutral del runtime."""

    contract_version: str = CONTRACT_VERSION
    identity_reference: str = Field(..., min_length=1)
    identity_state: IdentityState = IdentityState.UNKNOWN
    verified: bool = False


class RuntimeContext(BaseModel):
    """Contexto neutral del runtime."""

    contract_version: str = CONTRACT_VERSION
    tenant: str = Field(..., min_length=1)
    workspace: str = Field(..., min_length=1)
    organization: str = Field(..., min_length=1)
    vertical: str = Field(..., min_length=1)
    environment: str = Field(..., min_length=1)


class RuntimeAuthorization(BaseModel):
    """Autorizacion neutral del runtime."""

    contract_version: str = CONTRACT_VERSION
    decision: AuthorizationDecision = AuthorizationDecision.UNKNOWN
    scopes: List[str] = Field(default_factory=list)
    roles: List[str] = Field(default_factory=list)
    enforced: bool = False


class RuntimeCapability(BaseModel):
    """Capacidad neutral del runtime."""

    contract_version: str = CONTRACT_VERSION
    capability_reference: str = Field(..., min_length=1)
    state: CapabilityState = CapabilityState.UNKNOWN
    allowed: bool = False


class RuntimeAudit(BaseModel):
    """Auditoria neutral del runtime."""

    contract_version: str = CONTRACT_VERSION
    event_reference: str = Field(..., min_length=1)
    state: str = Field(..., min_length=1)
    evidence: Optional[Dict[str, Any]] = None


class RuntimeNotification(BaseModel):
    """Notificacion neutral del runtime."""

    contract_version: str = CONTRACT_VERSION
    notification_reference: str = Field(..., min_length=1)
    state: str = Field(..., min_length=1)


class RuntimeExecution(BaseModel):
    """Ejecucion neutral del runtime."""

    contract_version: str = CONTRACT_VERSION
    execution_reference: str = Field(..., min_length=1)
    stage: ExecutionStage = ExecutionStage.RECEIVED
    status: ExecutionStatus = ExecutionStatus.SUCCESS


class RuntimeRequest(BaseModel):
    """Neutral Runtime request with an opaque Core ExecutionGrant envelope."""

    contract_version: str = CONTRACT_VERSION
    request_id: str = Field(..., min_length=1)
    consumer_id: str = Field(..., min_length=1)
    consumer_type: ConsumerType = ConsumerType.LEGAL
    identity_reference: str = Field(..., min_length=1)
    organization_reference: Optional[str] = None
    workspace_reference: Optional[str] = None
    capability_reference: str = Field(..., min_length=1)
    action: str = Field(..., min_length=1)
    payload: Dict[str, Any] = Field(default_factory=dict)
    execution_grant: Optional[Dict[str, Any]] = None
    timestamp: str = Field(..., min_length=1)


class RuntimeResponse(BaseModel):
    """Respuesta neutral del runtime."""

    contract_version: str = CONTRACT_VERSION
    execution_id: str = Field(..., min_length=1)
    success: bool = False
    execution_state: str = Field(..., min_length=1)
    identity: Optional[RuntimeIdentity] = None
    context: Optional[RuntimeContext] = None
    authorization: Optional[RuntimeAuthorization] = None
    capability: Optional[RuntimeCapability] = None
    audit: Optional[RuntimeAudit] = None
    notification: Optional[RuntimeNotification] = None
    error: Optional[str] = None


__all__ = [
    "CONTRACT_VERSION",
    "IdentityState",
    "ExecutionStage",
    "ExecutionStatus",
    "AuthorizationDecision",
    "ConsumerType",
    "CapabilityState",
    "AdmissionOutcome",
    "RuntimeIdentity",
    "RuntimeContext",
    "RuntimeAuthorization",
    "RuntimeCapability",
    "RuntimeAudit",
    "RuntimeNotification",
    "RuntimeExecution",
    "RuntimeRequest",
    "RuntimeResponse",
    "CORE_RUNTIME_CONTRACTS_TYPES",
    "SYSTEM_RUNTIME_CONTRACTS_TYPES",
    "VERTICAL_RUNTIME_CONTRACTS_TYPES",
]
