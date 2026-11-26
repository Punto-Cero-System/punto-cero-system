"""
Capability & Authorization Foundation — Punto Cero System (FASE 8.7).

Base CONTRACTUAL de capacidades, permisos y decisiones, sin autorizacion
real. Modelos declarativos puros: no tocan usuarios, no tocan datos, no
deciden nada productivo.

Que SÍ hay:
    - `PermissionDescriptor`   : identificador `<domain>.<resource>.<action>`
    - `CapabilityDescriptor`   : capacidades declaradas por vertical/dominio
    - `AuthorizationRequest`   : peticion contractual sobre un IdentityContext
    - `AuthorizationDecision`  : decision con `status` UNKNOWN/ALLOW/DENY,
                                 donde ALLOW y DENY son SOLO contractuales

Que NO hay — y es lo importante:
    - NO enforcement. Nada aplica decisiones a endpoints ni recursos.
    - NO ALLOW ni DENY emitidos por codigo: `evaluate()` solo produce
      UNKNOWN mientras no exista politica. ALLOW/DENY existen como
      vocabulario, construidos explicitamente, y llevan `enforced=False`
      que el modelo no permite poner en True.
    - NO conexion con usuarios reales: ningun campo `user_id`, `email`,
      `token`, `roles` ni `permissions` de persona.
    - NO escritura. NO lectura de `workspace_access`. NO toca login, JWT,
      Legal, Medical ni datos.

Fuentes consultadas (auditoria Obj. 3):
    - `services/workspace_access_dependency.py` — barrera existente.
    - `models/rbac.py::ROLE_PERMISSIONS`        — matriz por rol.
    - `middleware/permission_layer.py::PermissionMatrix`.
    - `policy_can` NO existe en el repositorio (hallazgo documentado en
      `CAPABILITY-AUTHORIZATION-FOUNDATION.md`).

Decisiones de diseno:

1. **Fail-closed por forma.** Un `AuthorizationRequest` con un
   `IdentityContext` no utilizable (`status != active`) o malformado no
   construye: pydantic rechaza. La identidad invalida nunca genera
   peticion, y por tanto nunca genera decision.

2. **UNKNOWN es el estado honesto.** Sin politica, la unica respuesta
   veraz es `UNKNOWN`. `evaluate()` no adivina: devuelve UNKNOWN con
   `basis="no_policy_engine"`.

3. **ALLOW/DENY son vocabulario, no comportamiento.** Se pueden
   construir (el contrato los nombra) pero `enforced` y `productive`
   son `Literal[False]`: el modelo no admite activarlos por error de
   tecleo.
"""
from __future__ import annotations

import re
from typing import Any, Dict, List, Literal

from pydantic import BaseModel, Field, field_validator, model_validator

try:
    from models.identity_context import IdentityContext
except ImportError:  # pragma: no cover
    from backend.models.identity_context import IdentityContext  # type: ignore[no-redef]




# ── Vocabulario compartido ───────────────────────────────────────────

#: Dominios con permiso para declarar capacidades. Un dominio nuevo es
#: DECISION PENDIENTE, no una extrapolacion silenciosa.
KNOWN_DOMAINS = ("legal", "medical", "one", "system")

#: Acciones conocidas. El formato exige tres segmentos; esta lista
#: acota el vocabulario mientras la politica no existe.
KNOWN_ACTIONS = (
    "read", "create", "update", "delete",
    "assign", "list", "export", "manage",
)

#: Campos que este fundamento NUNCA puede contener sobre una persona.
#: `permissions` NO esta aqui a proposito: es campo legítimo de
#: `CapabilityDescriptor` (permisos del descriptor, no de una persona).
FORBIDDEN_SUBJECT_FIELDS = (
    "user_id", "userId", "email", "token", "jwt",
    "roles", "role", "plan", "password",
)

_STATUS_RE = re.compile(r"^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$")
_SLUG_RE = re.compile(r"^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$")
_CAP_ID_RE = re.compile(r"^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$")
_OWNER_RE = re.compile(r"^[a-z][a-z0-9_]*(:[a-z][a-z0-9_]*)?$")


def _segment(permission_id: str, index: int) -> str:
    return permission_id.split(".")[index]

# ── Permission ───────────────────────────────────────────────────────

class PermissionDescriptor(BaseModel):
    """Permiso declarativo. Formato: `<domain>.<resource>.<action>`.

    Ejemplos: `legal.case.read`, `medical.patient.read`.
    Es descriptor, no decide nada: no existe codigo que lo evalúe aun.
    """

    permission_id: str = Field(..., min_length=5, max_length=96)

    # Componentes derivados del permission_id (no se rellenan a mano).
    domain: str = ""
    resource: str = ""
    action: str = ""

    @field_validator("permission_id")
    @classmethod
    def _valid_format(cls, v: str) -> str:
        pid = (v or "").strip()
        if not _STATUS_RE.match(pid):
            raise ValueError(
                "permission_id debe ser <domain>.<resource>.<action> "
                "(minusculas, tres segmentos)"
            )
        domain = _segment(pid, 0)
        action = _segment(pid, 2)
        if domain not in KNOWN_DOMAINS:
            raise ValueError(f"dominio desconocido: '{domain}'")
        if action not in KNOWN_ACTIONS:
            raise ValueError(f"accion desconocida: '{action}'")
        return pid

    @model_validator(mode="after")
    def _derive(self) -> "PermissionDescriptor":
        self.domain, self.resource, self.action = (
            _segment(self.permission_id, 0),
            _segment(self.permission_id, 1),
            _segment(self.permission_id, 2),
        )
        return self


# ── Capability ───────────────────────────────────────────────────────

class CapabilityDescriptor(BaseModel):
    """Capacidad declarativa de un dominio/vertical.

    - `capability_id`: `<domain>.<nombre>` (dos segmentos).
    - `owner`: quien responde por la capacidad — `system`, `one`,
      `vertical:legal`, `vertical:medical`. La vertical es duena de
      SUS capacidades; System solo compone el contrato.
    - `permissions`: al menos uno, todos del mismo `domain`.
    """

    capability_id: str = Field(..., min_length=3, max_length=64)
    domain: str
    owner: str
    description: str = Field(..., min_length=3, max_length=400)
    permissions: List[PermissionDescriptor] = Field(..., min_length=1)

    #: Solo existe vocabulario. El modelo no permite activarlo.
    status: Literal["contractual"] = "contractual"
    productive: Literal[False] = False

    @field_validator("capability_id")
    @classmethod
    def _valid_cap_id(cls, v: str) -> str:
        cid = (v or "").strip()
        if not _CAP_ID_RE.match(cid):
            raise ValueError("capability_id debe ser <domain>.<nombre>")
        return cid

    @field_validator("domain")
    @classmethod
    def _valid_domain(cls, v: str) -> str:
        d = (v or "").strip()
        if d not in KNOWN_DOMAINS:
            raise ValueError(f"dominio desconocido: '{d}'")
        return d

    @field_validator("owner")
    @classmethod
    def _valid_owner(cls, v: str) -> str:
        o = (v or "").strip()
        if not _OWNER_RE.match(o):
            raise ValueError(
                "owner debe ser 'system', 'one' o 'vertical:<domain>'"
            )
        return o

    @model_validator(mode="after")
    def _consistent_domain(self) -> "CapabilityDescriptor":
        if not self.capability_id.startswith(f"{self.domain}."):
            raise ValueError(
                "capability_id no pertenece al domain declarado"
            )
        for perm in self.permissions:
            if perm.domain != self.domain:
                raise ValueError(
                    f"permiso '{perm.permission_id}' no pertenece al "
                    f"dominio '{self.domain}'"
                )
        return self

    @classmethod
    def capabilities(cls) -> Dict[str, Any]:
        """Diagnostico: que es y que NO es este fundamento. Solo lectura."""
        return {
            "module": "authorization_foundation",
            "phase": "8.7",
            "productive": False,
            "declares_capabilities": True,
            "declares_permissions": True,
            "produces_decisions": True,
            "enforces": False,
            "emits_allow": False,
            "emits_deny": False,
            "connects_real_users": False,
            "reads_workspace_access": False,
            "touches_login_jwt": False,
            "decision_statuses": ["UNKNOWN", "ALLOW", "DENY"],
            "evaluate_returns": "UNKNOWN",
        }


# ── Request / Decision ───────────────────────────────────────────────

class AuthorizationRequest(BaseModel):
    """Peticion contractual: identidad + accion + recurso.

    NO se construye sobre identidad invalida: el IdentityContext debe
    ser utilizable (`is_usable()`), si no pydantic rechaza la peticion
    completa (fail-closed). Un usuario suspendido o inexistente no
    llega a tener peticion, ergo no llega a tener decision.
    """

    identity_context: IdentityContext
    action: str
    resource: str
    #: Identificador decorativo para trazabilidad de pruebas; NO es un
    #: id de usuario ni se persiste.
    request_ref: str = ""

    @field_validator("action")
    @classmethod
    def _valid_action(cls, v: str) -> str:
        a = (v or "").strip()
        if a not in KNOWN_ACTIONS:
            raise ValueError(f"accion desconocida: '{a}'")
        return a

    @field_validator("resource")
    @classmethod
    def _valid_resource(cls, v: str) -> str:
        r = (v or "").strip()
        if not _SLUG_RE.match(r):
            raise ValueError(
                "resource debe ser un slug en minusculas "
                "(p. ej. 'case' o 'legal.case')"
            )
        return r

    @model_validator(mode="after")
    def _identity_must_be_usable(self) -> "AuthorizationRequest":
        if not self.identity_context.is_usable():
            raise ValueError(
                "identity_context no utilizable: peticion rechazada "
                "(fail-closed)"
            )
        return self


class AuthorizationDecision(BaseModel):
    """Decision conceptual (modelo del contrato, NO enforcement).

    Campos exigidos por la FASE 8.7:
        identity_context · action · resource · basis · status

    Estados permitidos: UNKNOWN | ALLOW | DENY
      - UNKNOWN : estado por defecto y unico que `evaluate()` emite.
      - ALLOW   : SOLO contractual — construirlo explicitamente.
      - DENY    : SOLO contractual — construirlo explicitamente.

    `enforced` y `productive` son Literal[False]: el modelo no admite
    activarlos. Nada en el backend lee esta decision para autorizar.
    """

    identity_context: IdentityContext
    action: str
    resource: str
    basis: str = Field(..., min_length=1, max_length=400)
    status: Literal["UNKNOWN", "ALLOW", "DENY"] = "UNKNOWN"

    #: Inmutable por forma: el contrato no contempla enforcement aun.
    enforced: Literal[False] = False
    productive: Literal[False] = False

    @classmethod
    def unknown(cls, request: AuthorizationRequest) -> "AuthorizationDecision":
        """Unica fabrica oficial hoy: SIEMPRE UNKNOWN, basis estable."""
        return cls(
            identity_context=request.identity_context,
            action=request.action,
            resource=request.resource,
            basis="no_policy_engine",
            status="UNKNOWN",
        )


def evaluate(request: AuthorizationRequest) -> AuthorizationDecision:
    """Evalua una peticion SIN politica -> UNKNOWN (fail-closed).

    No consulta `workspace_access`, no consulta roles, no consulta
    usuarios. Mientras no exista motor de politica, la respuesta es
    siempre UNKNOWN con basis `no_policy_engine`. ALLOW/DENY jamas se
    emiten por esta via.
    """
    return AuthorizationDecision.unknown(request)


__all__ = [
    "KNOWN_DOMAINS",
    "KNOWN_ACTIONS",
    "FORBIDDEN_SUBJECT_FIELDS",
    "PermissionDescriptor",
    "CapabilityDescriptor",
    "AuthorizationRequest",
    "AuthorizationDecision",
    "evaluate",
]



# -- Constantes de separacion arquitectonica -----------------------------

CORE_AUTHORIZATION_FOUNDATION_TYPES = [
    "KNOWN_DOMAINS",
    "KNOWN_ACTIONS",
    "FORBIDDEN_SUBJECT_FIELDS",
    "PermissionDescriptor",
    "CapabilityDescriptor",
    "AuthorizationRequest",
    "AuthorizationDecision",
    "evaluate",
]

SYSTEM_AUTHORIZATION_FOUNDATION_TYPES = [
    "workspace_authorization",
    "tenant_authorization",
    "organization_authorization",
    "consumer_authorization",
]

VERTICAL_AUTHORIZATION_FOUNDATION_TYPES = [
    "legal_authorization",
    "medical_authorization",
    "business_authorization",
    "one_authorization",
]


__all__ = [
    'KNOWN_DOMAINS',
    'KNOWN_ACTIONS',
    'FORBIDDEN_SUBJECT_FIELDS',
    'PermissionDescriptor',
    'CapabilityDescriptor',
    'AuthorizationRequest',
    'AuthorizationDecision',
    'evaluate',
    'CORE_AUTHORIZATION_FOUNDATION_TYPES',
    'SYSTEM_AUTHORIZATION_FOUNDATION_TYPES',
    'VERTICAL_AUTHORIZATION_FOUNDATION_TYPES',
]
