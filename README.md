# Mi Pastelerita — sitio oficial

Sitio web de **Mi Pastelerita Bakery & Coffee** (San Rafael, Mendoza). La página se armó a partir del diseño HTML original (Stitch) y muestra el catálogo real de la tienda en Alma Orders: fotos, categorías, descuentos y enlaces de pedido. Los precios no se muestran en el sitio: se ven en Alma Orders al hacer el pedido.

Tienda en Alma Orders: <https://almaorders.com.ar/tienda/mi-pastelerita>

## Qué incluye

- **Landing completa**: aviso superior, navegación (con menú móvil), hero con carrusel de 3 imágenes, categorías, destacados, oferta, "Sobre Mi Pastelerita", reseñas/Instagram, mapa con la dirección, bloque de Alma Orders y pie de página.
- **Catálogo real**: los 38 productos se toman de la tienda pública de Alma Orders. Cada tarjeta muestra la foto, la categoría, la descripción y el botón **Pedir en Alma Orders**, que abre la ficha del producto en `almaorders.com.ar/producto/<id>`. No se muestran precios.
- **Ubicación**: mapa de Google con la dirección (Av. Juan B. Alberdi 302, San Rafael), horarios, WhatsApp y botón **Cómo llegar**.
- **Categorías que filtran de verdad**: Tortas, Alfajores, Facturas, Budines, Panes, Café, Masas secas y Postres. Al tocar una, se filtra la grilla.
- **Buscador** por nombre, categoría o descripción.
- **Favoritos**: el corazón de cada tarjeta guarda el producto en el navegador (`localStorage`). El ícono del header muestra cuántos hay y filtra la grilla para ver solo favoritos.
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
  images/             Logo, banner, heroes y fotos de los productos
  robots.txt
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

- Sitio publicado: https://mipastelerita-web.vercel.app
- Repositorio: https://github.com/rodriperalta19-gif/mipastelerita-web

El repositorio está conectado a Vercel. Cada `git push` a `main` vuelve a publicar el sitio solo.

```bash
git add .
git commit -m "Describí el cambio"
git push
```

## Vercel

El proyecto en Vercel se llama `mipastelerita-web`. Vercel lee `vercel.json`: comando de build `npm run build`, salida `public`, framework **Other**. El dominio de producción es https://mipastelerita-web.vercel.app.

Para conectar un dominio propio: en Vercel, **Settings → Domains → Add**, cargá el dominio y seguí las instrucciones de DNS que muestra Vercel.
