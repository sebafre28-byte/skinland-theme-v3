# Navidad 2026 · plan de datos

Estado leído de Shopify el 2026-12-05. Campaña activada el 2026-12-05 con OK de Sebastián ("activa todo lo que propones menos kits y rutinas").

## Qué cambia

| Paso | Archivo | Qué hace | Se ve en la tienda |
|---|---|---|---|
| 1 | HECHO el 2026-12-05, solo 13 productos | Precio Navidad y "Antes" (compare_at) = precio normal de hoy, en los 13 productos sueltos de la tabla de abajo. Los 6 kits y rutinas y los 4 productos con Pack x2 (NIDA crema, 345, Madeca, Celimax) NO cambiaron de precio | El precio baja en todo el sitio y en el checkout |
| 1b | HECHO el 2026-12-05 | Etiqueta `navidad-2026-precio` en esos 13 productos | Es la que usa el tema para el sticker "−X%" y "Antes" |
| 1c | HECHO el 2026-12-05 | Descuento automático "Pack x2 Madeca Cream": de $2.495 a $5.495 por unidad, para que cobre 2 por $44.990 (lo anunciado) | Verificado en el carrito: 2 Madeca = $44.990 |
| 2 | HECHO el 2026-12-05 | Etiqueta `navidad-2026` en los 23 productos | Nada por sí sola (la usan las colecciones del paso 3b) |
| 3 | HECHO el 2026-12-05 | Colección manual "Navidad" (gid://shopify/Collection/494582071487) con los 23 productos, plantilla `navidad`, publicada en la tienda online | https://skinland.cl/collections/navidad en línea (noindex), con precios normales |
| 3b | HECHO el 2026-12-05 | 4 colecciones automáticas por tramo (abajo), plantilla `navidad-tramo`, orden por precio, publicadas en la tienda online | Una página por presupuesto; los tramos de la landing llevan a ellas |
| 4 | HECHO el 2026-12-05 (`config/settings_data.json`) | Ajustes del tema → Campañas: etiqueta `navidad-2026-precio`, vigencia "Válido hasta el 31 de diciembre de 2026 o hasta agotar stock." y "Mostrar el ahorro del Pack x2" activado | Sticker "−X%" y "Antes" en los 13; "Pack x2 −X%" y "2 por $monto" en los 4 con pack; "hasta 20% OFF" en la landing |
| 5 | Se mantienen | Los 4 Pack x2 siguen activos (no se pausaron) | El % del pack se calcula: 2 × precio vs precio del pack |
| 6 | HECHO el 2026-12-05 | Imágenes de portada subidas a Contenido → Archivos: `navidad-2026-portada-computador.jpg` (2400×900) y `navidad-2026-portada-celular.jpg` (1080×1350), puestas en la portada de `collection.navidad.json` | El sticker "hasta X%" lo pone el tema encima (calculado), no está en la imagen |

### Precios de Navidad (paso 1, 13 productos)

| Producto | Antes | Navidad | % |
|---|---|---|---|
| The Saem See & Saw A.C Spot Patch | 5.990 | 4.990 | 16 |
| K-SECRET Cleansing Foam Pine Cica | 15.990 | 12.990 | 18 |
| HaruHaru Wonder Black Rice Cleansing Gel | 17.990 | 14.990 | 16 |
| MIXSOON Centella Cleansing Foam | 19.990 | 15.990 | 20 |
| AROOM Chaga Comfort Cream | 20.990 | 16.990 | 19 |
| Beauty of Joseon Relief Sun Aqua-Fresh | 21.990 | 17.990 | 18 |
| K-SECRET Sun Pine Tree + Ceramide | 21.990 | 17.990 | 18 |
| NIDA Invisible Fit Sun Cream | 21.990 | 17.990 | 18 |
| Round Lab Pine Calming Cica Ampoule | 23.990 | 19.990 | 16 |
| SKIN1004 Poremizing Light Gel Cream | 23.990 | 19.990 | 16 |
| SKIN1004 Tea-Trica Relief Ampoule | 29.990 | 23.990 | 20 |
| SKIN1004 Poremizing Fresh Ampoule | 29.990 | 23.990 | 20 |
| Numbuzin No.1 Pantothenic B5 Cream | 27.990 | 22.990 | 17 |

### Colecciones por tramo (paso 3b)

Reglas: etiqueta `navidad-2026` Y precio de la variante en el rango (se cumplen todas). Como son automáticas, si cambian los precios (paso 1) cada producto se mueve solo a su tramo.

| Colección | ID | Regla de precio | Productos (con precios Navidad) |
|---|---|---|---|
| Regalos hasta $20.000 (`regalos-hasta-20000`) | 494584266943 | menor que 20.001 | 11 |
| Regalos hasta $40.000 (`regalos-hasta-40000`) | 494584299711 | mayor que 20.000 y menor que 40.001 | 6 |
| Regalos hasta $60.000 (`regalos-hasta-60000`) | 494584332479 | mayor que 40.000 y menor que 60.001 | 2 |
| Regalos sobre $60.000 (`regalos-sobre-60000`) | 494584365247 | mayor que 60.000 | 4 |

Lista exacta de precios: `plan.json`. Respaldo de precios y compare_at actuales: `respaldo-antes.json`.

## Cómo se deshace (fin de campaña)

1. `reversa-1-precios.graphql`: solo aplican las entradas de los 13 productos de la tabla de arriba (los otros 10 no cambiaron; reaplicarlas no cambia nada porque vuelven al mismo valor de `respaldo-antes.json`).
2. `reversa-2-etiquetas.graphql`: quita la etiqueta `navidad-2026`. Además, quitar `navidad-2026-precio` de los 13 (mismo script, cambiando la etiqueta).
3. Ajustes del tema → Campañas: vaciar "Etiqueta de la campaña" y la vigencia, y desactivar "Mostrar el ahorro del Pack x2". Desde ese momento no se ve ningún sticker.
4. Portada de la landing: quitar las dos imágenes en el editor (o dejar la landing sin publicar, paso 5). Los archivos quedan en Contenido → Archivos y se pueden borrar ahí.
5. Sacar de la tienda online la colección Navidad y las 4 de tramos desde el admin (Productos → Colecciones → cada una → Canales de ventas), o eliminarlas. Por API está bloqueado desde aquí. Sin la etiqueta, las 4 de tramos quedan vacías solas.
6. Pack x2 Madeca: si se quiere volver al pack anterior, poner el descuento en $2.495 por unidad (2 por $50.990). Si se deja en $5.495, sigue siendo 2 por $44.990.

## Reglas que cumple el plan

- Rutinas y kits no cambiaron de precio. Como sus componentes bajaron, solo el Kit Anti Acné sigue más barato que por separado; en las otras 5 el "Ahorras" se oculta solo (el tema nunca muestra un ahorro que no existe).
- El % que se muestra se calcula del precio y el compare_at, redondeado hacia abajo. El máximo es 20%.
- El % del Pack x2 se calcula con el precio del pack (`custom.pack_x2_precio`) frente a 2 unidades sueltas; el cobro real lo hace el descuento automático de Shopify (verificado en el carrito el 2026-12-05).
- El precio de "Antes" es el precio al que se vendió hasta hoy.
