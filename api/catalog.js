import { readFileSync } from 'node:fs';
import { json, methodNotAllowed } from './_lib/http.js';
import { STORE_SLUG, ALMA_API, buildCatalog } from './_lib/catalog.js';

// Catálogo guardado en el repo (scripts/sync-catalog.mjs). Se usa si Alma Orders no responde.
const baked = JSON.parse(readFileSync(new URL('./_data/catalog.json', import.meta.url), 'utf8'));

async function fetchJson(url, timeoutMs = 4500) {
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return methodNotAllowed(res, ['GET']);

  let payload;
  try {
    const storeRaw = await fetchJson(`${ALMA_API}/store/public/slug/${STORE_SLUG}`);
    const productsRaw = await fetchJson(`${ALMA_API}/product/store/${encodeURIComponent(storeRaw.id)}`);
    if (!Array.isArray(productsRaw) || productsRaw.length === 0) throw new Error('Catálogo vacío');
    payload = { ok: true, ...buildCatalog(storeRaw, productsRaw, { source: 'live', updatedAt: new Date().toISOString() }) };
  } catch {
    // Sin conexión con Alma Orders: respondemos con el catálogo sincronizado.
    payload = { ok: true, ...baked, source: 'cache' };
  }

  return json(res, 200, payload, {
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=1800',
  });
}
