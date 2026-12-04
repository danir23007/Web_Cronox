# BACK IN STOCK por tirada

En **Admin → Productos → Editar producto → tirada seleccionada → BACK IN STOCK**, el interruptor y la fecha se guardan con la ficha. Solo se permite desde el Lote 2, con validación en el servicio protegido por SUPERADMIN y una restricción PostgreSQL. Todos los lotes existentes y duplicados parten desactivados y sin fecha.

La fecha representa un día de Europe/Madrid. La vigencia comienza a las 00:00 de ese día y termina a las 00:00 del mismo día del mes siguiente, ajustado al último día si no existe (31 de enero → 28/29 de febrero). Se respeta el cambio de hora. Admin muestra caducidad y estado, y propone hoy al activar con existencias. Sin existencias ni fecha, el primer paso a stock disponible registra el día de Madrid. Un trigger cubre entradas y devoluciones de inventario; el guardado cubre tallas nuevas en la misma operación. La fecha se conserva al guardar, recibir más unidades o desactivar/reactivar. Se puede sustituir expresamente por otra fecha válida.

La API de catálogo y favoritos consulta la configuración del lote comercial activo y solo expone sus límites públicos cuando el producto está publicado y tiene stock comprable. Las tarjetas compartidas muestran el distintivo dentro de esos límites, con un temporizador para inicio/caducidad y comprobación al volver a una pestaña o restaurar una página. Catálogo, categorías y favoritos ya responden con `no-store`; se actualizan las versiones de los recursos compartidos. El distintivo no se añade a la compra en la ficha ni a los correos. No se modifican precios, reservas ni avisos de reposición.

BACK IN STOCK comparte presentación y posición responsive con ÚLTIMAS UNIDADES: solo texto, sin fondo ni relleno, en negro puro. Conserva el color habitual de ÚLTIMAS UNIDADES y tiene prioridad únicamente mientras sea visible. Al caducar, desactivarse o tener fecha futura, se muestra ÚLTIMAS UNIDADES si corresponde. El temporizador y los eventos de regreso/restauración de página actualizan ambos mensajes sin recargar. Los productos agotados conservan Agotado/Avisarme.

## Verificación reproducible

- `npm test --prefix cronox-backend -- --runInBand --silent`: suite general, incluidos calendario, lote activo y comportamiento DOM.
- `npm run test:back-in-stock:db --prefix cronox-backend`: base vacía y desechable en PostgreSQL loopback. Aplica la migración exacta sobre lotes de prueba, comprueba los bloqueos del Lote 1, activación previa al stock, recepción y actualización de existencias, independencia, ausencia de reinicios y duplicación. Borra la base en `finally`. No importa datos reales, crea pedidos ni envía correos.
- `npm run test:back-in-stock:browser`: Admin a 1440/390 px y tienda a 1440/390/320 px, con API simulada y tráfico externo bloqueado. Comprueba propuesta de fecha, conservación al reactivar, caducidad en una página abierta, enlace, Quick Add y geometría sin solapamientos. Capturas en `output/playwright/back-in-stock/`.
- Tipado frontend/backend, compilación y verificaciones del workflow `Deploy CRONOX`, incluidas exportaciones y seguridad de publicación.

## Publicación

La migración `20261204120000_lot_back_in_stock` solo añade metadatos, una restricción y un trigger. No actualiza históricos ni balances. Se despliega con el procedimiento existente: push verifica; `workflow_dispatch` con `publish=true` publica tras pasar CI, respaldo verificado y migraciones. Verificar salud pública, recursos contra el commit, metadatos públicos y acceso administrativo no autenticado, sin activar productos reales como prueba.
