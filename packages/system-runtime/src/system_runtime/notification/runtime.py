"""Runtime de Notification Runtime.

Materializa la comunicación gobernada del Core derivada de S5.8 y consolidada
en S5.9 §4.7. Notification es transversal: da a conocer hechos ya determinados
por el flujo sin participar en ellos, sin alterar el hecho comunicado y sin
devolver decisiones a los emisores (INV-01, INV-02, INV-06, S5.9 §4.7).

Responsabilidad única: conformar notificaciones con sus dimensiones declaradas,
clasificarlas por su categoría gobernada, distribuirlas lógicamente hacia su
destinatario, conservar su estado a lo largo de su ciclo propio y declarar su
resultado. No decide, no autoriza, no construye contexto, no resuelve
capacidades, no registra evidencia, no sustituye a Audit y no modifica el flujo
que lo origina. Los hechos llegan como ``NotificationFact`` opacos: Notification
no conoce dominios, productos ni verticales (INV-07) ni importa a los demás
módulos del Core.

Determinismo y unicidad (S5.8 §12.1, §12.4): toda comunicación del mismo hecho
bajo la misma base y categoría hacia el mismo destinatario produce la misma
notificación. El identificador se deriva determinísticamente de las dimensiones
declaradas de modo que la misma conformación no se multiplica (INV-10); no es
aleatorio ni dependiente del orden de inserción. La reiteración ante el mismo
hecho bajo distinta base origina una notificación nueva con su propia causa,
nunca la reapertura de la cerrada (S5.8 §12.4, INV-09).

Control de emisión (S5.8 §12.3, INV-08): solo se emite lo conformado bajo
categoría y destinatario autorizados por el gobierno. Lo no autorizado no se
emite y se declara con su causa. La distribución es gobernada: pone en
conocimiento sin ejecutar la continuación (S5.8 §6.3), y su fallo declara sin
reescribir el hecho (S5.8 §4, §15.4).

Solo biblioteca estándar. No depende de ningún producto ni de la pista paralela.
"""

from __future__ import annotations

import hashlib
from typing import Dict, FrozenSet, Optional

from system_runtime.notification.contract import (
    Notification,
    NotificationCategory,
    NotificationFact,
    NotificationOutcome,
    NotificationResolution,
    NotificationState,
)

_PREFIJO_IDENTIFICADOR = "ntf-"

_CATEGORIAS_GOBERNADAS: FrozenSet[NotificationCategory] = frozenset(
    NotificationCategory
)


class NotificationRuntime:
    """Comunicación conceptual gobernada del Core.

    Conforma y conserva las notificaciones de los hechos que el flujo le
    presenta. Es determinista: el identificador de una notificación se deriva de
    sus dimensiones declaradas, de forma que la misma conformación produce la
    misma comunicación sin multiplicarla (S5.8 §12.1, §12.4). No altera lo
    recibido: comunica tal como fue determinado, sin reinterpretarlo (DEC-02).

    El gobierno de emisión (S5.8 §12.3, INV-08) se declara al construir:
    ``categorias`` son las categorías autorizadas (por defecto, las cuatro
    gobernadas de S5.8 §5) y ``destinatarios`` son las posiciones lógicas
    autorizadas (por defecto, vacío: sin destinatario declarado no hay emisión).
    ``version`` es la versión de la formulación de categoría vigente al emitir,
    que cada notificación conserva sin reescritura (S5.8 §12.5).
    """

    def __init__(
        self,
        categorias: Optional[FrozenSet[NotificationCategory]] = None,
        destinatarios: Optional[FrozenSet[str]] = None,
        version: str = "1",
    ) -> None:
        # Registro conceptual en memoria: identificador -> notificación. La
        # unicidad del registro sostiene la consistencia (S5.8 §12.1), no una
        # coordinación posterior.
        self._notificaciones: Dict[str, Notification] = {}
        self._categorias: FrozenSet[NotificationCategory] = (
            categorias if categorias is not None else _CATEGORIAS_GOBERNADAS
        )
        self._destinatarios: FrozenSet[str] = (
            destinatarios if destinatarios is not None else frozenset()
        )
        self._version = version


    # -- Validación de dimensiones -------------------------------------------

    def _causa_invalida(self, hecho: Optional[NotificationFact]) -> Optional[str]:
        """Valida las dimensiones declaradas del hecho comunicable.

        Devuelve ``None`` si el hecho las posee todas; en otro caso devuelve la
        causa de su inadmisión. Fail-closed: no completa ni asume nada; toda
        dimensión ausente, vacía o de tipo incorrecto es causa de ``INVALID``
        (S5.8 §3, INV-05). Nunca se inventa un destinatario.
        """
        if hecho is None:
            return "hecho ausente"
        if not isinstance(hecho.origen, str) or not hecho.origen.strip():
            return "hecho sin origen"
        if (
            not isinstance(hecho.hecho_disparador, str)
            or not hecho.hecho_disparador.strip()
        ):
            return "hecho sin hecho disparador"
        if not isinstance(hecho.categoria, NotificationCategory):
            return "hecho sin categoria gobernada"
        if not isinstance(hecho.contenido, str) or not hecho.contenido.strip():
            return "hecho sin contenido"
        if (
            not isinstance(hecho.destinatario, str)
            or not hecho.destinatario.strip()
        ):
            return "hecho sin destinatario logico"
        return None

    # -- Identificador estable y opaco ---------------------------------------

    def _derivar_identificador(self, hecho: NotificationFact) -> str:
        """Deriva el identificador único de la comunicación por su contenido.

        Determinismo y unicidad (S5.8 §12.1, §12.4, §15.1, INV-10): la misma
        conformación —mismo origen, hecho, categoría, contenido y destinatario—
        deriva el mismo identificador; cualquier dimensión distinta deriva uno
        nuevo. Distingue, no describe (S5.8 §12.2).
        """
        origen, disparador, categoria, contenido, destinatario = hecho.dimensiones()
        materia = "|".join(
            (origen, disparador, categoria.value, contenido, destinatario)
        )
        digest = hashlib.sha256(materia.encode("utf-8")).hexdigest()
        return f"{_PREFIJO_IDENTIFICADOR}{digest}"

    # -- Emisión de comunicación ---------------------------------------------

    def emitir(self, hecho: Optional[NotificationFact]) -> NotificationResolution:
        """Emite un hecho comunicable como notificación gobernada.

        Realiza el flujo de comunicación de S5.8 §4: hecho → validación de
        dimensiones → conformación → clasificación → control de emisión →
        distribución lógica. No altera el hecho comunicado ni devuelve
        decisiones al emisor (S5.9 §4.7, INV-01, INV-02, INV-06).

        Fail-closed: un hecho sin dimensiones declaradas no genera notificación;
        se declara ``INVALID`` con su causa y nunca se reconstruye información
        faltante ni se inventa destinatario (INV-05). Lo conformado bajo
        categoría o destinatario no autorizados por el gobierno no se emite y se
        declara ``NOT_EMITTED`` con su causa (S5.8 §12.3, INV-08).

        Determinismo y duplicidad (S5.8 §12.1, §12.4, INV-10): la misma
        conformación deriva el mismo identificador; emitirla de nuevo no
        redistribuye — devuelve la ya conformada con ``DUPLICATE``. Lo cerrado no
        se reabre y lo expirado no se redistribuye (INV-09).
        """
        causa_invalida = self._causa_invalida(hecho)
        if causa_invalida is not None:
            return NotificationResolution(
                outcome=NotificationOutcome.INVALID, causa=causa_invalida
            )

        # El hecho posee todas sus dimensiones: corresponde evaluar su emisión.
        assert hecho is not None
        if hecho.categoria not in self._categorias:
            return NotificationResolution(
                outcome=NotificationOutcome.NOT_EMITTED,
                causa="categoria no autorizada por el gobierno",
            )
        if hecho.destinatario not in self._destinatarios:
            return NotificationResolution(
                outcome=NotificationOutcome.NOT_EMITTED,
                causa="destinatario logico no autorizado por el gobierno",
            )

        identificador = self._derivar_identificador(hecho)
        existente = self._notificaciones.get(identificador)
        if existente is not None:
            # Misma conformación: el hecho no origina dos comunicaciones
            # idénticas hacia su destinatario; se declara sin redistribuir
            # (INV-10, INV-09).
            return NotificationResolution(
                outcome=NotificationOutcome.DUPLICATE,
                causa="duplicidad detectada: no se redistribuye",
                notificacion=existente,
            )

        notificacion = self._conformar(hecho, identificador)
        self._notificaciones[identificador] = notificacion
        return NotificationResolution(
            outcome=NotificationOutcome.EMITTED, notificacion=notificacion
        )

    # -- Conformación y distribución lógica ----------------------------------

    def _conformar(
        self, hecho: NotificationFact, identificador: str
    ) -> Notification:
        """Conforma y distribuye lógicamente la notificación del hecho.

        La validación de dimensiones y el control de emisión ya se aplicaron
        antes de conformar; la notificación nace, por tanto, emitida y puesta a
        disposición de su destinatario lógico —su estado de distribución—, que
        es el estado en que Notification la entrega (S5.8 §3.5, §6.1, §6.2,
        §6.3). Distribuir no es ejecutar: pone en conocimiento sin llevar a cabo
        la continuación (S5.8 §6.3). Notification comunica lo determinado tal
        como llegó: no reinterpreta ninguna de sus dimensiones (S5.8 §3, DEC-02).
        """
        return Notification(
            identificador=identificador,
            origen=hecho.origen,
            hecho_disparador=hecho.hecho_disparador,
            categoria=hecho.categoria,
            contenido=hecho.contenido,
            destinatario=hecho.destinatario,
            estado=NotificationState.EN_DISTRIBUCION,
            version=self._version,
        )

    # -- Consulta gobernada -------------------------------------------------

    def consultar(self, identificador: str) -> Optional[Notification]:
        """Devuelve la notificación conformada por su identificador, si existe.

        Consulta gobernada: entrega la comunicación inmutable ya conformada,
        sin construirla sobre la marcha ni alterarla (S5.8 §12.2, INV-06).
        Fail-closed: un identificador ausente o vacío no devuelve nada.
        """
        if not isinstance(identificador, str) or not identificador.strip():
            return None
        return self._notificaciones.get(identificador)

    # -- Ciclo propio: cierre y expiración -----------------------------------

    def cerrar(self, identificador: str) -> Optional[Notification]:
        """Declara el cierre de una notificación distribuida (S5.8 §6.5).

        El cierre cumple la comunicación: fue distribuida y deja de estar
        disponible para redistribución. Una nueva comunicación ante el mismo
        hecho originaría una notificación nueva, nunca la reapertura
        (INV-09, S5.8 §12.4).

        Fail-closed: devuelve la notificación en estado ``CERRADA`` si su ciclo
        lo permite; ``None`` si no existe, no fue distribuida, ya está cerrada
        —no se reabre— o ya expirada —no se reactiva— (INV-09). Nunca altera el
        hecho comunicado (INV-06).
        """
        notificacion = self.consultar(identificador)
        if notificacion is None:
            return None
        if notificacion.estado is not NotificationState.EN_DISTRIBUCION:
            return None
        cerrada = Notification(
            identificador=notificacion.identificador,
            origen=notificacion.origen,
            hecho_disparador=notificacion.hecho_disparador,
            categoria=notificacion.categoria,
            contenido=notificacion.contenido,
            destinatario=notificacion.destinatario,
            estado=NotificationState.CERRADA,
            version=notificacion.version,
        )
        self._notificaciones[identificador] = cerrada
        return cerrada

    def expirar(self, identificador: str) -> Optional[Notification]:
        """Declara la expiración de una notificación no cerrada (S5.8 §6.6).

        La expiración retira gobernadamente la disponibilidad por agotamiento de
        su alcance lógico. Lo expirado no se redistribuye y no altera el hecho
        que lo originó; la expiración no extingue la constancia verificable que
        de dicho hecho conserva la auditoría (INV-06, INV-09, S5.8 §9).

        Fail-closed: devuelve la notificación en estado ``EXPIRADA`` si su ciclo
        lo permite; ``None`` si no existe o ya está cerrada o expirada
        (INV-09).
        """
        notificacion = self.consultar(identificador)
        if notificacion is None:
            return None
        if notificacion.estado is not NotificationState.EN_DISTRIBUCION:
            return None
        expirada = Notification(
            identificador=notificacion.identificador,
            origen=notificacion.origen,
            hecho_disparador=notificacion.hecho_disparador,
            categoria=notificacion.categoria,
            contenido=notificacion.contenido,
            destinatario=notificacion.destinatario,
            estado=NotificationState.EXPIRADA,
            version=notificacion.version,
        )
        self._notificaciones[identificador] = expirada
        return expirada





# -- Constantes de separacion arquitectonica -----------------------------

CORE_NOTIFICATION_RUNTIME_TYPES = ['NotificationRuntime']

SYSTEM_NOTIFICATION_RUNTIME_TYPES = ['workspace_notification','tenant_notification','organization_notification','consumer_notification']

VERTICAL_NOTIFICATION_RUNTIME_TYPES = ['legal_notification','medical_notification','business_notification','one_notification']

__all__ = ['NotificationRuntime','CORE_NOTIFICATION_RUNTIME_TYPES','SYSTEM_NOTIFICATION_RUNTIME_TYPES','VERTICAL_NOTIFICATION_RUNTIME_TYPES']
