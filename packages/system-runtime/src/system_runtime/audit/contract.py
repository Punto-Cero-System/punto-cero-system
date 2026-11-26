"""Contrato interno de Audit Runtime.

Define las estructuras conceptuales que materializan la constancia auditada del
Core, derivadas de S5.7 y consolidadas en S5.9 §4.6.

Audit Runtime SOLO constata hechos ya determinados por el flujo: registra
evidencia, la conserva, produce constancias y garantiza trazabilidad. NO
autoriza, NO resuelve consumidores ni identidades, NO construye contexto, NO
resuelve capacidades, NO ejecuta acciones, NO envía notificaciones y NO modifica
las decisiones que constata. Es transversal: observa determinaciones ya
emitidas sin participar en ellas (S5.9 §4.6).

Una evidencia es la conjunción de cinco dimensiones, todas necesarias y ninguna
sustituible (S5.7 §3): evento (su tipo), causa, resultado, referencia estable y
momento lógico. La integridad se valida antes de otorgar carácter de evidencia;
lo que no la supera no ingresa y se declara con su causa (S5.7 §4.5, §11.1,
INV-09).

Agnóstico a tecnologías y neutral de dominio: solo biblioteca estándar; no
depende de ningún producto ni de ninguna actividad concreta, ni de los otros
módulos del Core (los hechos llegan como datos opacos).
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Optional, Protocol, Tuple


class AuditOutcome(Enum):
    """Determinación posible del registro de una evidencia.

    Dos estados deterministas, derivados del flujo de auditoría de S5.7 §5 y de
    la validación de integridad de S5.7 §4.5/§11.1:

    - ``REGISTERED``: el evento superó la validación de integridad; la evidencia
      fue conformada, validada, registrada conceptualmente y quedó disponible
      para consulta gobernada.
    - ``INVALID``: el evento no superó la validación de integridad. Fail-closed:
      no ingresa como evidencia y se declara con su causa (INV-09). Nunca se
      reconstruye información faltante.
    """

    REGISTERED = "registered"
    INVALID = "invalid"


class AuditEvidenceState(Enum):
    """Estado de una evidencia conformada.

    Expresa la posición lineal de la evidencia en su ciclo (S5.7 §4.2, §4.6):
    nace conformada, se valida en integridad y queda disponible para consulta.
    No transita hacia la modificación: una vez conformada con integridad, su
    estado solo admite disponibilidad, nunca edición.

    - ``CONFORMADA``: la evidencia fue constituida con sus cinco dimensiones.
    - ``VALIDADA``: superó la validación de integridad contra lo emitido.
    - ``DISPONIBLE``: registrada conceptualmente y disponible para consulta
      gobernada. Es el estado en que Audit entrega la evidencia.
    """

    CONFORMADA = "conformada"
    VALIDADA = "validada"
    DISPONIBLE = "disponible"


@dataclass(frozen=True)
class AuditEvent:
    """Hecho del flujo que se presenta para ser constatado.

    Porta las cinco dimensiones de la evidencia (S5.7 §3). Audit no las
    reinterpreta: las conserva tal como fueron emitidas por el flujo.

    Atributos:
        tipo: clase de hecho constatado —resolución de identidad, constancia de
            consumo, construcción de contexto, decisión de autorización,
            resolución de capacidad, finalización, etc.— (S5.7 §4.3, §6). Es
            opaco para Audit: distingue, no describe dominio.
        causa: razón gobernada por la cual el evento produjo su resultado.
        resultado: lo determinado por el evento, constatado como fue emitido.
        referencia: vínculo estable con la ejecución y con las determinaciones
            que fundan el evento (p. ej. identificador del contexto). Sitúa la
            evidencia en su flujo sin duplicar lo referenciado.
        momento: momento lógico —posición del evento dentro de la trayectoria de
            su ejecución—. Ordena, no fecha: expresa secuencia gobernada.
    """

    tipo: str
    causa: str
    resultado: str
    referencia: str
    momento: int

    def dimensiones(self) -> Tuple[str, str, str, str, int]:
        """Devuelve las cinco dimensiones en orden canónico y estable."""
        return (self.tipo, self.causa, self.resultado, self.referencia, self.momento)


@dataclass(frozen=True)
class AuditEvidence:
    """Evidencia conformada: constancia inmutable de un hecho determinado.

    Una evidencia es la unidad auditada del Core (S5.7 §3). Es inmutable una vez
    conformada y validada (INV-07): ni corrección, ni actualización, ni
    reescritura. Pertenece a una única ejecución (INV-05) y nunca se reasigna a
    otra ejecución ni a otro evento (INV-06).

    Atributos:
        identificador: identificador único, estable y opaco que distingue esta
            evidencia de cualquier otra. Distingue, no describe; no se reasigna
            jamás (S5.7 §4.1).
        tipo: clase de hecho constatado (S5.7 §4.3).
        causa: razón gobernada del resultado constatado.
        resultado: lo determinado por el evento, sin reinterpretación.
        referencia: vínculo estable con la ejecución y sus determinaciones.
        momento: momento lógico dentro de la trayectoria de la ejecución.
        estado: posición de la evidencia en su ciclo (S5.7 §4.2, §4.6).
    """

    identificador: str
    tipo: str
    causa: str
    resultado: str
    referencia: str
    momento: int
    estado: AuditEvidenceState

    @property
    def disponible(self) -> bool:
        return self.estado is AuditEvidenceState.DISPONIBLE


@dataclass(frozen=True)
class AuditResolution:
    """Determinación emitida por Audit ante un evento presentado.

    Atributos:
        outcome: uno de los dos estados de :class:`AuditOutcome`.
        causa: motivo cuando la determinación no es ``REGISTERED``; ``None`` en
            otro caso.
        evidencia: la evidencia conformada; solo para ``REGISTERED``.
    """

    outcome: AuditOutcome
    causa: Optional[str] = None
    evidencia: Optional[AuditEvidence] = None

    @property
    def registrada(self) -> bool:
        return self.outcome is AuditOutcome.REGISTERED

    def constancia(self) -> AuditEvidence:
        """Devuelve la evidencia conformada.

        Fail-closed: invocar esto sobre una determinación no registrada es un
        error, pues garantiza que nunca se entrega constancia sin evidencia
        conformada.
        """
        if not self.registrada or self.evidencia is None:
            raise ValueError(
                f"No existe evidencia conformada: {self.causa}"
            )
        return self.evidencia


class AuditContract(Protocol):
    """Contrato de constancia auditada del Core.

    Declara las dos operaciones de Audit: registrar un evento del flujo como
    evidencia (con validación de integridad previa) y consultar una evidencia
    registrada. Audit nunca devuelve determinaciones al flujo: constata sin
    decidir (S5.9 §4.6, S5.7 §5).
    """

    def registrar(self, evento: Optional[AuditEvent]) -> AuditResolution:
        """Constata un evento como evidencia aplicando validación de integridad."""
        ...

    def consultar(self, identificador: str) -> Optional[AuditEvidence]:
        """Devuelve la evidencia registrada por su identificador, si existe."""
        ...



# -- Constantes de separacion arquitectonica -----------------------------

CORE_AUDIT_TYPES = ['AuditOutcome','AuditEvidenceState','AuditEvent','AuditEvidence','AuditResolution','AuditContract']

SYSTEM_AUDIT_TYPES = ['workspace_audit','tenant_audit','organization_audit','consumer_audit']

VERTICAL_AUDIT_TYPES = ['legal_audit','medical_audit','business_audit','one_audit']

__all__ = ['AuditOutcome','AuditEvidenceState','AuditEvent','AuditEvidence','AuditResolution','AuditContract','CORE_AUDIT_TYPES','SYSTEM_AUDIT_TYPES','VERTICAL_AUDIT_TYPES']
