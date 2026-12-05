# Eliminación de códigos de descuento

Implementación local preparada, sin commit, push ni despliegue. No se han eliminado ni modificado códigos reales. Se conservan los cambios previos del workspace correspondientes al mapa y estadísticas.

## Comportamiento

Cada fila tiene Eliminar inmediatamente después de Activar/Desactivar. La confirmación identifica el código con el texto solicitado, Cancelar y Eliminar, foco inicial en Cancelar, cierre por Escape/fondo y contención del foco. Durante la petición se bloquean la confirmación y las acciones de esa fila. Si falla, la fila permanece y el error aparece dentro de la confirmación y en el panel. Si termina, se elimina la fila y se consultan nuevamente los resultados con la búsqueda y el filtro actuales, incluso si la búsqueda todavía estaba esperando su debounce. Las respuestas antiguas del listado no pueden restaurar una fila eliminada. En móvil la tabla permite desplazamiento horizontal, sin comprimir los textos ni separar el orden de las acciones.

La ruta DELETE existente antes solo cambiaba isActive y permitía reactivar el código. Ahora guarda deletedAt e isActive=false. Se conserva siempre la identidad del código, incluso sin usos: evita reutilizar su texto y que un carrito o snapshot antiguo lo confunda con una promoción nueva. No se borran relaciones, pedidos, importes históricos, estadísticas ni registros de uso. Listado habitual y exportación de Códigos/Usos excluyen los eliminados; los pedidos históricos conservan su descuento. La edición y activación requieren deletedAt=null. La migración añade además una restricción que impide que un código marcado como eliminado esté activo.

Se mantienen JwtAuthGuard, AdminGuard y RolesGuard y la política actual de CRONOX que permite gestionar códigos a ADMIN y SUPERADMIN. USER, FRIEND y peticiones sin autenticación se rechazan. La eliminación y su auditoría promo.delete se confirman en la misma transacción; repetir la eliminación no añade auditorías. Los controles existentes de CSRF del cliente API siguen utilizándose.

## Sesiones pendientes y pagos confirmados

La aplicación de códigos y los puntos de reutilización, presencia, inicio de pago y reserva bancaria comprueban la eliminación. Las reservas nuevas toman un bloqueo compartido del código: la eliminación espera a las que estaban creando su snapshot y el reconciliador podrá encontrarlas.

Tras marcar el código, DELETE invoca el reconciliador existente para los intentos pendientes. La marca persistida también los incorpora al escaneo periódico del mismo worker, aunque aún no hayan caducado: recupera interrupciones del servidor y fallos temporales del proveedor. Se reutilizan sus reintentos, cancelación idempotente y conservación de stock reservado hasta confirmar la cancelación. Las transferencias pendientes se cancelan siguiendo ese mismo flujo.

Un pago ya confirmado no se cancela ni se reescribe. Si una confirmación iniciada antes gana la carrera con la cancelación de Stripe, el flujo firmado conserva su descuento y registra su uso, aunque el webhook llegue después del borrado. Un pago en procesamiento que el proveedor aún no permita cancelar conserva la reserva y sigue en conciliación; no se libera stock ni se descarta un cobro real.

## Archivos de esta tarea

- `cronox-front/admin.html`: confirmación, tabla móvil y versión de admin.js.
- `cronox-front/assets/admin.js`: botón, diálogo, bloqueo, errores y actualización del listado.
- `cronox-backend/prisma/schema.prisma` y `prisma/migrations/20261204170000_promo_code_deletion/migration.sql`: marca de borrado y restricción de inactividad.
- `cronox-backend/src/admin/promo-codes/admin-promo-codes.service.ts`: eliminación, auditoría, filtros y protección de edición.
- `cronox-backend/src/admin/exports/admin-exports.service.ts`: exclusión de eliminados.
- `cronox-backend/src/orders/orders.service.ts`: validación, coordinación de reservas y recuperación de intentos pendientes.
- `cronox-backend/src/payments/payments.module.ts`: exportación del reconciliador existente para reutilizarlo.
- `cronox-backend/src/payments/bank-transfer.service.ts`: permite cancelar una reserva aunque su código se haya eliminado; reanudación e instrucciones pendientes siguen pasando por la validación del código.
- `cronox-backend/scripts/test-promo-deletion-db.cjs` y `cronox-backend/package.json`: prueba PostgreSQL aislada y comando.
- `cronox-backend/src/frontend/admin-promo-deletion.dom.spec.ts`: cancelar, activos/inactivos, dobles pulsaciones, filtros y fallo recuperable.
- Pruebas adaptadas: `admin-promo-codes.service.spec.ts`, `admin-fixed-pagination.spec.ts`, `admin-exports.filters.spec.ts`, `orders.service.spec.ts` y `black-friday-discounts.spec.ts`.

## Verificación

La integración crea y elimina una base PostgreSQL vacía en loopback. Ejercita la migración, DELETE a través de Nest y sus permisos reales (solo la autenticación se simula), códigos activos/inactivos/utilizados, pedidos y archivos financieros históricos idénticos antes/después, usos conservados, filtros/exportaciones, rechazo de edición/activación/recreación, doble eliminación, aplicación directa y snapshots pendientes. Simula fallo del proveedor y recuperación posterior para tarjeta y transferencia; no llama a Stripe real ni envía correo.

La prueba DOM utiliza el HTML y JavaScript reales. La revisión visual con Playwright CLI utiliza exclusivamente un servidor local con API simulada, a 1440 y 390 píxeles. Capturas e informes quedan en `output/playwright/promo-deletion/`, ignorado por Git.

Resultados: **357 suites y 3.812 pruebas superadas** en la suite general. Tras cerrar también el acceso de reanudación bancaria se repitieron sus seis suites relacionadas: **95 pruebas superadas**, además de la integración PostgreSQL completa. Pasaron los typechecks de Admin/backend, ambas compilaciones, las 59 pruebas de exportaciones, sus comprobaciones de artefactos y rutas compiladas, la comprobación de seguridad de publicación y `git diff --check`.

```powershell
npm.cmd run test:promo-deletion:db --prefix cronox-backend
npm.cmd test --prefix cronox-backend -- --runInBand --silent
npm.cmd run admin:typecheck
npm.cmd run typecheck --prefix cronox-backend
npm.cmd run admin:build
npm.cmd run build:compiled --prefix cronox-backend
npm.cmd run test:exports:ci --prefix cronox-backend
npm.cmd run smoke:exports:artifacts --prefix cronox-backend
npm.cmd run smoke:exports:compiled --prefix cronox-backend
node .github/scripts/check-checkout-release-safety.cjs
git diff --check
```

## Publicación pendiente

Aplicar la migración `20261204170000_promo_code_deletion`, regenerar Prisma y publicar backend y panel mediante el procedimiento habitual. Mantener el worker de reservas activo para los reintentos del proveedor. La migración añade una columna inicialmente nula y una restricción; no elimina códigos ni cambia pedidos existentes. Después se debe comprobar producción con un código de prueba autorizado. Esta tarea no aplica la migración productiva ni publica archivos.
