# Publicación conjunta de Administración · 05/12/2026

El usuario autoriza expresamente commit, push a main, migraciones y despliegue conjunto de eliminación de códigos, mapa/territorios y CAJA por método de pago. Este registro sustituye el estado «pendiente de publicar» de los informes de implementación del 04/12; no presupone que el despliegue haya terminado.

## Alcance revisado

El conjunto incluye código funcional de backend y frontend, esquema Prisma, las dos migraciones nuevas y sus pruebas. En el mapa se publican el clasificador CP/INE, los metadatos territoriales, lectura con prioridad a asignaciones históricas/manuales, corrección auditada, selección temporal compartida, integración de posventa y refresco del panel. No se publica únicamente documentación o pruebas.

Cupones incluye deletedAt y su restricción, DELETE/auditoría, exclusión de listados y exportaciones, protección de edición/reactivación y validación de sesiones pendientes de tarjeta y transferencia. CAJA utiliza el archivo financiero y el libro de puntos con clasificación compartida, cuatro categorías, filtros, conciliación y posición/espaciado solicitados. Los avisos y versiones de recursos compartidos contienen los cambios de las tres tareas. No se han identificado cambios ajenos dentro de los archivos pendientes; los artefactos privados de output permanecen excluidos.

## Estado previo verificado

- Main local/remoto y producción: `3d58b0330621097559e7bd81e0b3ed2499fbb43c`.
- Únicas migraciones locales sin aplicar: `20261204150000_historical_order_territory` y `20261204170000_promo_code_deletion`. CAJA no requiere una propia.
- #49: snapshot territorial Asturias 33 / comunidad 03, revisión 2. Se comprobará por lectura; no se repetirá la conciliación histórica.
- Las integraciones PostgreSQL de las tres funcionalidades se repitieron juntas, con datos sintéticos, y pasaron; todas eliminaron sus bases desechables.
- Catálogo/SQL territorial, guardia de secretos/sandbox, recursos aprobados y 18 controles Node del despliegue: correctos. La simulación npm de estos últimos necesitó acceso local fuera del sandbox.
- La última suite general de aplicación pasó con 358 suites / 3.836 pruebas. El workflow deberá validar de nuevo el commit exacto, tipos, builds, exportaciones y pruebas del controlador en Linux. El ensayo Python del controlador en Windows tiene dependencias Unix/permisos de enlaces y no sustituye el gate Linux; no se modifican esas pruebas ni se omite el gate.

## Procedimiento

Push a main para CI; esperar su éxito en el SHA exacto. Después una solicitud Deploy CRONOX (`workflow_dispatch`, publish=true) sobre ese main. El controlador instalado conserva el orden: preflight → mantenimiento → parada de escritores → respaldo y restauración aislada comparada → instalación/build/Prisma → migraciones → arranque pausado y gates → activación/reapertura → comprobación pública.

No se ejecutarán db push, seed, reset, conciliaciones históricas con escritura ni acciones de pago, correo, stock o logística. Solo se permite crear/eliminar un cupón temporal para la comprobación administrativa autorizada, sin compras ni usos reales. El acceso autenticado del panel depende de una sesión administrativa normal; no se fabrican sesiones ni se rebajan permisos.

Los resultados y el enlace del despliegue se comunicarán tras verificar su finalización, las migraciones, la identidad de código/recursos servidos y las consultas productivas. Evidencia privada de las comprobaciones en output, sin credenciales ni datos personales.

## Ajuste detectado por el primer CI Linux

El commit inicial `73ddea8c` pasó 3.835 pruebas y falló únicamente la correspondencia exacta del SQL territorial: `Intl.DisplayNames` devolvía alias de países diferentes según la versión de ICU del runner. Se fija el catálogo ya revisado de 1.206 alias como datos compartidos del proyecto. El clasificador y el generador SQL consumen ahora el mismo catálogo estable; la migración revisada conserva exactamente su contenido. Se mantiene la comprobación de correspondencia y se añade una prueba que deshabilita las consultas a ICU. No se había iniciado despliegue ni aplicado migraciones cuando se detectó el fallo.

El segundo CI pasó 3.837 pruebas, incluidos los nuevos controles de ICU. El build detectó que el cargador VM del generador de mapas no resolvía la importación del catálogo. El generador y la vista previa territorial comparten ahora un cargador offline limitado al módulo de datos revisado. Se verifica también ese recorrido en la prueba de portabilidad y en el build completo. No se elimina ningún gate de CI.
