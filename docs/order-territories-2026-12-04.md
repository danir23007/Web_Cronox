# Compras online, mapa y estadísticas

## Estado y causa demostrada

Cambios preparados en el workspace, sin commit, push ni despliegue. La migración nueva tampoco se ha aplicado en producción. La conciliación de datos autorizada sí se ha aplicado exclusivamente a los metadatos territoriales del #49, con revisión y auditoría.

La lectura de producción encontró 31 pedidos confirmados: uno online y 30 manuales. Ninguno carecía de `FinanceArchive`. El #49 estaba `PAID`, pagado el 27/11/2026, con una unidad, línea de 77 €, envío y descuento cero. Existían un único archivo financiero y un evento de pago confirmado. Los valores territoriales comunicados coincidían con su dirección histórica; se comprobaron mediante booleanos sin imprimir datos personales.

El clasificador anterior trataba cualquier texto provincial no reconocido junto a un CP válido como una contradicción. Por ello, «Oviedo» en el campo provincial impedía aprovechar 33009 y la venta quedaba en `unknownSpain`. No faltaba el ingreso financiero ni era necesario enviar el pedido: fallaba su asignación provincial.

También se encontraron diferencias de sincronización: Mapa no adjuntaba las operaciones de posventa que utiliza Finanzas; ambos podían omitir períodos con solo posventa posterior al último evento del archivo; el panel abierto no refrescaba nuevas compras online.

## Corrección preparada

- Se reutilizan las 52 provincias, 19 comunidades y alias del catálogo INE. Un CP español válido resuelve la provincia cuando el texto está vacío o no pertenece al catálogo. Una provincia/comunidad reconocida que contradiga ese CP permanece sin asignar. No se inventa un municipio. Los ceros iniciales se conservan; se acepta la conversión sin pérdida de un número de cinco dígitos, pero no se rellena uno de cuatro. Países contradictorios o desconocidos no se adivinan; los extranjeros quedan fuera del mapa español.
- `shippingTerritory` contiene solo grupo, códigos, motivo genérico y origen, sin destinatario, domicilio, contacto, localidad ni CP completo. Un trigger de inserción de `FinanceArchive` captura el destino desde la dirección histórica del pedido dentro de la transacción de pago. No depende del retorno del cliente ni de una tarea asíncrona. Conserva la idempotencia existente del archivo y los eventos.
- Las asignaciones válidas guardadas, especialmente las manuales, prevalecen y sobreviven al borrado del pedido. Si un archivo antiguo no tiene metadatos se usa la dirección del pedido, nunca el perfil o IP. Una dirección histórica perdida queda sin asignar con motivo, pero la venta sigue contando.
- Admin → Mapa → operaciones incluye **Corregir destino**. `PATCH /api/admin/map/orders/:id/territory` usa los permisos existentes de Mapa/Finanzas, valida códigos y revisión, conserva la dirección original y registra revisión/auditoría. El DTO no acepta importes ni direcciones. Las ventas físicas mantienen la ubicación del punto y su exclusión del canal online.
- Mapa y Finanzas comparten los candidatos temporales de posventa y el cálculo histórico. Se conservan Europe/Madrid, límite final exclusivo en la siguiente medianoche, reembolsos acumulados idempotentes, unidades repuestas solo con evidencia y costes/lotes originales. Un índice por fecha de posventa acompaña esta consulta.
- Se reutiliza el pulso del administrador de 60 segundos para refrescar Mapa y Finanzas visibles. Cambios físicos/correcciones, cambios de pestaña y notificaciones entre pestañas también refrescan. Los endpoints siguen con `private, no-store`; no existen agregados materializados que reconstruir. Se actualizan las versiones de los recursos administrativos.

## Conciliación real y protección de efectos

Vista previa revisada: una actualización territorial, cero ventas sin archivo. Plan `feaa4a18af5c1c702b4d75caf5888f37c2bf867d5ad233a6a197534cbbe0e7c5`.

Aplicación: #49 → **33 Asturias / 03 Principado de Asturias**; archivo único, revisión 1 → 2 y una auditoría `ORDER_TERRITORY_RECONCILED`. La dirección original permanece intacta. Las huellas de pedidos, líneas, costes históricos, stock de variantes/tiradas/asignaciones, eventos de pago, efectos de checkout, correo y cifras financieras no cambiaron. Una consulta independiente mediante el conector confirmó códigos, revisión, unicidad e importes. La inspección posterior propuso cero cambios. La segunda ejecución real terminó con **0 actualizaciones**, sin nuevas revisiones ni auditorías y con los mismos datos protegidos y cola de trabajo.

El trigger instalado `circle_finance_changed` encola trabajo incluso por cambios de metadatos. `territoryOnlyWrite` toma los bloqueos de pedido existentes y excluye brevemente a escritores/consumidores de esa cola; restaura únicamente el efecto auxiliar de su propia transacción antes del commit. No desactiva triggers ni publica tareas adicionales y conserva la versión y fecha de cualquier trabajo previo. Un fallo revierte la transacción. Se ensayó con los triggers reales y una conexión observadora: las entradas sin commit no eran visibles y no quedó trabajo añadido al confirmar.

La herramienta es preview por defecto. `--production` identifica exclusivamente el proyecto CRONOX configurado. `--apply` exige el hash de una vista previa fresca, rechaza planes desactualizados y conserva las correcciones manuales válidas. Si encuentra ventas sin archivo exige una revisión adicional, en vez de volver a ejecutar confirmaciones de pago. Los informes privados sin direcciones ni contactos están en `output/playwright/order-territories/`, ignorado por Git.

## Verificación y límites

Con código local y datos reales en conexión de solo lectura se compararon Mapa y Finanzas para **27/11/2026** y **01/01–04/12/2026 (Este año)**, en ambas divisiones: el #49 aparece en Asturias con una unidad, 77 € y 41,85 € de beneficio, coste histórico 35,15 €. Coinciden los totales generales de facturación, beneficio y unidades netas. En Este año: 58 operaciones, 146 unidades netas, 6.272 € de facturación y 1.422,52 € de beneficio según las reglas existentes, incluidos puntos y gastos registrados. Es código local sobre lecturas reales, no el endpoint productivo actualizado.

La interfaz local se revisó con esos informes y con fixtures a 1440/390 px: ambas divisiones, las cuatro métricas, día del #49 y Este año. El editor manual se ejercita exclusivamente sobre una respuesta simulada.

Resultados: integración territorial PostgreSQL completada y base desechable eliminada; cinco pruebas de navegador con fixtures y cuatro comprobaciones adicionales con informes reales de solo lectura. La regresión PostgreSQL/Nest de estadísticas presenciales también pasó: exclusiones, reintentos concurrentes, devoluciones y puntos físicos conservan sus criterios. Pasaron las 59 pruebas de exportaciones, sus comprobaciones de artefactos/rutas, ambos typechecks, las compilaciones de Admin y backend, la correspondencia del SQL generado con el catálogo y el control de seguridad de publicación. Estos comandos solo verifican; no publican.

La ejecución final de la suite general terminó correctamente: **356 suites y 3.807 pruebas**, sin fallos.

```powershell
npm test --prefix cronox-backend -- --runInBand --silent
npm run test:order-territories:db --prefix cronox-backend
npm run test:order-territories:browser
node cronox-backend/scripts/build-map-territory-migration.cjs --check
npm run admin:typecheck
npm run typecheck --prefix cronox-backend
npm run admin:build
npm run build:compiled --prefix cronox-backend
```

La integración crea y elimina una base vacía en PostgreSQL loopback. Cubre captura transaccional, invitado y transferencia, pendientes excluidos, eventos repetidos, estados logísticos, equivalencia SQL/TypeScript, 52 prefijos, contradicciones/extranjero, reembolsos, posventa fuera del período de pago, medianoches/cambio de hora, doble conciliación, conservación de costes/dirección/correcciones y cola auxiliar intacta. La suite general incluye regresiones de ventas físicas.

## Pendiente para producción

El código que sirve el mapa sigue siendo el anterior: **no se afirma que la interfaz productiva ya muestre el #49 en Asturias**. Quedan la publicación autorizada del código y la migración `20261204150000_historical_order_territory` para la captura automática futura, mediante el procedimiento normal del repositorio. Después habrá que verificar el endpoint y panel productivos en ambos períodos. Los metadatos históricos ya conciliados se reutilizarán; no es necesario tocar de nuevo pagos, stock o direcciones.
