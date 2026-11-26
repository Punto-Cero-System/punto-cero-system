"""Implementación de Gateway Runtime: la frontera única de ingreso del Core.

Materializa el comportamiento definido por S5.9 §3.2 y §4.1: Gateway gobierna la
admisión y su responsabilidad TERMINA en admitir o en declarar la no admisión.

Propiedades garantizadas (S5.9 §5, invariantes GLOB-01/GLOB-02):

- **Frontera única:** es la única puerta de entrada válida al flujo.
- **Sin dominio:** no resuelve identidad, no autoriza, no conoce capacidades, no
  ejecuta lógica de negocio, no almacena decisiones.
- **Fail-closed:** ante información insuficiente o inválida rechaza, no continúa,
  no completa información faltante ni improvisa resolución.
- **Determinista:** la misma solicitud bajo las mismas condiciones produce la misma
  decisión de admisión.
- **Sin estado:** no conserva nada entre invocaciones; cada admisión es
  independiente y no introduce dependencias de retorno ni circulares.

Agnóstico a tecnologías y neutral de dominio: no importa del producto
(`backend/`) ni de ninguna vertical.
"""

from __future__ import annotations

from typing import Optional

from system_runtime.gateway.contract import AdmissionOutcome, AdmissionResult, Solicitud


class Gateway:
    """Frontera única de ingreso del Core (Etapa 1).

    Implementa el contrato interno :class:`GatewayContract`. Su única operación,
    :meth:`admitir`, evalúa si una solicitud puede franquear la frontera. No
    resuelve consumidores ni identidades: eso corresponde a etapas posteriores
    (Etapas 2–3), aún no implementadas, a las que Gateway apunta solo por
    contrato, nunca por implementación.
    """

    def admitir(self, solicitud: Optional[Solicitud]) -> AdmissionResult:
        """Evalúa la admisión de ``solicitud`` aplicando fail-closed.

        Reglas de admisión (mínimas y verificables):

        - Si no se presentó solicitud (``None``), se rechaza: no hay nada que
          admitir y Gateway no inventa una solicitud.
        - Si la solicitud no porta un ``cuerpo`` con forma de mapeo, se rechaza:
          es una estructura inválida y Gateway no completa información faltante.
        - En cualquier otro caso, la solicitud es admisible. Gateway NO valida
          identidad, permisos ni capacidades — eso no es su responsabilidad.

        Args:
            solicitud: la solicitud presentada, o ``None`` si no hay ninguna.

        Returns:
            Un :class:`AdmissionResult` con el resultado y, en caso de rechazo,
            la causa. Nunca lanza ante entradas inválidas: las rechaza.
        """
        if solicitud is None:
            return AdmissionResult(
                outcome=AdmissionOutcome.REJECTED,
                solicitud=self._solicitud_vacia(),
                causa="ausencia de solicitud",
            )

        cuerpo = solicitud.cuerpo
        # Fail-closed: sin un cuerpo de tipo mapeo no hay estructura admisible.
        # No se completa ni se reinterpreta lo presentado.
        if not _es_mapeo(cuerpo):
            return AdmissionResult(
                outcome=AdmissionOutcome.REJECTED,
                solicitud=solicitud,
                causa="solicitud sin cuerpo estructurado admisible",
            )

        return AdmissionResult(
            outcome=AdmissionOutcome.ADMITTED,
            solicitud=solicitud,
            causa=None,
        )

    @staticmethod
    def _solicitud_vacia() -> Solicitud:
        """Construye una solicitud vacía para acompañar un rechazo por ausencia.

        Gateway no almacena la solicitud inexistente; solo fabrica un portador
        vacío e inmutable para que el resultado sea un valor completo y trazable.
        """
        return Solicitud(cuerpo={}, referencia=None)


def _es_mapeo(valor: object) -> bool:
    """Determina si ``valor`` tiene forma de mapeo de clave a valor.

    Se acepta cualquier mapeo en solo lectura (``Mapping``). No se exige un tipo
    concreto de datos para no acoplar la frontera a una tecnología ni a un modelo
    físico (S6.3-C: independencia tecnológica, cero dependencias).
    """
    from collections.abc import Mapping as _Mapping

    return isinstance(valor, _Mapping)


# -- Constantes de separacion arquitectonica -----------------------------

CORE_GATEWAY_RUNTIME_TYPES = ['Gateway']

SYSTEM_GATEWAY_RUNTIME_TYPES = ['workspace_gateway','tenant_gateway','organization_gateway','consumer_gateway']

__all__ = ['Gateway','CORE_GATEWAY_RUNTIME_TYPES','SYSTEM_GATEWAY_RUNTIME_TYPES']
