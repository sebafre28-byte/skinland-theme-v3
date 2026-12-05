# Navidad 2026 · plan de datos (MODO PRUEBA: nada de esto se ha ejecutado)

Estado leído de Shopify el 2026-12-05. Se ejecuta solo con OK de Sebastián, en este orden.

## Qué cambia

| Paso | Archivo | Qué hace | Se ve en la tienda |
|---|---|---|---|
| 1 | `1-precios.graphql` | 23 productos: precio Navidad y "Antes" (compare_at) = precio normal de hoy | El precio baja de inmediato en todo el sitio y en el checkout |
| 2 | `2-etiquetas.graphql` | Agrega la etiqueta `navidad-2026` a esos 23 productos | Nada por sí solo |
| 3 | HECHO el 2026-12-05 | Colección manual "Navidad" (gid://shopify/Collection/494582071487) con los 23 productos, plantilla `navidad`, publicada en la tienda online | https://skinland.cl/collections/navidad en línea (noindex), con precios normales |
| 4 | Editor del tema | Configuración del tema → Skinland · Sistema → Campañas → Etiqueta: `navidad-2026` | Sticker "−X%" y "Antes" en las tarjetas de esos productos en todo el sitio, y "hasta 20% OFF" en la landing |
| 5 | (a decidir) | Pausar los 4 Pack x2 | Los packs dejan de aplicarse |

Lista exacta de precios: `plan.json`. Respaldo de precios y compare_at actuales: `respaldo-antes.json`.

## Cómo se deshace (fin de campaña)

1. `reversa-1-precios.graphql`: vuelve cada producto a su precio y compare_at de `respaldo-antes.json` (incluidos los compare_at actuales de kits, 345, NIDA crema, Celimax y Madeca).
2. `reversa-2-etiquetas.graphql`: quita la etiqueta `navidad-2026`.
3. Editor del tema: vaciar "Etiqueta de la campaña". Desde ese momento no se ve ningún sticker.
4. Sacar la colección de la tienda online desde el admin (Productos → Colecciones → Navidad → Canales de ventas). Por API está bloqueado desde aquí.
5. Reactivar los Pack x2 si se pausaron.

## Reglas que cumple el plan

- Cada rutina y kit queda más barato que la suma de sus productos con precio Navidad ("Ahorras" sigue siendo real).
- El % que se muestra se calcula del precio y el compare_at, redondeado hacia abajo. El máximo es 20%.
- El precio de "Antes" es el precio al que se vendió hasta hoy.
