"""Identity Context — Punto Cero System (Core L1).

Contexto de identidad MINIMO que `security` consume desde el
Identity Bridge. Es un descriptor, NO una decision de permiso.

Lo que este modelo protege:

1. **Identidad minima, no mas.** Solo cuatro campos:
   `entity_id`, `system_identity_id`, `source_system`, `status`.
   Todo lo demas (permisos, roles, espacios, capacidades) **no**
   pertenece a la identidad: pertenece a `authorization`/`workspace`.

2. **`authorized` NO aparece aqui a proposito.** Autorizar es de
   `security` en su etapa de decision, y esa etapa no existe todavia.
   Un contexto que llevara `authorized` permitiria que alguien lo
   tomara por una decision de permiso. Este modelo no deja esa
   puerta abierta ni por error de tecleo.

3. **Fail-closed por forma.** Los cuatro campos son obligatorios y no
   admiten valores vacios. No hay forma de construir un contexto
   a medio rellenar: si falta algo, el modelo no valida.

4. **Vocabulario neutro.** No menciona ninguna vertical, ningun
   rol de negocio y ninguna marca. `status` es el estado de la
   IDENTIDAD TECNICA, no el del usuario de producto ni el de una
   suscripcion.

MIGRACION DESDE LEGAL:
    Este archivo contiene la separacion arquitectonica entre Core L1,
    System Layer y Vertical:

    CORE L1 (universal):
        - IdentityContext (modelo con 4 campos exactos)
        - CONTEXT_ACTIVE, CONTEXT_SUSPENDED, CONTEXT_DISABLED (constantes universales)
        - USABLE_CONTEXT_STATUS (constante universal)
        - IdentityStatus (tipo universal)
        - FORBIDDEN_CONTEXT_FIELDS (campos prohibidos universales)
        - is_usable() (validacion universal)
        - describe() (serializacion universal)

    SYSTEM LAYER (system-specific):
        - SYSTEM_IDENTITY_CONTEXT_TYPES (consumer_identity, organization_identity, workspace_identity, tenant_identity)

    VERTICAL (vertical-specific):
        - VERTICAL_IDENTITY_CONTEXT_TYPES (legal_identity, medical_identity, business_identity, one_identity)

    Separacion de constantes:
        CORE_IDENTITY_CONTEXT_TYPES / SYSTEM_IDENTITY_CONTEXT_TYPES / VERTICAL_IDENTITY_CONTEXT_TYPES
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


# -- Constantes de separacion arquitectonica -----------------------------

CORE_IDENTITY_CONTEXT_TYPES = [
    "CONTEXT_ACTIVE",
    "CONTEXT_SUSPENDED",
    "CONTEXT_DISABLED",
    "USABLE_CONTEXT_STATUS",
    "IdentityStatus",
    "IdentityContext",
    "FORBIDDEN_CONTEXT_FIELDS",
]

SYSTEM_IDENTITY_CONTEXT_TYPES = [
    "consumer_identity",
    "organization_identity",
    "workspace_identity",
    "tenant_identity",
]

VERTICAL_IDENTITY_CONTEXT_TYPES = [
    "legal_identity",
    "medical_identity",
    "business_identity",
    "one_identity",
]

# -- Core L1: Constantes universales -----------------------------------

# Estados de la identidad tecnica.
CONTEXT_ACTIVE = "active"
CONTEXT_SUSPENDED = "suspended"
CONTEXT_DISABLED = "disabled"

#: Unico estado en el que la identidad existe para efectos de seguridad.
#: Los otros dos existen pero NO producen contexto utilizable: fail-closed.
USABLE_CONTEXT_STATUS = CONTEXT_ACTIVE

IdentityStatus = Literal["active", "suspended", "disabled"]


# -- Core L1: Modelo universal -----------------------------------------

class IdentityContext(BaseModel):
    """Contexto de identidad que `security` recibe del Identity Bridge.

    ES UN DESCRIPTOR. No autoriza. No transporta permisos.
    """

    entity_id: str = Field(..., min_length=1, max_length=128)
    system_identity_id: str = Field(..., min_length=8, max_length=64)
    source_system: str = Field(..., min_length=1, max_length=64)
    status: IdentityStatus = CONTEXT_ACTIVE

    def is_usable(self) -> bool:
        """El contexto solo es utilizable si la identidad esta activa.

        `suspended` y `disabled` describen una identidad que EXISTE pero
        que security no puede tratar como confiable. Fail-closed.
        """
        return self.status == USABLE_CONTEXT_STATUS

    def describe(self) -> dict:
        """Forma de transporte. Mismos cuatro campos, sin decisiones.

        Se expone como metodo y no como propiedad para que no pueda
        confundirse con un contrato de API publicado.
        """
        return {
            "entity_id": self.entity_id,
            "system_identity_id": self.system_identity_id,
            "source_system": self.source_system,
            "status": self.status,
        }


# -- Core L1: Campos prohibidos ----------------------------------------

FORBIDDEN_CONTEXT_FIELDS = (
    "authorized",
    "allowed",
    "permissions",
    "roles",
    "capabilities",
    "spaces",
    "space_key",
    "plan",
    "token",
    "email",
)


__all__ = [
    "CONTEXT_ACTIVE",
    "CONTEXT_SUSPENDED",
    "CONTEXT_DISABLED",
    "USABLE_CONTEXT_STATUS",
    "IdentityStatus",
    "IdentityContext",
    "FORBIDDEN_CONTEXT_FIELDS",
    "CORE_IDENTITY_CONTEXT_TYPES",
    "SYSTEM_IDENTITY_CONTEXT_TYPES",
    "VERTICAL_IDENTITY_CONTEXT_TYPES",
]
