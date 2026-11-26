"""Runtime de Audit Runtime.

Materializa la constancia auditada del Core derivada de S5.7 y consolidada en
S5.9 §4.6. Audit es transversal: constata hechos ya determinados por el flujo
sin participar en ellos, sin modificar el flujo y sin devolver determinaciones
a los emisores (INV-01, INV-10, S5.9 §4.6).

Responsabilidad única: conformar, validar y conservar evidencia, y producir
constancias. No autoriza, no resuelve, no construye contexto, no ejecuta, no
notifica. Los hechos llegan como ``AuditEvent`` opacos: Audit no conoce
dominios, productos ni verticales (INV-08) ni importa a los demás módulos del
Core.

Determinismo y consistencia (S5.7 §11.4): toda constatación del mismo evento
bajo la misma base produce la misma evidencia. El identificador se deriva
determinísticamente del contenido del evento, de modo que el mismo evento bajo
la misma base conforma la misma evidencia sin multiplicarla (S5.7 §14.3); no es
aleatorio ni dependiente del orden de inserción.

Inmutabilidad (INV-07): la evidencia conformada y validada es inmutable; su
ciclo es lineal hacia la disponibilidad (CONFORMADA → VALIDADA → DISPONIBLE) y
nunca hacia la edición.

Solo biblioteca estándar. No depende de ningún producto ni de la pista paralela.
"""

from __future__ import annotations

import hashlib
from typing import Dict, Optional

from system_runtime.audit.contract import (
    AuditEvidence,
    AuditEvidenceState,
    AuditEvent,
    AuditOutcome,
    AuditResolution,
)

_PREFIJO_IDENTIFICADOR = "aud-"


class AuditRuntime:
    """Registro conceptual de evidencia del Core.

    Conforma y conserva evidencia de los hechos que el flujo le presenta. Es
    determinista: el identificador de una evidencia se deriva de sus cinco
    dimensiones, de forma que el mismo evento bajo la misma base produce la
    misma evidencia. No altera lo recibido: constata tal como fue emitido.
    """

    def __init__(self) -> None:
        # Registro conceptual en memoria: identificador -> evidencia. Es la
        # unicidad del registro la que sostiene la consistencia (S5.7 §11.4),
        # no una coordinación posterior.
        self._evidencias: Dict[str, AuditEvidence] = {}

    # -- Validación de integridad -------------------------------------------

    def _causa_invalida(self, evento: Optional[AuditEvent]) -> Optional[str]:
        """Valida la integridad del evento contra sus cinco dimensiones.

        Devuelve ``None`` si el evento es íntegro; en otro caso devuelve la
        causa de su inadmisión. Fail-closed: no completa ni asume nada; toda
        dimensión ausente, vacía o de tipo incorrecto es causa de ``INVALID``
        (S5.7 §4.5, §11.1, INV-09).
        """
        if evento is None:
            return "evento ausente"
        if not isinstance(evento.tipo, str) or not evento.tipo.strip():
            return "evento sin tipo"
        if not isinstance(evento.causa, str) or not evento.causa.strip():
            return "evento sin causa"
        if not isinstance(evento.resultado, str) or not evento.resultado.strip():
            return "evento sin resultado"
        if not isinstance(evento.referencia, str) or not evento.referencia.strip():
            return "evento sin referencia"
        if not isinstance(evento.momento, int) or isinstance(evento.momento, bool):
            return "evento sin momento logico valido"
        return None

    # -- Identificador estable y opaco --------------------------------------

    def _derivar_identificador(self, evento: AuditEvent) -> str:
        """Deriva un identificador único, estable y opaco del evento.

        Distingue, no describe (S5.7 §4.1). Es estable: el mismo evento bajo la
        misma base deriva siempre el mismo identificador, de modo que no se
        generan evidencias duplicadas que dividan la trazabilidad (S5.7 §14.3).
        """
        tipo, causa, resultado, referencia, momento = evento.dimensiones()
        materia = "\x1f".join((tipo, causa, resultado, referencia, str(momento)))
        digest = hashlib.sha256(materia.encode("utf-8")).hexdigest()
        return f"{_PREFIJO_IDENTIFICADOR}{digest}"

    # -- Registro de evidencia ----------------------------------------------

    def registrar(self, evento: Optional[AuditEvent]) -> AuditResolution:
        """Constata un evento del flujo como evidencia gobernada.

        Realiza el flujo de auditoría de S5.7 §5: evento → validación de
        integridad → conformación → validación → registro conceptual →
        disponibilidad para consulta. No altera el flujo ni devuelve
        determinación alguna a los emisores (S5.9 §4.6, INV-01, INV-10).

        Fail-closed: un evento sin integridad no ingresa como evidencia; se
        declara ``INVALID`` con su causa y nunca se reconstruye información
        faltante (S5.7 §5, §11.1, INV-09).

        Determinismo y ausencia de duplicidad (S5.7 §14.3, §11.4): el mismo
        evento bajo la misma base deriva el mismo identificador; constatarlo de
        nuevo no multiplica la evidencia, devuelve la ya conformada.
        """
        causa_invalida = self._causa_invalida(evento)
        if causa_invalida is not None:
            return AuditResolution(outcome=AuditOutcome.INVALID, causa=causa_invalida)

        # El evento es íntegro: las cinco dimensiones están presentes.
        assert evento is not None
        identificador = self._derivar_identificador(evento)

        existente = self._evidencias.get(identificador)
        if existente is not None:
            # Mismo hecho bajo la misma base: la evidencia es única; no se
            # divide la trazabilidad en dos constancias del mismo evento.
            return AuditResolution(outcome=AuditOutcome.REGISTERED, evidencia=existente)

        evidencia = self._conformar(evento, identificador)
        self._evidencias[identificador] = evidencia
        return AuditResolution(outcome=AuditOutcome.REGISTERED, evidencia=evidencia)

    # -- Conformación -------------------------------------------------------

    def _conformar(self, evento: AuditEvent, identificador: str) -> AuditEvidence:
        """Conforma, valida y pone a disposición la evidencia del evento.

        La validación de integridad ya se aplicó antes de conformar; la evidencia
        nace, por tanto, directamente disponible para consulta gobernada, que es
        el estado en que Audit la entrega (S5.7 §4.2, §4.5, §4.6). Su ciclo es
        lineal y no transita hacia la edición (INV-07). Audit constata lo
        emitido tal como llegó: no reinterpreta ninguna de sus cinco
        dimensiones (S5.7 §3, DEC-02).
        """
        tipo, causa, resultado, referencia, momento = evento.dimensiones()
        return AuditEvidence(
            identificador=identificador,
            tipo=tipo,
            causa=causa,
            resultado=resultado,
            referencia=referencia,
            momento=momento,
            estado=AuditEvidenceState.DISPONIBLE,
        )

    # -- Consulta gobernada -------------------------------------------------

    def consultar(self, identificador: str) -> Optional[AuditEvidence]:
        """Devuelve la evidencia registrada por su identificador, si existe.

        Consulta gobernada: entrega la evidencia inmutable ya conformada, sin
        construirla sobre la marcha ni alterarla (S5.7 §5, INV-07). Fail-closed:
        un identificador ausente o vacío no devuelve nada.
        """
        if not isinstance(identificador, str) or not identificador.strip():
            return None
        return self._evidencias.get(identificador)



# -- Constantes de separacion arquitectonica -----------------------------

CORE_AUDIT_RUNTIME_TYPES = ['AuditRuntime']

SYSTEM_AUDIT_RUNTIME_TYPES = ['workspace_audit','tenant_audit','organization_audit','consumer_audit']

VERTICAL_AUDIT_RUNTIME_TYPES = ['legal_audit','medical_audit','business_audit','one_audit']

__all__ = ['AuditRuntime','CORE_AUDIT_RUNTIME_TYPES','SYSTEM_AUDIT_RUNTIME_TYPES','VERTICAL_AUDIT_RUNTIME_TYPES']
