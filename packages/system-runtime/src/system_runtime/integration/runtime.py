"""Runtime de Core Runtime Integration: la trayectoria completa del Core.

Materializa S5.9 §3 (flujo completo) encadenando los contratos
unidireccionales de los ocho módulos ya construidos (Etapas 1–8, S6.4–S6.11)
sin modificar ninguno de ellos. La integración NO agrega módulo determinante
ni responsabilidad nueva (S5.9 §7.6): solo sucede las determinaciones en el
orden gobernado y detiene con la causa del módulo titular ante cualquier
determinación no admisible, sin avanzar por defecto (S5.9 §8).

Propiedades garantizadas (S5.9 §6):

- GLOB-01: toda ejecución inicia en Gateway; sin su admisión no se invoca
  ningún módulo posterior ni se produce ninguna determinación.
- GLOB-02…GLOB-06: cada etapa es alcanzable solo desde la determinación
  positiva de su emisor; una determinación no admisible detiene la trayectoria
  en esa etapa con la causa emitida, y la etapa posterior no se invoca.
- GLOB-07: las determinaciones se conservan inmutables; el orquestador las
  transmite tal como fueron emitidas, sin traducción, adaptación ni
  reinterpretación (S5.9 §4.8). No se revalida lo ya validado.
- GLOB-11: Audit y Notification acompañan de forma transversal. Sus
  resoluciones se conservan en el resultado pero jamás condicionan la
  trayectoria: ante indisponibilidad se declara la falta con causa y se sigue
  sin detener (S5.9 §4.6–§4.7, §8).
- GLOB-12: la coherencia emana de la sucesión de contratos, no de
  coordinación: el orquestador no contiene lógica de negocio, ni de dominio,
  ni de resolución, ni de validación ajena.

Cierre de la trayectoria: la ejecución concluye en la resolución de
capacidad entregada al flujo (S5.9 §2, §3.8). La continuación del acto sobre
la capacidad resuelta pertenece a la realización posterior del Core y no a
esta arquitectura.

Solo biblioteca estándar. No importa de `backend/` ni de ninguna vertical.
"""

from __future__ import annotations

from typing import Any, List, Mapping, Optional

from system_runtime.integration.granted_execution import (
    GrantExecutionResult,
    GrantExecutionRuntime,
)

try:
    from system_runtime.authorization.contract import AuthorizationOutcome, AuthorizationRequest
    from system_runtime.authorization.runtime import AuthorizationRuntime
except ImportError:  # pragma: no cover
    AuthorizationOutcome = None
    AuthorizationRequest = None
    AuthorizationRuntime = None
try:
    from system_runtime.audit.contract import AuditEvent, AuditOutcome, AuditResolution
    from system_runtime.audit.runtime import AuditRuntime
except ImportError:  # pragma: no cover
    AuditEvent = None
    AuditOutcome = None
    AuditResolution = None
    AuditRuntime = None
from system_runtime.capability.contract import CapabilityRequest, CapabilityState
from system_runtime.capability.runtime import CapabilityRegistry
from system_runtime.consumer_registry.contract import ConsumidorSolicitado, ConsumerState
from system_runtime.consumer_registry.registry import ConsumerRegistry
from system_runtime.context.runtime import ContextRuntime
from system_runtime.gateway.gateway import Gateway
try:
    from system_runtime.identity.contract import IdentityReference
    from system_runtime.identity.runtime import IdentityRuntime
except ImportError:  # pragma: no cover
    IdentityReference = None
    IdentityRuntime = None
try:
    from system_runtime.notification.contract import (
        NotificationCategory,
        NotificationFact,
        NotificationOutcome,
        NotificationResolution,
    )
    from system_runtime.notification.runtime import NotificationRuntime
except ImportError:  # pragma: no cover
    NotificationCategory = None
    NotificationFact = None
    NotificationOutcome = None
    NotificationResolution = None
    NotificationRuntime = None

from system_runtime.integration.contract import (
    ContextoEnTrayectoria,
    ExecutionRequest,
    ExecutionResult,
    ExecutionStage,
)

_ORIGEN = "core-runtime"
_REFERENCIA_SIN_TRAZA = "sin-referencia"


class CoreRuntime:
    """Legacy policy pipeline retained during the grant migration.

    Protected requests use ejecutar with GrantExecutionRuntime. The previous
    policy trajectory remains available explicitly as ejecutar_legacy.
    """

    def __init__(
        self,
        gateway: Optional[Gateway] = None,
        consumidores: Optional[ConsumerRegistry] = None,
        identidades: Optional[IdentityRuntime] = None,
        contexto: Optional[ContextRuntime] = None,
        autorizacion: Optional[AuthorizationRuntime] = None,
        capacidades: Optional[CapabilityRegistry] = None,
        auditoria: Optional[AuditRuntime] = None,
        comunicacion: Optional[NotificationRuntime] = None,
    ) -> None:
        """Compone los ocho módulos del Core por inyección directa.

        Todos los parámetros son opcionales y, al omitirse, cada módulo nace
        con sus valores por defecto: los registros gobernados (consumidores,
        identidades, reglas y capacidades) nacen vacíos, nunca autocompletados
        (fail-closed). Las transversales (auditoría y comunicación) se
        inyectan para poder gobernar su emisión; se comparten entre copias
        gobernadas del runtime, de modo que la evidencia sobrevive a los
        cambios de registro (INV-7, GLOB-07).
        """
        self._gateway = gateway if gateway is not None else Gateway()
        self._consumidores = (
            consumidores if consumidores is not None else ConsumerRegistry()
        )
        self._identidades = (
            identidades if identidades is not None else IdentityRuntime()
        )
        self._contexto = contexto if contexto is not None else ContextRuntime()
        self._autorizacion = (
            autorizacion if autorizacion is not None else AuthorizationRuntime()
        )
        self._capacidades = (
            capacidades if capacidades is not None else CapabilityRegistry()
        )
        self._auditoria = auditoria if auditoria is not None else AuditRuntime()
        self._comunicacion = (
            comunicacion if comunicacion is not None else NotificationRuntime()
        )

    # ------------------------------------------------------------------ #
    # Registros gobernados (nunca automáticos)
    # ------------------------------------------------------------------ #

    def registrar_consumidor(
        self,
        identificador: str,
        estado: ConsumerState = ConsumerState.HABILITADO,
    ) -> "CoreRuntime":
        """Devuelve un runtime nuevo con el consumidor registrado (GLOB-02).

        El registro es explícito y gobernado: nunca automático. La gobernanza
        del Core decide qué consumidores existen; el runtime no los crea.
        """
        return self._nueva(
            consumidores=self._consumidores.registrar(identificador, estado)
        )

    def registrar_identidad(self, referencia: IdentityReference) -> "CoreRuntime":
        """Devuelve un runtime nuevo con la identidad registrada (GLOB-03)."""
        return self._nueva(identidades=self._identidades.registrar(referencia))

    def definir_regla(
        self, accion: str, decision: AuthorizationOutcome
    ) -> "CoreRuntime":
        """Devuelve un runtime nuevo con la regla gobernada definida (GLOB-06)."""
        return self._nueva(
            autorizacion=self._autorizacion.definir_regla(accion, decision)
        )

    def registrar_capacidad(
        self,
        identificador: str,
        estado: CapabilityState = CapabilityState.VIGENTE,
        version: str = "1.0",
        nombre: Optional[str] = None,
    ) -> "CoreRuntime":
        """Devuelve un runtime nuevo con la capacidad registrada (GLOB-05)."""
        return self._nueva(
            capacidades=self._capacidades.registrar(
                identificador, estado, version, nombre
            )
        )

    def _nueva(self, **modulos: object) -> "CoreRuntime":
        """Copia gobernada: los módulos se sustituyen por inyección.

        Los registros cambian solo por declaración gobernada (S5.9 §7); las
        transversales se comparten para que la evidencia y las comunicaciones
        acumuladas sobrevivan a un cambio de registro (INV-7).
        """
        return CoreRuntime(
            gateway=modulos.get("gateway", self._gateway),
            consumidores=modulos.get("consumidores", self._consumidores),
            identidades=modulos.get("identidades", self._identidades),
            contexto=modulos.get("contexto", self._contexto),
            autorizacion=modulos.get("autorizacion", self._autorizacion),
            capacidades=modulos.get("capacidades", self._capacidades),
            auditoria=modulos.get("auditoria", self._auditoria),
            comunicacion=modulos.get("comunicacion", self._comunicacion),
        )

    # ------------------------------------------------------------------ #
    # Ejecución de la trayectoria completa (S5.9 §3)
    # ------------------------------------------------------------------ #

    def ejecutar(
        self,
        runtime_request: Mapping[str, Any],
        grant_runtime: GrantExecutionRuntime,
    ) -> GrantExecutionResult:
        """Run the protected path through GrantVerifier and an injected executor."""
        return grant_runtime.execute(runtime_request)

    def ejecutar_legacy(self, peticion: Optional[ExecutionRequest]) -> ExecutionResult:
        """Ejecuta la trayectoria completa del Core de extremo a extremo.

        Sucesión exacta (S5.9 §3): Gateway → Consumer Registry → Identity →
        Context → Authorization → Capability Registry, con Audit constatando
        cada determinación y Notification comunicando la posición de cierre.
        Cada etapa solo es alcanzada desde la determinación positiva de su
        emisor; una determinación no admisible detiene la trayectoria con la
        causa emitida por el módulo titular (S5.9 §8), sin invocar etapas
        posteriores y sin avanzar por defecto.

        Audit y Notification acompañan sin condicionar (GLOB-11): sus
        resoluciones se conservan en el resultado; su indisponibilidad se
        declara con causa y no detiene el flujo.
        """
        solicitud = getattr(peticion, "solicitud", None)
        referencia = getattr(solicitud, "referencia", None) or _REFERENCIA_SIN_TRAZA
        destinatario = getattr(peticion, "destinatario", None)
        referencia_consumidor = getattr(peticion, "referencia_consumidor", None)
        referencia_identidad = getattr(peticion, "referencia_identidad", None)
        accion = getattr(peticion, "accion", None)
        capacidad = getattr(peticion, "capacidad", None)

        constancias: List[AuditResolution] = []
        momento = 0

        def constatar(tipo: str, causa: str, resultado: str) -> None:
            nonlocal momento
            momento += 1
            constancias.append(
                self._constatar(tipo, causa, resultado, referencia, momento)
            )

        def cerrar(
            etapa: Optional[ExecutionStage],
            resultado_final: str,
            consumo=None,
            identidad=None,
            contexto=None,
            decision=None,
            capacidad=None,
        ) -> ExecutionResult:
            # El cierre asegura INV-7 (toda ejecución admisible deja al menos
            # una constancia final verificable) y la comunicación da a conocer
            # la posición alcanzada sin alterarla (S5.9 §3.9, GLOB-08).
            if etapa is None:
                causa_cierre = "resolución de capacidad entregada al flujo"
                resultado_cierre = "completada"
                etapa_comunicada = ExecutionStage.CAPABILITY
            else:
                causa_cierre = (
                    f"trayectoria detenida en {etapa.value} sin avanzar por defecto"
                )
                resultado_cierre = "detenida"
                etapa_comunicada = etapa
            constatar("cierre", causa_cierre, resultado_cierre)
            return ExecutionResult(
                referencia_ejecucion=referencia,
                admision=admision,
                consumo=consumo,
                identidad=identidad,
                contexto=contexto,
                decision=decision,
                capacidad=capacidad,
                detencion=etapa,
                constancias=tuple(constancias),
                comunicacion=self._comunicar(
                    referencia, etapa_comunicada, resultado_final, destinatario
                ),
            )

        # Etapa 1 — Gateway: frontera única (GLOB-01). Ninguna ejecución nace
        # fuera de su admisión; sin ella no se invoca ningún módulo posterior.
        admision = self._gateway.admitir(solicitud)
        constatar(
            "admision",
            admision.causa or "solicitud admitida en la frontera única",
            admision.outcome.value,
        )
        if not admision.admitida:
            return cerrar(ExecutionStage.GATEWAY, admision.outcome.value)

        # Etapa 2 — Consumer Registry: constancia de consumo (GLOB-02). La
        # frontera se entrega como continuación controlada, nunca como
        # solicitud cruda (S5.9 §4.1).
        consumo = self._consumidores.resolver(
            ConsumidorSolicitado(
                admision=admision.continuacion(),
                referencia_consumidor=referencia_consumidor,
            )
        )
        constatar(
            "consumo",
            consumo.causa or "constancia de consumidor resuelta",
            consumo.outcome.value,
        )
        if not consumo.resuelto:
            return cerrar(
                ExecutionStage.CONSUMER_REGISTRY,
                consumo.outcome.value,
                consumo=consumo,
            )

        # Etapa 3 — Identity: afirmación de la identidad activa (GLOB-03). La
        # constancia de consumo se entrega como condición de la interacción
        # (S5.9 §4.2); la identidad se afirma sin registrar consumo.
        identidad = self._identidades.resolver(consumo, referencia_identidad)
        constatar(
            "identidad",
            identidad.causa or "afirmación de identidad activa",
            identidad.estado.value,
        )
        if not identidad.identificada:
            return cerrar(
                ExecutionStage.IDENTITY,
                identidad.estado.value,
                consumo=consumo,
                identidad=identidad,
            )

        # Etapa 4 — Context: composición del contexto único (GLOB-04). Las dos
        # determinaciones se entregan tal como fueron emitidas; el módulo
        # decide su aptitud, sin que el orquestador revalide nada (S5.9 §4.3).
        contexto = self._contexto.construir(
            ContextoEnTrayectoria(consumo=consumo, identidad=identidad)
        )
        constatar(
            "contexto",
            contexto.causa or "contexto declarado apto",
            contexto.outcome.value,
        )
        if not contexto.apto:
            return cerrar(
                ExecutionStage.CONTEXT,
                contexto.outcome.value,
                consumo=consumo,
                identidad=identidad,
                contexto=contexto,
            )

        # Etapa 5 — Authorization: juicio de admisibilidad sobre el contexto
        # apto (GLOB-04, GLOB-06). El contexto se lee sin modificarlo; una
        # decisión no favorable detiene la trayectoria y la etapa posterior no
        # se invoca (S5.9 §4.4, §3.6).
        decision = self._autorizacion.autorizar(
            AuthorizationRequest(accion=accion, contexto=contexto)
        )
        constatar("decision", decision.causa, decision.outcome.value)
        if not decision.autorizada:
            return cerrar(
                ExecutionStage.AUTHORIZATION,
                decision.outcome.value,
                consumo=consumo,
                identidad=identidad,
                contexto=contexto,
                decision=decision,
            )

        # Etapa 6 — Capability Registry: resolución de la capacidad
        # correspondiente (GLOB-05, S5.9 §4.5). La trayectoria de
        # determinación concluye aquí: la resolución —resuelta o no— se
        # entrega al flujo como cierre del diseño runtime (S5.9 §2, §3.7,
        # §3.8); la ausencia de correspondencia se declara con su causa sin
        # elegir entre candidatas.
        resolucion = self._capacidades.resolver(
            CapabilityRequest(decision=decision, referencia=capacidad)
        )
        constatar("capacidad", resolucion.causa, resolucion.outcome.value)
        return cerrar(
            None,
            resolucion.outcome.value,
            consumo=consumo,
            identidad=identidad,
            contexto=contexto,
            decision=decision,
            capacidad=resolucion,
        )

    # ------------------------------------------------------------------ #
    # Trayectorias transversales: Audit y Notification (S5.9 §3.9)
    # ------------------------------------------------------------------ #

    def _constatar(
        self,
        tipo: str,
        causa: str,
        resultado: str,
        referencia: str,
        momento: int,
    ) -> AuditResolution:
        """Constata transversalmente una determinación ya emitida (§4.6).

        El evento porta las cinco dimensiones opacas de S5.7 §3: Audit lo
        constata tal como fue emitido, sin reinterpretarlo. Transversal: la
        constancia jamás habilita ni deniega continuaciones (GLOB-11). Ante
        indisponibilidad de Audit se declara la constancia ausente con su
        causa, sin detener la trayectoria (S5.9 §8).
        """
        evento = AuditEvent(
            tipo=tipo,
            causa=causa,
            resultado=resultado,
            referencia=referencia,
            momento=momento,
        )
        try:
            return self._auditoria.registrar(evento)
        except Exception as exc:  # GLOB-11: declarar sin detener.
            return AuditResolution(
                outcome=AuditOutcome.INVALID,
                causa=f"auditoría indisponible: {exc}",
            )

    def _comunicar(
        self,
        referencia: str,
        etapa: ExecutionStage,
        resultado: str,
        destinatario: Optional[str],
    ) -> NotificationResolution:
        """Comunica transversalmente la posición de cierre de la ejecución.

        El hecho porta las dimensiones de S5.8 §3 bajo la categoría gobernada
        ``DE_ESTADO``: da a conocer la posición alcanzada por la ejecución sin
        alterarla (GLOB-08). Sin destinatario declarado Notification declara lo
        no comunicado con su causa; jamás se inventa un destinatario. Ante
        indisponibilidad se declara la comunicación ausente sin detener el
        flujo (S5.9 §8).
        """
        hecho = NotificationFact(
            origen=_ORIGEN,
            hecho_disparador=referencia,
            categoria=NotificationCategory.DE_ESTADO,
            contenido=f"{etapa.value}: {resultado}",
            destinatario=destinatario or "",
        )
        try:
            return self._comunicacion.emitir(hecho)
        except Exception as exc:  # GLOB-11: declarar sin detener.
            return NotificationResolution(
                outcome=NotificationOutcome.INVALID,
                causa=f"comunicación indisponible: {exc}",
            )



# -- Constantes de separacion arquitectonica -----------------------------

CORE_INTEGRATION_RUNTIME_TYPES = ['CoreRuntime']

SYSTEM_INTEGRATION_RUNTIME_TYPES = ['workspace_integration','tenant_integration','organization_integration','consumer_integration']

__all__ = ['CoreRuntime','CORE_INTEGRATION_RUNTIME_TYPES','SYSTEM_INTEGRATION_RUNTIME_TYPES']
