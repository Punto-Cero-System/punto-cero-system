# F · Login y Workspace · PARTIAL

One superó 81 pruebas seleccionadas de firma, verificación y registro de Workspace. El ensayo de Core verificó login nativo y sesiones después de restaurar y reiniciar. Se rechazaron membresía, licencia, tenant y capacidad no vigentes. El registro de One no habilita acceso general a las tres verticales.

Vertical | Prueba y corrección | Límite
---|---|---
Legal | 26 pruebas del asistente y composición. Dos casos nuevos fallaban antes de rechazar organización y tenant explícitamente discrepantes en el acceso remoto | La composición local conserva la identidad histórica. Falta la sesión federada hasta la interfaz autorizada
Medical | 37 pruebas del adaptador. Cinco regresiones por respuestas malformadas o contradictorias quedaron corregidas | Declaración de consumidor sin admisión real. Validar la aplicación efectiva de la decisión antes de exponer datos
Business | 47 pruebas y TypeScript. Se descarta la concesión tardía tras una denegación más reciente y se ocultan detalles privados | Sin alta operativa en el registro de One. No se habilitó su entrada universal

Los cuatro frontends compilaron. Faltan las tres pruebas completas de navegador con permisos positivos y negativos, módulos, widgets, navegación, cierre de sesión y aislamiento entre clientes. Se mantuvieron entradas propias y datos de dominio sin crear otro Workspace.
