"""Contrato interno de Notification Runtime.

Define las estructuras conceptuales que materializan la comunicación gobernada
del Core, derivadas de S5.8 y consolidadas en S5.9 §4.7.

Notification Runtime SOLO da a conocer hechos ya determinados por el flujo:
conforma notificaciones, las clasifica, las distribuye lógicamente hacia su
destinatario, conserva su estado y declara su resultado. NO decide, NO autoriza,
NO construye contexto, NO resuelve capacidades, NO registra evidencia, NO
sustituye a Audit y NO modifica el flujo que lo origina. Es transversal:
comunica determinaciones ya emitidas sin participar en ellas (S5.9 §4.7,
INV-01, INV-02).

Una notificación posee las dimensiones declaradas de S5.8 §3: origen, hecho
disparador, categoría, contenido conceptual y destinatario lógico. La
conformación es única por hecho, base y destinatario (S5.8 §12.1, §12.4); sin
hecho no hay comunicación (INV-05); sin categoría y destinatario autorizados no
hay emisión (INV-08). Su ciclo es propio e independiente del flujo (S5.8 §3.5,
§6): lo cerrado no se reabre y lo expirado no se redistribuye (INV-09).

Agnóstico a tecnologías y neutral de dominio: solo biblioteca estándar; no
depende de ningún producto ni de ninguna actividad concreta, ni de los otros
módulos del Core (los hechos llegan como datos opacos).
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Optional, Protocol, Tuple


class NotificationCategory(Enum):
    """Categorías conceptuales de notificación (S5.8 §5).

    Cuatro categorías gobernadas, sin asociar a actividades concretas. Ninguna
    otorga capacidad de juzgar, resolver o ejecutar: la categoría orienta la
    lectura, no el poder de lo comunicado (S5.8 §5).

    - ``INFORMATIVA``: da a conocer que un hecho ha ocurrido, sin requerir
      actuación determinada. Sitúa, no mueve.
    - ``OPERACIONAL``: da a conocer que corresponde una continuación a cargo de
      otra posición. Propone sin ordenar.
    - ``DE_ESTADO``: da a conocer la posición alcanzada por una ejecución o una
      comunicación. Sincroniza conocimiento, no altera estados ajenos.
    - ``DE_AVISO``: da a conocer una condición que requiere atención gobernada.
      Advierte sin decidir.
    """

    INFORMATIVA = "informativa"
    OPERACIONAL = "operacional"
    DE_ESTADO = "de_estado"
    DE_AVISO = "de_aviso"


class NotificationState(Enum):
    """Estado de una notificación en su ciclo propio (S5.8 §3.5, §6).

    El estado pertenece a la comunicación, no al hecho: el avance de la
    notificación no altera el evento que la originó (S5.8 §3.5). El ciclo es
    lineal hacia su cierre o expiración: lo cerrado no se reabre y lo expirado
    no se redistribuye (INV-09).

    - ``CONFORMADA``: origen, hecho, categoría, contenido y destinatario
      declarados en su creación (S5.8 §6.1).
    - ``EMITIDA``: declaración gobernada de disponibilidad para distribución
      (S5.8 §6.2).
    - ``EN_DISTRIBUCION``: puesta a disposición hacia su destinatario lógico
      (S5.8 §6.3). Es el estado en que Notification entrega la notificación.
    - ``CERRADA``: cumplió su comunicación; deja de estar disponible para
      redistribución (S5.8 §6.5).
    - ``EXPIRADA``: retiro gobernado de disponibilidad por agotamiento de su
      alcance lógico (S5.8 §6.6).
    """

    CONFORMADA = "conformada"
    EMITIDA = "emitida"
    EN_DISTRIBUCION = "en_distribucion"
    CERRADA = "cerrada"
    EXPIRADA = "expirada"


class NotificationOutcome(Enum):
    """Determinación posible de la emisión de una notificación.

    Cuatro estados deterministas, derivados del ciclo de S5.8 §6, del control
    de emisión de S5.8 §12.3 y de la duplicidad de S5.8 §12.4:

    - ``EMITTED``: el hecho superó la conformación y el control de emisión; la
      notificación quedó emitida y distribuida lógicamente hacia su
      destinatario.
    - ``NOT_EMITTED``: la notificación no está bajo categoría o destinatario
      autorizados por el gobierno; no se emite y se declara con su causa
      (INV-08). Ninguna urgencia sustituye la autorización de gobierno.
    - ``DUPLICATE``: el mismo hecho bajo la misma base, categoría y destinatario
      ya fue conformado; se declara sin redistribuir (INV-10, INV-09).
    - ``INVALID``: el hecho no superó la validación de dimensiones declaradas.
      Fail-closed: no se genera notificación y se declara con su causa; nunca se
      reconstruye información ni se inventa destinatario (INV-05).
    """

    EMITTED = "emitted"
    NOT_EMITTED = "not_emitted"
    DUPLICATE = "duplicate"
    INVALID = "invalid"


@dataclass(frozen=True)
class NotificationFact:
    """Hecho comunicable presentado para ser dado a conocer.

    Porta las dimensiones que toda notificación declara (S5.8 §3). Notification
    no las reinterpreta: comunica lo determinado tal como fue emitido por el
    flujo (S5.8 §3.3, DEC-02).

    Atributos:
        origen: módulo y posición del flujo cuyo hecho se da a conocer;
          sitúa sin responsabilizar de más (S5.8 §3.1).
        hecho_disparador: evento del flujo cuya ocurrencia amerita darlo a
          conocer —resolución, decisión, construcción, declaración,
          finalización— (S5.8 §3.2). Sin hecho disparador no hay notificación
          (INV-05). Es opaco para Notification: distingue, no describe dominio.
        categoria: categoría declarada bajo la cual se propone comunicar el
          hecho (S5.8 §5).
        contenido: formulación gobernada de lo sucedido para su conocimiento
          —qué ocurrió, bajo qué causa y con qué resultado—; reproduce fielmente
          lo determinado sin reinterpretarlo (S5.8 §3.3).
        destinatario: posición lógica del Core o de su continuación a la que
          corresponde conocer lo sucedido; lógico, no nominal (S5.8 §3.4).
    """

    origen: str
    hecho_disparador: str
    categoria: NotificationCategory
    contenido: str
    destinatario: str

    def dimensiones(self) -> Tuple[str, str, NotificationCategory, str, str]:
        """Devuelve las dimensiones del hecho en orden canónico y estable."""
        return (
            self.origen,
            self.hecho_disparador,
            self.categoria,
            self.contenido,
            self.destinatario,
        )


@dataclass(frozen=True)
class Notification:
    """Notificación conformada: comunicación inmutable de un hecho determinado.

    Una notificación es la unidad de comunicación del Core (S5.8 §3). Es
    inmutable una vez conformada: ni corrección, ni actualización, ni
    reescritura. Pertenece a su hecho y nunca se reutiliza para otro (S5.8
    §6.1). El estado avanza solo por transiciones gobernadas del ciclo propio
    (S5.8 §6, INV-09); el avance de la comunicación no altera el hecho
    comunicado (INV-06).

    Atributos:
        identificador: identificador único, estable y opaco que distingue esta
          comunicación de cualquier otra. Distingue, no describe; se deriva de
          las dimensiones declaradas y no se reasigna jamás (S5.8 §12.2).
        origen: módulo y posición del flujo de origen (S5.8 §3.1).
        hecho_disparador: hecho que originó la comunicación (S5.8 §3.2).
        categoria: categoría gobernada bajo la cual fue emitida (S5.8 §5).
        contenido: formulación gobernada de lo sucedido, sin reinterpretación
          (S5.8 §3.3).
        destinatario: posición lógica destinataria del conocimiento
          (S5.8 §3.4).
        estado: posición de la notificación en su ciclo propio (S5.8 §3.5).
        version: versión de la formulación de su categoría al momento de
          emitirse, conservada sin reescritura (S5.8 §12.5).
    """

    identificador: str
    origen: str
    hecho_disparador: str
    categoria: NotificationCategory
    contenido: str
    destinatario: str
    estado: NotificationState
    version: str

    @property
    def distribuida(self) -> bool:
        return self.estado is NotificationState.EN_DISTRIBUCION


@dataclass(frozen=True)
class NotificationResolution:
    """Determinación emitida por Notification ante un hecho presentado.

    Atributos:
        outcome: uno de los cuatro estados de :class:`NotificationOutcome`.
        causa: motivo cuando la determinación no es ``EMITTED``; ``None`` en
          otro caso. Lo no autorizado y lo inválido se declaran con causa
          (S5.8 §6.2, §12.3).
        notificacion: la comunicación afectada; presente para ``EMITTED`` y
          ``DUPLICATE`` (en este caso, la ya conformada, sin redistribución).
    """

    outcome: NotificationOutcome
    causa: Optional[str] = None
    notificacion: Optional[Notification] = None

    @property
    def emitida(self) -> bool:
        return self.outcome is NotificationOutcome.EMITTED

    def comunicacion(self) -> Notification:
        """Devuelve la notificación emitida hacia su destinatario lógico.

        Fail-closed: invocar esto sobre una determinación no emitida es un
        error, pues garantiza que nunca se entrega comunicación sin notificación
        emitida.
        """
        if not self.emitida or self.notificacion is None:
            raise ValueError(
                f"No existe notificacion emitida: {self.causa}"
            )
        return self.notificacion


class NotificationContract(Protocol):
    """Contrato de comunicación gobernada del Core.

    Declara las operaciones de Notification: emitir un hecho comunicable como
    notificación (con conformación, clasificación y control de emisión previos),
    consultar una notificación por su identificador estable, y cerrar o expirar
    una notificación dentro de su ciclo propio. Notification nunca devuelve
    decisiones al flujo: comunica sin decidir (S5.9 §4.7, S5.8 §14).
    """

    def emitir(self, hecho: Optional["NotificationFact"]) -> "NotificationResolution":
        """Emite un hecho comunicable como notificación gobernada."""
        ...

    def consultar(self, identificador: str) -> Optional["Notification"]:
        """Devuelve la notificación conformada por su identificador, si existe."""
        ...

    def cerrar(self, identificador: str) -> Optional["Notification"]:
        """Declara el cierre de una notificación distribuida, sin reapertura."""
        ...

    def expirar(self, identificador: str) -> Optional["Notification"]:
        """Declara la expiración de una notificación no cerrada, sin redistribución."""
        ...



# -- Constantes de separacion arquitectonica -----------------------------

CORE_NOTIFICATION_TYPES = ['NotificationCategory','NotificationState','NotificationOutcome','NotificationFact','Notification','NotificationResolution','NotificationContract']

SYSTEM_NOTIFICATION_TYPES = ['workspace_notification','tenant_notification','organization_notification','consumer_notification']

VERTICAL_NOTIFICATION_TYPES = ['legal_notification','medical_notification','business_notification','one_notification']

__all__ = ['NotificationCategory','NotificationState','NotificationOutcome','NotificationFact','Notification','NotificationResolution','NotificationContract','CORE_NOTIFICATION_TYPES','SYSTEM_NOTIFICATION_TYPES','VERTICAL_NOTIFICATION_TYPES']
