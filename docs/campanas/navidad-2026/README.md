# Navidad 2026 · plan de datos

Estado leído de Shopify el 2026-12-05. Los pasos pendientes se ejecutan solo con OK de Sebastián, en este orden.

## Qué cambia

| Paso | Archivo | Qué hace | Se ve en la tienda |
|---|---|---|---|
| 1 | `1-precios.graphql` (PENDIENTE) | 23 productos: precio Navidad y "Antes" (compare_at) = precio normal de hoy | El precio baja de inmediato en todo el sitio y en el checkout |
| 2 | HECHO el 2026-12-05 | Etiqueta `navidad-2026` en los 23 productos | Nada por sí sola (la usan las colecciones del paso 3b) |
| 3 | HECHO el 2026-12-05 | Colección manual "Navidad" (gid://shopify/Collection/494582071487) con los 23 productos, plantilla `navidad`, publicada en la tienda online | https://skinland.cl/collections/navidad en línea (noindex), con precios normales |
| 3b | HECHO el 2026-12-05 | 4 colecciones automáticas por tramo (abajo), plantilla `navidad-tramo`, orden por precio, publicadas en la tienda online | Una página por presupuesto; los tramos de la landing llevan a ellas |
| 4 | Editor del tema | Configuración del tema → Skinland · Sistema → Campañas → Etiqueta: `navidad-2026` | Sticker "−X%" y "Antes" en las tarjetas de esos productos en todo el sitio, y "hasta 20% OFF" en la landing |
| 5 | (a decidir) | Pausar los 4 Pack x2 | Los packs dejan de aplicarse |

### Colecciones por tramo (paso 3b)

Reglas: etiqueta `navidad-2026` Y precio de la variante en el rango (se cumplen todas). Como son automáticas, si cambian los precios (paso 1) cada producto se mueve solo a su tramo.

| Colección | ID | Regla de precio | Productos hoy |
|---|---|---|---|
| Regalos hasta $20.000 (`regalos-hasta-20000`) | 494584266943 | menor que 20.001 | 5 |
| Regalos hasta $40.000 (`regalos-hasta-40000`) | 494584299711 | mayor que 20.000 y menor que 40.001 | 12 |
| Regalos hasta $60.000 (`regalos-hasta-60000`) | 494584332479 | mayor que 40.000 y menor que 60.001 | 2 |
| Regalos sobre $60.000 (`regalos-sobre-60000`) | 494584365247 | mayor que 60.000 | 4 |

Lista exacta de precios: `plan.json`. Respaldo de precios y compare_at actuales: `respaldo-antes.json`.

## Cómo se deshace (fin de campaña)

1. `reversa-1-precios.graphql`: vuelve cada producto a su precio y compare_at de `respaldo-antes.json` (incluidos los compare_at actuales de kits, 345, NIDA crema, Celimax y Madeca).
2. `reversa-2-etiquetas.graphql`: quita la etiqueta `navidad-2026`.
3. Editor del tema: vaciar "Etiqueta de la campaña". Desde ese momento no se ve ningún sticker.
4. Sacar de la tienda online la colección Navidad y las 4 de tramos desde el admin (Productos → Colecciones → cada una → Canales de ventas), o eliminarlas. Por API está bloqueado desde aquí. Sin la etiqueta del paso 2, las 4 de tramos quedan vacías solas.
5. Reactivar los Pack x2 si se pausaron.

## Reglas que cumple el plan

- Cada rutina y kit queda más barato que la suma de sus productos con precio Navidad ("Ahorras" sigue siendo real).
- El % que se muestra se calcula del precio y el compare_at, redondeado hacia abajo. El máximo es 20%.
- El precio de "Antes" es el precio al que se vendió hasta hoy.
