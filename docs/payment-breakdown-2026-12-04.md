# CAJA por método de pago: posición, datos y conciliación

Implementación preparada en el workspace. Sin commit, push ni despliegue. Esta corrección no requiere una migración ni modifica datos históricos. Se conservan las tareas anteriores del workspace.

## Causa comprobada con datos reales

El resumen anterior consultaba exclusivamente `RegisterSale`, mientras que Resultados utiliza `FinanceArchive` y el libro `PointEntry`. La lectura de producción encontró **cero RegisterSale**, **31 archivos financieros/pedidos** y **31 ventas de puntos**. Por eso las tres categorías antiguas devolvían cero incluso cuando sí había ventas. No era únicamente la ausencia de «Otros».

Los métodos reales de pedidos manuales incluyen OTHER, CASH, EXTERNAL_CARD y BANK_TRANSFER; el pedido online tiene paymentMethod nulo. En puntos hay OTHER, BANK_TRANSFER, CASH, EXTERNAL_CARD y 14 ventas con método vacío. Los archivos financieros antiguos no guardan paymentMethod. Para el pedido online, el evento `charge.succeeded` acredita método `card`, aunque su PaymentIntent también admitiese Bizum y otros métodos. Una lista de métodos admitidos no demuestra cuál se utilizó.

Se reprodujeron **7 ventas y 307,00 €** en el intervalo **05/11–04/12/2026**, origen Todos, EUR. Con el código local sobre transacciones productivas verificadas como READ ONLY:

| Categoría | Ventas | Facturación neta de productos |
|---|---:|---:|
| Tarjeta · Stripe | 1 | 77,00 € |
| Bizum | 0 | 0,00 € |
| Efectivo | 0 | 0,00 € |
| Otros | 6 | 230,00 € |
| Total | 7 | 307,00 € |

En 01/01–04/12/2026: 58 ventas y 6.272,00 €. Tarjeta: 5 / 224,50 €; Efectivo: 4 / 113,00 €; Otros: 49 / 5.934,50 €; Bizum: cero. Se revisaron ambos intervalos con todos los orígenes y con cada punto individual. La suma de categorías coincide con ventas y facturación del informe en las 16 combinaciones consultadas.

Estas comprobaciones ejecutan código local sobre lecturas reales; **no afirman que el endpoint o panel productivos ya sirvan la corrección**. No se realizaron cobros, reembolsos, cambios de stock ni conciliaciones que escriban datos.

## Criterio y deduplicación

El bloque informa **facturación neta de productos, sin envío**, igual que Resultados del periodo. No representa efectivo físico disponible ni cobro bruto incluido el envío. Incluye los descuentos históricos y los ajustes fechados de devoluciones/reembolsos. Comisiones y gastos de puntos afectan al beneficio, no se restan otra vez de esta facturación. Los reembolsos no añaden una venta; un día con solo devoluciones puede mostrar cero ventas e importe negativo.

- El cálculo usa los mismos archivos financieros, eventos normalizados por `attachAfterSales`, costes históricos y libro de puntos que Resultados, dentro de la misma transacción RepeatableRead y con los mismos filtros. No suma registros de pago o stock como ventas adicionales.
- Un archivo por orderId es la identidad canónica del pedido. Cuando un pedido está vinculado a una venta del libro de puntos se excluye del recorrido de pedidos y se cuenta desde ese libro. Las líneas/unidades no multiplican ventas. Las correcciones y traslados de fecha de puntos conservan su criterio contable existente.
- Los cuatro grupos se calculan utilizando las mismas funciones financieras que el total. La respuesta verifica que su suma concilie con facturación y número de ventas. Un desacuerdo provoca un error explícito, en lugar de servir cifras incongruentes.
- Los webhooks repetidos no se suman como cobros: el pedido sigue siendo único y los reembolsos acumulados conservan su tratamiento idempotente. Se mantiene la conciliación existente entre devoluciones manuales y reembolsos del proveedor.
- La evidencia explícita del método real de un cobro procesado de Stripe prevalece sobre su proveedor o enum genérico. Se consulta únicamente el tipo efectivo; nunca `payment_method_types`. Bizum y otros métodos de Stripe no se convierten en tarjeta por ser Stripe. Evidencia contradictoria queda en Otros.
- Para pedidos sin esa evidencia se usa el método explícito de RegisterSale, el método conservado en el snapshot si lo hubiera y el método guardado en el pedido histórico. El libro de puntos utiliza el estado de su venta, también para sus devoluciones y correcciones. No se consulta el perfil del cliente.
- STRIPE por sí solo, valores vacíos/nulos, desconocidos, BANK_TRANSFER y cualquier método sin correspondencia con tarjeta/Bizum/efectivo se agrupan en Otros. Si ya no existe evidencia del método de un archivo antiguo, también queda en Otros; la venta y su importe no se pierden y no se inventa el método.
- Las cantidades se mantienen en céntimos enteros y se reutiliza el reparto histórico de descuentos. El periodo se evalúa en Europe/Madrid; cada medianoche se resuelve independientemente en cambios de hora. La consulta de moneda no incluye ventas de puntos EUR dentro de otra moneda.

Un reembolso parcial del proveedor con varios productos/envío y sin reparto histórico suficiente puede dejar la facturación afectada como **No disponible**. Se conserva esa incertidumbre contable existente en el total y en su categoría, sin repartir importes inventados ni convertirlos en cero. Las devoluciones con líneas históricas conocidas conservan su reparto.

## Interfaz y actualización

Home coloca una sola tarjeta CAJA justo antes del Calendario. Dinero la coloca después de Resultados del periodo y antes de Resultados por producto. La explicación del periodo y sus avisos permanecen dentro del bloque de resultados. La tarjeta tiene márgenes de 16 px arriba y abajo y su lista ya no hereda los 185 px de altura mínima de otras listas.

Un mismo renderizador presenta siempre Tarjeta · Stripe, Bizum, Efectivo y Otros, incluso a cero. Ambos paneles consumen `/api/admin/finance`, sin caché, con periodo/origen/punto/moneda comunes. La búsqueda de productos sigue afectando únicamente a la tabla. Cambiar de vista consulta los datos vigentes; las respuestas obsoletas quedan descartadas por la revisión de carga existente.

Se mantienen el pulso del administrador, el aviso de cambios de puntos, visibilidad y notificaciones entre pestañas. Confirmar una venta de CAJA o una devolución ahora emite el mismo aviso de estadísticas y actualiza la revisión compartida. Los paneles ocultos se consultan al abrirlos; los pagos online se recogen en el siguiente pulso visible y en la siguiente consulta.

## Archivos de esta tarea

- `cronox-front/assets/admin-finance.js`: renderizador común, posición y explicación.
- `cronox-front/assets/admin-shell.css`: márgenes y altura de la tarjeta.
- `cronox-front/assets/admin-register.js` y `admin-after-sales.js`: avisos tras confirmación/recuperación.
- `cronox-front/admin.html`: versiones de recursos actualizadas.
- `cronox-backend/src/admin/finance/payment-breakdown.ts`: clasificación y desglose compartidos.
- `cronox-backend/src/admin/finance/admin-finance.service.ts`: mismo conjunto de operaciones para Resultados y CAJA, filtros y conciliación.
- `cronox-backend/src/admin/finance/financial-calculations.ts`: criterio compartido de venta/fecha de cobro.
- `cronox-backend/src/admin/points/point-report.ts`: lectura del método del estado histórico de la venta.
- `cronox-backend/scripts/review-payment-breakdown.cjs`: revisión de datos reales en transacciones READ ONLY verificadas, incluso detrás del pooler.
- `cronox-backend/scripts/test-payment-breakdown-db.cjs` y `cronox-backend/package.json`: integración desechable y comando.
- Pruebas: `payment-breakdown.spec.ts`, `admin-finance-history.spec.ts`, `order-historical-cost.spec.ts`, `admin-map.spec.ts` y `frontend/admin-finance.dom.spec.ts`.

## Verificación

La integración PostgreSQL crea y elimina una base vacía en loopback. Comprueba los cuatro métodos, datos ausentes, ocho ventas con varias líneas/unidades, un pedido representado también en RegisterSale/puntos, Stripe/Bizum real frente a métodos permitidos, reintentos, reembolsos acumulados repetidos parciales/completos, devolución de punto, anulación manual, cambio logístico, precios de catálogo deliberadamente diferentes, descuentos con céntimos, envío excluido, USD/EUR, orígenes, punto vacío, búsqueda y ambos límites del día de 23 horas en Madrid. Las huellas antes/después confirman que los informes no escriben datos de negocio.

Las pruebas DOM comprueban posición, unicidad, cuatro categorías, igualdad Home/Dinero con filtros y recargas, lectura sin caché y actualización por aviso entre pestañas. La revisión de navegador utiliza el HTML, CSS y JavaScript locales con informes agregados de solo lectura, a 1440 y 390 px, en ambas vistas: sin desbordamiento de página, márgenes de 16 px, altura mínima de lista cero y calendario inmediatamente después de CAJA en Home. Evidencia privada en `output/playwright/payment-breakdown/`, ignorada por Git.

Pasaron también la integración de compras presenciales, ambos typechecks, compilaciones de Admin/backend, 59 pruebas de exportaciones, sus comprobaciones de artefactos/rutas y el control de seguridad de publicación. La suite general y sus resultados finales quedan en `output/playwright/payment-breakdown/final-jest.log`.

La suite general terminó correctamente: **358 suites y 3.836 pruebas**, sin fallos. Las comprobaciones específicas de clasificación, cálculo financiero y panel se repitieron después de los últimos ajustes menores de presentación y protección de eventos sin referencia de pago.

Pendiente: publicar código y recursos y verificar después el endpoint/panel productivos. Esta tarea no aplica migraciones ni publica archivos.
