// Sincroniza el catálogo real de Mi Pastelerita desde Alma Orders:
//   - Descarga el catálogo y las fotos nuevas en public/images/products/
//   - Guarda el catálogo en api/_data/catalog.json (respaldo de la API) y public/data/catalog.json
// Uso: npm run sync
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STORE_SLUG, ALMA_API, buildCatalog } from '../api/_lib/catalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const PRODUCTS_DIR = path.join(ROOT, 'public', 'images', 'products');
const API_DATA_FILE = path.join(ROOT, 'api', '_data', 'catalog.json');
const PUBLIC_DATA_FILE = path.join(ROOT, 'public', 'data', 'catalog.json');

async function fetchJson(url) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${url}`);
  return res.json();
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function downloadImage(product) {
  if (!product.imageRemote) return false;
  const target = path.join(PRODUCTS_DIR, `${product.id}.jpg`);
  if (await fileExists(target)) return false;
  const res = await fetch(product.imageRemote);
  if (!res.ok) throw new Error(`HTTP ${res.status} al descargar la foto de ${product.name}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(target, buffer);
  return true;
}

async function main() {
  console.log('Consultando la tienda de Alma Orders…');
  const storeRaw = await fetchJson(`${ALMA_API}/store/public/slug/${STORE_SLUG}`);
  const productsRaw = await fetchJson(`${ALMA_API}/product/store/${encodeURIComponent(storeRaw.id)}`);
  if (!Array.isArray(productsRaw) || productsRaw.length === 0) throw new Error('Alma Orders devolvió un catálogo vacío.');

  const catalog = buildCatalog(storeRaw, productsRaw, { source: 'baked', updatedAt: new Date().toISOString() });

  await fs.mkdir(PRODUCTS_DIR, { recursive: true });
  let downloaded = 0;
  const queue = [...catalog.products];
  const workers = Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const product = queue.shift();
      try {
        if (await downloadImage(product)) downloaded += 1;
      } catch (error) {
        console.warn(`  ! ${product.name}: ${error.message}`);
      }
    }
  });
  await Promise.all(workers);

  const serialized = JSON.stringify(catalog, null, 2) + '\n';
  await fs.mkdir(path.dirname(API_DATA_FILE), { recursive: true });
  await fs.mkdir(path.dirname(PUBLIC_DATA_FILE), { recursive: true });
  await fs.writeFile(API_DATA_FILE, serialized);
  await fs.writeFile(PUBLIC_DATA_FILE, serialized);

  console.log(`Listo: ${catalog.totalProducts} productos en ${catalog.groups.length} grupos.`);
  for (const group of catalog.groups) console.log(`  - ${group.label}: ${group.count}`);
  console.log(`Fotos nuevas descargadas: ${downloaded}`);
  console.log('Archivos actualizados: api/_data/catalog.json y public/data/catalog.json');
}

main().catch((error) => {
  console.error('No se pudo sincronizar el catálogo:', error.message);
  process.exit(1);
});
