# Contraste de marca en correos (28/11/2026)

La exportación negra de `build-order-mail-logos.cjs` aplanaba el canal alfa sobre
`#f7f7f5`: el rectángulo formaba parte del PNG. El WEBP de origen también contenía
RGB de compresión en el contorno. Las variantes nuevas conservan exactamente el
alfa del original y usan RGB negro o blanco puro, sin fondo añadido. Se conserva
el recorte de 522 × 135 de pedidos y el distinto de 522 × 132 de bienvenida.

Las publicaciones de configuración de contraseña examinadas en producción tienen
fondo `#0b0b0b`, con logo blanco. Por tanto, el fondo claro recibido no corresponde
a su HTML original. Gmail elimina `prefers-color-scheme`; el intercambio anterior
de imágenes no cubría su conversión automática. Referencia primaria:
https://developers.google.com/workspace/gmail/design/css#dark-theme

`mail-brand-contrast.ts` se aplica después de sanear el HTML, tanto en el renderer
como en la composición final del pie, compartidos por administrador y transporte.
Selecciona variantes según la superficie heredada de cada imagen, manteniendo los
pares complementarios de pedidos/pie. La bienvenida conserva su propio original
y el icono blanco sobre la parte oscura de su fotografía. No se sustituyen fotos,
ilustraciones, fondos, textos ni logos de terceros, ni se introducen cabeceras.

El HTML declara `light only` para desactivar la inversión automática documentada
de Gmail. Se distingue esta protección de una preferencia editorial light-only:
las paletas oscuras explícitas ya existentes de pedidos/pie siguen emparejadas con
sus PNG. Se duplican sus reglas para los indicadores `data-ogsc`/`data-ogsb` de
Outlook. Las superficies existentes que contienen recursos usan su mismo color
como capa de pintura; no hay placas en las imágenes ni filtros o JavaScript en
el correo. Los PNG nuevos tienen nombres versionados para evitar cachés previas.

## Actualización de publicaciones

Ejecutar desde `cronox-backend` del checkout productivo después del despliegue:

```
node scripts/update-mail-brand-contrast.cjs plan
node scripts/update-mail-brand-contrast.cjs apply HASH_REVISADO
```

El inventario revisado contiene 120 borradores y 70 publicaciones. La transacción
serializable bloquea las tablas de plantillas/publicaciones/versiones y contrasta
la huella completa antes de escribir. Modifica únicamente documento/HTML y la
revisión de borrador. Cada publicación recibe una versión nueva derivada de su
propio snapshot activo, conservando todos los demás campos y su clave exacta.
No activa publicaciones ausentes, no publica borradores pendientes, no modifica
versiones históricas ni MIME ya congelados y no envía correo. Deja auditoría
`EMAIL_BRAND_CONTRAST_UPDATE` y comprueba conservación de campos y slots e
idempotencia antes de confirmar la transacción.

Publicaciones del inventario:

| Buzón | Finalidad | Círculos/slot existente |
| --- | --- | --- |
| INFO | Campaña Black Friday | I–V, claves de familia independientes |
| NOREPLY | Cesta abandonada, acceso newsletter, recuperar contraseña, reposición | I–V |
| NOREPLY | Promoción de círculo | II–V |
| NOREPLY | Bienvenida | slot global existente de I |
| NOREPLY | Configurar contraseña, cuenta existente | I, II, V |
| NOREPLY | Configurar contraseña, cuenta nueva | I, II |
| ORDERS | Confirmación, entregado, en reparto, devuelto, enviado | I–V |
| ORDERS | Incidencia | I, II, IV, V y slot global existente de III |
| SUPPORT | Ticket recibido | II–V y slot global existente de I |

## Verificación

- Pruebas de alfa idéntico al original, PNG transparente y RGB puro; dimensiones,
  enlaces, estilos y ausencia de cabeceras nuevas. Matriz de fondos independientes.
- 70 publicaciones renderizadas con datos ficticios mediante el renderer y pie
  reales; 280 casos Chromium (1440/390 px, claro/oscuro), 1400 imágenes visibles,
  sin errores de carga o selección de variante en esa ejecución.
- 16 casos de combinaciones claro/oscuro por zona y dos simulaciones de los
  indicadores de Outlook. Capturas móviles de contraseña y confirmación, y de
  confirmación en escritorio, en `output/mail-brand-contrast/` (artefactos locales).
- La comprobación de transparencia es sobre los bytes de imagen. Las pruebas de
  navegador son simulaciones; no equivalen a Gmail, Apple Mail ni Outlook reales.
  No se ha enviado correo de prueba ni reenviado pedidos. La compatibilidad de
  cada versión de esos clientes requiere validación real aparte.
- Despliegue mediante `Deploy CRONOX`, `workflow_dispatch`, `publish=true`; se
  conserva el controlador productivo, su respaldo verificado y sus guardias.
  El resultado y la comprobación HTTP pública se registran en el informe final.
