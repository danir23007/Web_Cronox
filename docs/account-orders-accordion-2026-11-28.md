# Mi cuenta → Pedidos: tarjetas compactas

Cambio limitado a la pestaña Pedidos y a la proyección autorizada de
`GET /api/me/orders`. No cambia compras, pagos, autenticación, navegación,
estadísticas, correos ni las otras pestañas. No requiere migraciones de esquema
ni modificaciones de pedidos existentes.

La antigua tabla se convertía en bloques verticales en móvil. Ahora cada pedido
es una tarjeta con cuatro columnas en todos los anchos: número, fecha,
seguimiento y total. Todas empiezan cerradas. El botón nativo que cubre el
resumen tiene foco visible, `aria-expanded`, `aria-controls` y flecha reversible.
El enlace de seguimiento es un control independiente, fuera del botón. El
detalle permanece en la misma tarjeta; no cambia la URL. Se conserva también el
historial de eventos, las devoluciones/cambios y la exclusión de estadísticas.

Los estilos están en `profile-orders.css`, cargado solo por `profile.html`;
`profile.js?v=40` evita reutilizar el código anterior en caché. El ajuste específico
de 320 px mantiene fecha e importe habituales completos, reservando más espacio
para el estado de envío y permitiendo su salto de línea.

## Datos históricos y autorización

- La consulta sigue filtrando exclusivamente por el `userId` autenticado. El
  controlador conserva `JwtAuthGuard` y no acepta un propietario enviado por el
  navegador. El historial de seguimiento sigue exigiendo el mismo propietario.
- Se proyectan `OrderItem.title`, `unitPrice`, `lineTotal`, `quantity` y únicamente
  `productName`/`imageUrl` del snapshot original. Nunca se consulta el producto ni
  la variante actuales, sus precios, ofertas o tiradas. No salen costes privados,
  lotes, notas internas, referencias de pago ni datos de otros clientes.
- La talla y, cuando consta, el color se extraen del descriptor de variante
  guardado en el título de la compra. No se inventan variantes ausentes. El
  nombre original se mantiene aunque cambie o se retire el producto del catálogo.
- Si no existe una miniatura histórica o deja de estar accesible, se usa el
  marcador de producto no disponible; no se sustituye por una foto actual.
- Subtotal, descuentos, envío, impuestos y total son los importes persistidos.
  La comparación de esos importes identifica impuestos incluidos o añadidos;
  si el registro no permite determinarlo, se indica la ausencia del dato. No se
  recalcula ningún precio ni se aplica un tipo fiscal actual.
- Orden descendente por `purchasedAt`, con `createdAt` como alternativa y número
  como desempate. Cancelados, reembolsados, entregados, devueltos e incidencias
  conservan su presentación real; no se convierten en pendientes de enviar.

## Validación

- Pruebas unitarias de proyección histórica, importes de línea no derivados de
  multiplicaciones, tallas/color, productos modificados/eliminados, ausencia de
  snapshots, impuestos y eliminación de campos privados.
- HTTP aislado con controlador y servicio reales e identidades de prueba:
  propietarios diferentes, parámetros de propietario ignorados, anónimo 401 y
  seguimiento ajeno 404. La verificación de credenciales se sustituye en esta
  prueba; no es un login real de cliente.
- Pruebas DOM de estado vacío, orden temporal, apertura/cierre, enlaces fuera del
  botón, contenido escapado y estados de envío. Regresiones del perfil y del
  seguimiento existente.
- Chromium: 12 combinaciones (320/375/390/1440 px × vacío/un pedido/varios), sin
  desplazamiento horizontal ni desbordamiento de los cuatro bloques. Ratón,
  toque emulado, Enter, Espacio, foco visible, enlace independiente y carga del
  historial de seguimiento. Productos múltiples, nombres largos, descuentos,
  miniatura ausente y estado terminal.
- Compilaciones frontend/backend, TypeScript y batería general. El workflow
  `Deploy CRONOX` ejecuta de nuevo sus comprobaciones obligatorias antes de
  publicar; su resultado y commit se entregan en el cierre de la tarea.

Las capturas en `output/account-orders/` usan datos ficticios y los estilos y
scripts reales. No se han creado compras reales ni enviado correos. El toque es
emulado; no se verifican dispositivos físicos, lectores de pantalla ni una sesión
productiva autenticada de cliente. La comprobación pública posterior contrasta
el HTML/JS/CSS desplegados y el rechazo de acceso anónimo a la API.
