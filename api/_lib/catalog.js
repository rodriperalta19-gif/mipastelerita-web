// Normaliza los datos públicos de la tienda de Alma Orders para el sitio de Mi Pastelerita.

export const STORE_SLUG = 'mi-pastelerita';
export const ALMA_ORIGIN = 'https://almaorders.com.ar';
export const ALMA_API = 'https://www.almaorders.com.ar/api';
export const STORE_URL = `${ALMA_ORIGIN}/tienda/${STORE_SLUG}`;

// Datos fijos del local (los que no vienen en la ficha pública de Alma Orders).
export const STORE_INFO = {
  phone: '+54 9 3402 48-7690',
  whatsapp: '5493402487690',
  instagram: 'mipastelerita.sr',
  instagramUrl: 'https://www.instagram.com/mipastelerita.sr/',
  mapsUrl:
    'https://www.google.com/maps/place/Mi+Pastelerita+Bakery+%26+Coffee/@-34.6274425,-68.3337774,17z/data=!3m1!4b1!4m6!3m5!1s0x9679a900320cb28f:0xcf6fd202db23a7d9!8m2!3d-34.6274469!4d-68.3312025!16s%2Fg%2F11z8knv61b?entry=ttu',
};

// Categorías reales de Alma Orders agrupadas en los círculos que muestra el sitio.
export const GROUPS = [
  { id: 'tortas', label: 'Tortas', categories: ['Tortas y Tartas Dulces'], imageFrom: 'Cheesecake por kilo' },
  { id: 'alfajores', label: 'Alfajores', categories: ['Alfajores Artesanales'], imageFrom: 'Alfajor de Nutella' },
  { id: 'facturas', label: 'Facturas', categories: ['Facturas y Medialunas'], imageFrom: 'Facturas' },
  {
    id: 'budines',
    label: 'Budines',
    categories: ['Budines, Muffins y Cupcakes', 'Tortas, Budines y Muffins'],
    imageFrom: 'Budín con chips de chocolate',
  },
  { id: 'panes', label: 'Panes', categories: ['Panes y Baguettes'], imageFrom: 'Pan tipo casero' },
  { id: 'cafe', label: 'Café', categories: ['Café de Especialidad y Calientes'], imageFrom: 'Café para llevar' },
  { id: 'masas', label: 'Masas secas', categories: ['Masas Finas y Secas'], imageFrom: 'Masas secas' },
  { id: 'postres', label: 'Postres', categories: ['Postres Individuales'], imageFrom: 'Porción de frola' },
];

// Productos que se muestran primero en "Nuestros Favoritos".
export const FEATURED_NAMES = [
  'Cheesecake por kilo',
  'Tarta de ricota con frutos rojos',
  'Facturas',
  'Café para llevar',
  'Alfajor de Nutella',
  'Pan dulce con chips de chocolate',
  'Budín con chips de chocolate',
  'Masas secas',
];

export function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseSchedule(openHours) {
  const prefix = '__WEEKLY_SCHEDULE__:';
  if (typeof openHours === 'string' && openHours.startsWith(prefix)) {
    try {
      const raw = JSON.parse(openHours.slice(prefix.length));
      const schedule = {};
      for (const day of ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']) {
        const entry = raw[day] || {};
        schedule[day] = {
          closed: Boolean(entry.closed) || !Array.isArray(entry.slots) || entry.slots.length === 0,
          slots: Array.isArray(entry.slots)
            ? entry.slots.map((slot) => ({ open: String(slot.open || ''), close: String(slot.close || '') }))
            : [],
        };
      }
      return schedule;
    } catch {
      // Si el formato cambia, seguimos sin horario estructurado.
    }
  }
  return null;
}

export function normalizeStore(raw = {}) {
  const phone = STORE_INFO.phone;
  const digits = String(raw.phoneNumber || phone).replace(/\D/g, '');
  const localDigits = digits.startsWith('549') ? digits : STORE_INFO.whatsapp;
  return {
    id: raw.id || '',
    name: raw.storeName || 'Mi Pastelerita',
    url: STORE_URL,
    description: raw.description || '',
    phone,
    whatsapp: localDigits,
    logo: '/images/logo.png',
    banner: '/images/banner.jpg',
    openHoursText: raw.closeHours || '',
    schedule: parseSchedule(raw.openHours),
    instagram: STORE_INFO.instagram,
    instagramUrl: STORE_INFO.instagramUrl,
    mapsUrl: STORE_INFO.mapsUrl,
  };
}

export function normalizeProducts(rawList = []) {
  const groupByCategory = new Map();
  for (const group of GROUPS) {
    for (const category of group.categories) groupByCategory.set(slugify(category), group.id);
  }

  return rawList
    .filter((item) => item && item.id && item.name)
    .map((item) => {
      const price = Number(item.price) || 0;
      const originalPrice = Number(item.originalPrice) > price ? Number(item.originalPrice) : null;
      const category = item.category || 'Otros';
      const categorySlug = slugify(category);
      const remote = Array.isArray(item.images) && item.images[0] && item.images[0].imageUrl ? item.images[0].imageUrl : null;
      return {
        id: item.id,
        name: item.name,
        description: String(item.description || '').trim(),
        category,
        categorySlug,
        group: groupByCategory.get(categorySlug) || 'otros',
        price,
        originalPrice,
        discountPct: originalPrice ? Math.round((1 - price / originalPrice) * 100) : 0,
        image: `/images/products/${item.id}.jpg`,
        imageRemote: remote,
        productUrl: `${ALMA_ORIGIN}/producto/${item.id}`,
        featured: FEATURED_NAMES.includes(item.name),
      };
    });
}

export function buildGroups(products) {
  return GROUPS.map((group) => {
    const members = products.filter((product) => product.group === group.id);
    if (!members.length) return null;
    const cover = members.find((product) => product.name === group.imageFrom) || members.find((p) => p.imageRemote) || members[0];
    return {
      id: group.id,
      label: group.label,
      image: cover.image,
      imageRemote: cover.imageRemote,
      count: members.length,
    };
  }).filter(Boolean);
}

export function buildCatalog(storeRaw, productsRaw, { source = 'live', updatedAt = new Date().toISOString() } = {}) {
  const products = normalizeProducts(productsRaw);
  const featuredCount = products.filter((product) => product.featured).length;
  if (featuredCount === 0) {
    // Si cambian los nombres, destacamos los primeros productos de cada grupo.
    const seen = new Set();
    for (const product of products) {
      if (seen.has(product.group)) continue;
      seen.add(product.group);
      product.featured = true;
      if (seen.size >= FEATURED_NAMES.length) break;
    }
  }
  return {
    store: normalizeStore(storeRaw),
    groups: buildGroups(products),
    products,
    totalProducts: products.length,
    updatedAt,
    source,
  };
}
