# Mi Pastelerita — sitio oficial

Sitio web de **Mi Pastelerita Bakery & Coffee** (San Rafael, Mendoza). La página se armó a partir del diseño HTML original (Stitch) y muestra el catálogo real de la tienda en Alma Orders: fotos, categorías, descuentos y enlaces de pedido. Los precios no se muestran en el sitio: se ven en Alma Orders al hacer el pedido.

Tienda en Alma Orders: <https://almaorders.com.ar/tienda/mi-pastelerita>

## Qué incluye

- **Landing completa**: aviso superior, navegación (con menú móvil), hero con carrusel de 3 imágenes, categorías, "Cómo pedir en 3 pasos", destacados, oferta, "Sobre Mi Pastelerita", reseñas de Google con foto y nombre, enlaces a Google Maps e Instagram, mapa con la dirección, preguntas frecuentes, bloque de Alma Orders y pie de página.
- **Catálogo real**: los 38 productos se toman de la tienda pública de Alma Orders. Cada tarjeta muestra la foto, la categoría, la descripción y el botón **Pedir en Alma Orders**, que abre la ficha del producto en `almaorders.com.ar/producto/<id>`. No se muestran precios.
- **Ubicación**: mapa de Google con la dirección (Av. Juan B. Alberdi 302, San Rafael), horarios, WhatsApp y botón **Cómo llegar**.
- **Categorías que filtran de verdad**: Tortas, Alfajores, Facturas, Budines, Panes, Café, Masas secas y Postres. Al tocar una, se filtra la grilla.
- **Buscador** por nombre, categoría o descripción.
- **Favoritos**: el corazón de cada tarjeta guarda el producto en el navegador (`localStorage`). El ícono del header muestra cuántos hay y filtra la grilla para ver solo favoritos.
- **Productos en el teléfono**: en pantallas chicas (menos de 640 px) las tarjetas se deslizan de costado con imán en cada producto y un efecto de escala y opacidad al pasar. En pantallas grandes se mantiene la grilla de 2 o 4 columnas.
- **Horarios ordenados**: en "Nosotros", "Ubicación", la pregunta de horarios y el pie de página, los horarios se muestran como filas (día a la izquierda, hora a la derecha).
- **Nuestra historia**: bloque dentro de "Sobre Mi Pastelerita" con el relato del dueño (el domingo de lluvia, los mates, el pancito del kiosco, el nombre por Noa y los primeros productos) y el video **"Los comienzos de esta historia"** (`public/videos/nuestra-historia.mp4`, vertical 720×1280).
- **Oferta especial real**: el banner toma el producto con mayor descuento del catálogo (hoy: Apolo, 9% OFF), sin mostrar precios.
- **Horario y estado en vivo**: "Abierto ahora / Cerrado" se calcula con el horario real de la tienda en Alma Orders (zona `America/Argentina/Mendoza`).
- **Enlaces útiles**: pedido online, WhatsApp (`+54 9 3402 48-7690`), Google Maps para reseñas, Instagram (`@mipastelerita.sr`).

## Estructura

```
api/
  catalog.js          GET /api/catalog → catálogo normalizado (en vivo desde Alma Orders)
  _lib/catalog.js     Normalización de tienda, productos, categorías y horarios
  _lib/http.js        Helpers de respuesta JSON
  _data/catalog.json  Copia del catálogo (respaldo si Alma Orders no responde)
public/
  index.html          Página
  app.js              Lógica: catálogo, filtros, buscador, favoritos, carrusel, horario
  styles.css          CSS compilado de Tailwind (generado, no editar a mano)
  data/catalog.json   Respaldo estático del catálogo para el navegador
  images/             Logo, banner, heroes, fotos de los productos y de las reseñas (images/reviews/)
  videos/             Video de la historia (nuestra-historia.mp4) y su póster (nuestra-historia-poster.jpg)
  robots.txt          Permite indexar el sitio y apunta al sitemap
  sitemap.xml         Lista las direcciones del sitio (una sola página)
  googleac9da7abffec2857.html  Archivo de verificación de Google Search Console (no borrar)
src/app.css           Tailwind + estilos propios (fuente de public/styles.css)
tailwind.config.js    Tokens del diseño original (colores, tipografías, radios, tiempos)
scripts/
  dev-server.mjs      Servidor local: estáticos + /api/catalog sin dependencias
  sync-catalog.mjs    Baja el catálogo y las fotos nuevas de Alma Orders
vercel.json           Build, carpeta de salida y headers
```

## Correr en local

Requisitos: Node.js 22 y npm.

```bash
npm install
npm run dev          # http://127.0.0.1:3000
```

- Si cambiás estilos en `src/app.css` o clases en `public/`, regenerá el CSS con `npm run build` (o `npm run dev:css` para que se recompile solo).
- El servidor usa el puerto 3000. Si está ocupado, definí `PORT` antes de arrancar.

## Actualizar el catálogo

La API `/api/catalog` consulta Alma Orders en cada pedido (con caché de 5 minutos en Vercel). Si Alma Orders no responde, usa `api/_data/catalog.json`.

Para dejar actualizado el respaldo y bajar las fotos de productos nuevos:

```bash
npm run sync
```

El script lee la tienda pública (`/store/public/slug/mi-pastelerita`), guarda el JSON en `api/_data/catalog.json` y `public/data/catalog.json`, y descarga las fotos faltantes en `public/images/products/`. Si aparece un producto nuevo sin foto local, la página usa automáticamente la URL original de Alma Orders.

Los datos que no vienen de Alma Orders (teléfono, WhatsApp, Instagram, link de Google Maps y agrupación de categorías) están en `api/_lib/catalog.js`.

## API

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/catalog` | Tienda, grupos, productos y oferta. `source: "live"` si vino de Alma Orders; `"cache"` si es el respaldo. |

## Publicar cambios

- Sitio publicado: https://www.mipastelerita.com.ar/ (el dominio sin `www` redirige a `www`)
- Repositorio: https://github.com/rodriperalta19-gif/mipastelerita-web

El repositorio está conectado a Vercel. Cada `git push` a `main` vuelve a publicar el sitio solo.

```bash
git add .
git commit -m "Describí el cambio"
git push
```

## Vercel

El proyecto en Vercel se llama `mipastelerita-web`. Vercel lee `vercel.json`: comando de build `npm run build`, salida `public`, framework **Other**. El dominio de producción es https://www.mipastelerita.com.ar/ (los nameservers del dominio apuntan a Vercel).

## Google (Search Console y Analytics)

El sitio ya tiene lo que no depende de las cuentas de Google:

- `public/robots.txt` con el sitemap.
- `public/sitemap.xml` con la dirección oficial `https://www.mipastelerita.com.ar/`.
- En `public/index.html`: dirección oficial (`canonical`), vista previa al compartir (`og:` con URL e imagen absolutas), datos del negocio para Google (`JSON-LD` con dirección, teléfono, horarios, coordenadas, Instagram y Alma Orders) y aviso de cookies en el pie.

Cuentas de Google ya conectadas:

- **Verificación de Search Console:** archivo `public/googleac9da7abffec2857.html` (el mismo de la cuenta de Google de Rodri, sirve para todos los sitios). No borrarlo.
- **Google Analytics:** código `gtag.js` activo en el `<head>` con el ID de medición `G-9XDV9ZHG94` (flujo web "Sitio mipastelerita", URL `https://www.mipastelerita.com.ar`). La propiedad también tiene el Google tag `GTM-M9D63SLM`, que no se instala aparte para no contar las visitas dos veces.

Datos del negocio usados: Mi Pastelerita Bakery & Coffee, Av. Juan B. Alberdi 302, San Rafael, Mendoza; teléfono/WhatsApp +54 9 3402 48-7690; horarios según Alma Orders (martes a sábado 06:00–22:00, domingo 06:00–21:00, lunes cerrado); coordenadas -34.6274469, -68.3312025.
