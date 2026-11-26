"""Contrato interno de Core Runtime Integration (Etapa 9, S6.1).

Define las estructuras conceptuales que materializan el encadenamiento de la
trayectoria completa del Core derivado de S5.9 §3 (flujo completo), §4
(contratos entre módulos) e §6 (invariantes globales GLOB-01…GLOB-12).

La integración NO introduce módulo determinante nuevo ni responsabilidad
nueva (S5.9 §7.6): solo declara la petición de ejecución, las etapas de la
trayectoria, el portador de composición que Context recibe y el resultado
completo que la sucesión de contratos deja disponible. Ninguna determinación
se traduce ni se reinterpreta: cada módulo emite la suya y el resultado la
conserva tal como fue emitida (S5.9 §4.8).

Agnóstico a tecnologías y neutral de dominio: no depende de ninguna vertical
ni del producto existente. Solo biblioteca estándar y contratos intra-Core.
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Any, Mapping, Optional, Protocol, Tuple

try:
    from system_runtime.audit.contract import AuditResolution
except ImportError:  # pragma: no cover
    AuditResolution = None  # type: ignore[assignment]
try:
    from system_runtime.authorization.contract import AuthorizationDecision
except ImportError:  # pragma: no cover
    AuthorizationDecision = None  # type: ignore[assignment]
from system_runtime.capability.contract import CapabilityResolution
from system_runtime.consumer_registry.contract import ConsumerResolution
from system_runtime.context.contract import ContextResolution
from system_runtime.gateway.contract import AdmissionResult, Solicitud
try:
    from system_runtime.identity.contract import IdentityAffirmation
except ImportError:  # pragma: no cover
    IdentityAffirmation = None  # type: ignore[assignment]
try:
    from system_runtime.notification.contract import NotificationResolution
except ImportError:  # pragma: no cover
    NotificationResolution = None  # type: ignore[assignment]


class ExecutionStage(Enum):
    """Etapas de la trayectoria determinante del Core (S5.9 §2, §3).

    Exactamente las seis etapas en trayectoria. Audit y Notification no son
    etapas sino presencias transversales (S5.9 §3.9). La enumeración sitúa,
    no decide: la detención la determina el módulo titular, nunca la etapa.
    """

    GATEWAY = "gateway"
    CONSUMER_REGISTRY = "consumer_registry"
    IDENTITY = "identity"
    CONTEXT = "context"
    AUTHORIZATION = "authorization"
    CAPABILITY = "capability"


@dataclass(frozen=True)
class ContextoEnTrayectoria:
    """Portador de las dos determinaciones que Context compone (S5.9 §3.5).

    Context reconoce por duck-typing la constancia de consumo (``resuelto``) y
    la afirmación de identidad (``identificada``). Este portador no traduce ni
    altera: entrega ambas determinaciones tal como fueron emitidas por sus
    módulos titulares (S5.9 §4.3).
    """

    consumo: object
    identidad: object


@dataclass(frozen=True)
class ExecutionRequest:
    """Petición de ejecución de la trayectoria completa del Core.

    Porta lo mínimo que cada frontera necesita, declarado por quien invoca el
    Core desde fuera. El Core no inventa ni completa ningún campo: lo ausente
    se determina fail-closed por el módulo titular correspondiente.

    Atributos:
        solicitud: presentación ante la frontera única (S5.9 §3.1). ``None`` es
            rechazo fail-closed de Gateway; sin admisión no hay ejecución.
        referencia_consumidor: identificador opaco del consumidor que solicita.
        referencia_identidad: referencia opaca de la identidad activa.
        accion: referencia opaca del acto planteado a juzgar.
        capacidad: referencia opaca de la capacidad consultada.
        destinatario: posición lógica destinataria de la comunicación de cierre.
            ``None`` o vacío produce la declaración fail-closed de Notification
            sin inventar destinatario (S5.8 §12.3).
    """

    solicitud: Optional[Solicitud]
    referencia_consumidor: Optional[str] = None
    referencia_identidad: Optional[str] = None
    accion: Optional[str] = None
    capacidad: Optional[str] = None
    destinatario: Optional[str] = None


@dataclass(frozen=True)
class ExecutionResult:
    """Resultado completo de una ejecución del Core Runtime.

    Conserva cada determinación tal como fue emitida por su módulo titular,
    sin traducción ni reinterpretación (S5.9 §4.8), y hace visible la posición
    de la trayectoria: ``detencion`` nombra la etapa en la que se detuvo, o
    ``None`` cuando la trayectoria alcanzó la resolución de capacidad y la
    dejó disponible al flujo (S5.9 §3.8, cierre en resolución de capacidad).

    Las constancias y la comunicación son las determinaciones transversales de
    Audit y Notification: acompañan sin condicionar la trayectoria (GLOB-11,
    S5.9 §4.6–§4.7). Una ejecución admisible siempre deja al menos una
    constancia final verificable (INV-7 / GLOB-09).

    Atributos:
        referencia_ejecucion: referencia de la solicitud presentada, o el
            marcador ``sin-referencia`` que la propia frontera declara cuando
            no la trae. Sitúa la ejecución sin inventar identidad.
        admision: determinación de Gateway; siempre presente, pues sin ella no
            hay ejecución (GLOB-01).
        consumo: determinación de Consumer Registry; ``None`` si no fue
            alcanzada.
        identidad: determinación de Identity; ``None`` si no fue alcanzada.
        contexto: determinación de Context; ``None`` si no fue alcanzada.
        decision: determinación de Authorization; ``None`` si no fue alcanzada.
        capacidad: determinación de Capability Registry; ``None`` si no fue
            alcanzada.
        detencion: etapa en la que la trayectoria se detuvo con causa;
            ``None`` cuando alcanzó la resolución de capacidad.
        constancias: constancias auditadas en orden de momento lógico —una
            por hecho determinado más el cierre de la ejecución— tal como
            fueron emitidas por Audit.
        comunicacion: comunicación de cierre hacia el destinatario declarado,
            tal como fue determinada por Notification (GLOB-08).
    """

    referencia_ejecucion: str
    admision: AdmissionResult
    consumo: Optional[ConsumerResolution] = None
    identidad: Optional[IdentityAffirmation] = None
    contexto: Optional[ContextResolution] = None
    decision: Optional[AuthorizationDecision] = None
    capacidad: Optional[CapabilityResolution] = None
    detencion: Optional[ExecutionStage] = None
    constancias: Tuple[AuditResolution, ...] = ()
    comunicacion: Optional[NotificationResolution] = None

    @property
    def completada(self) -> bool:
        """True cuando la trayectoria alcanzó la resolución de capacidad."""
        return self.detencion is None and self.capacidad is not None

    @property
    def resuelta(self) -> bool:
        """True cuando la capacidad correspondiente quedó resuelta."""
        return self.capacidad is not None and self.capacidad.resuelta


from system_runtime.integration.granted_execution import (
    GrantExecutionResult,
    GrantExecutionRuntime,
)


class CoreRuntimeContract(Protocol):
    """Contrato de orquestación de la trayectoria completa del Core.

    Declara la operación de ejecución y los registros gobernados que la
    gobernanza habilita. El orquestador no produce determinaciones propias:
    sucede las de los módulos titulares en el orden de S5.9 §3.
    """

    def ejecutar(
        self,
        runtime_request: Mapping[str, Any],
        grant_runtime: GrantExecutionRuntime,
    ) -> GrantExecutionResult:
        """Verify and dispatch a request carrying a Core ExecutionGrant."""
        ...

    def ejecutar_legacy(self, peticion: Optional[ExecutionRequest]) -> ExecutionResult:
        """Ejecuta la trayectoria completa del Core para ``peticion``."""
        ...



# -- Constantes de separacion arquitectonica -----------------------------

CORE_INTEGRATION_TYPES = ['ExecutionStage','ContextoEnTrayectoria','ExecutionRequest','ExecutionResult','CoreRuntimeContract']

SYSTEM_INTEGRATION_TYPES = ['workspace_integration','tenant_integration','organization_integration','consumer_integration']

__all__ = ['ExecutionStage','ContextoEnTrayectoria','ExecutionRequest','ExecutionResult','CoreRuntimeContract','CORE_INTEGRATION_TYPES','SYSTEM_INTEGRATION_TYPES']
