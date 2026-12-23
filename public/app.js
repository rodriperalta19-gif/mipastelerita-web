/* Mi Pastelerita · frontend que consume /api/catalog (catálogo real de Alma Orders). */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const STORE_URL = 'https://almaorders.com.ar/tienda/mi-pastelerita';
  const WHATSAPP = '5493402487690';
  const WISHLIST_KEY = 'mp_wishlist_v1';
  const ANNOUNCEMENT_KEY = 'mp_announcement_closed_v1';
  const DAY_NAMES = { lun: 'lunes', mar: 'martes', mie: 'miércoles', jue: 'jueves', vie: 'viernes', sab: 'sábado', dom: 'domingo' };
  const DAY_ORDER = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];
  const WEEKDAY_KEYS = { Sun: 'dom', Mon: 'lun', Tue: 'mar', Wed: 'mie', Thu: 'jue', Fri: 'vie', Sat: 'sab' };

  const state = {
    catalog: null,
    group: 'all',
    query: '',
    showAll: false,
    wishlistOnly: false,
    wishlist: loadWishlist(),
    heroIndex: 0,
    heroTimer: null,
  };

  const escapeHtml = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  const normalize = (value) =>
    String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  /* ---------------------------------- Favoritos ---------------------------------- */

  function loadWishlist() {
    try {
      const raw = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }

  function saveWishlist() {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(state.wishlist));
    } catch {
      // Si el navegador bloquea localStorage, los favoritos duran lo que dura la visita.
    }
  }

  function updateWishlistCount() {
    const countEl = $('#wishlist-count');
    if (!countEl) return;
    const total = state.wishlist.length;
    countEl.textContent = String(total);
    countEl.classList.toggle('hidden', total === 0);
    countEl.classList.toggle('flex', total > 0);
    const btn = $('#wishlist-filter-btn');
    if (btn) btn.setAttribute('aria-pressed', String(state.wishlistOnly));
  }

  function toggleWishlist(id) {
    const product = state.catalog?.products.find((p) => p.id === id);
    if (!product) return;
    const index = state.wishlist.indexOf(id);
    if (index >= 0) {
      state.wishlist.splice(index, 1);
      showToast(`${product.name} se quitó de favoritos`);
    } else {
      state.wishlist.push(id);
      showToast(`${product.name} se agregó a favoritos`);
    }
    saveWishlist();
    updateWishlistCount();
    renderProducts({ keepScroll: true });
    const button = document.querySelector(`[data-wishlist="${CSS.escape(id)}"]`);
    if (button) button.classList.add('just-popped');
  }

  /* ------------------------------------ Toast ------------------------------------ */

  let toastTimer;
  function showToast(message) {
    const banner = $('#toast-banner');
    const text = $('#toast-message');
    if (!banner || !text) return;
    text.textContent = message;
    banner.classList.remove('hidden');
    banner.classList.add('flex');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      banner.classList.add('hidden');
      banner.classList.remove('flex');
    }, 2600);
  }

  /* ---------------------------------- Categorías ---------------------------------- */

  function renderCategories() {
    const grid = $('#categories-grid');
    if (!grid || !state.catalog) return;
    grid.innerHTML = state.catalog.groups
      .map((group) => {
        const active = state.group === group.id;
        return `
          <button type="button" class="category-pill group flex flex-col items-center gap-3 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary rounded-lg" data-category="${escapeHtml(group.id)}" aria-pressed="${active}">
            <div class="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden bg-light-surface-container-low border-2 border-transparent group-hover:border-light-secondary shadow-sm transition-transform duration-hover-lift ease-hover-lift group-hover:-translate-y-1.5">
              <img src="${escapeHtml(group.image)}" data-fallback="${escapeHtml(group.imageRemote || '')}" alt="${escapeHtml(group.label)}" decoding="async" class="w-full h-full object-cover transition-transform duration-hover-lift group-hover:scale-110">
            </div>
            <span class="font-title text-title-md text-light-on-surface group-hover:text-light-secondary transition-colors">${escapeHtml(group.label)}</span>
          </button>`;
      })
      .join('');
  }

  /* ---------------------------------- Productos ---------------------------------- */

  function productCard(product) {
    const active = state.wishlist.includes(product.id);
    const discount = product.discountPct > 0
      ? `<span class="absolute top-2.5 left-2.5 z-10 rounded-full bg-light-primary text-light-on-primary px-2.5 py-1 font-mono text-mono-sm">-${product.discountPct}%</span>`
      : '';
    const description = product.description
      ? `<p class="font-body text-body-md text-light-on-surface-variant line-clamp-2">${escapeHtml(product.description)}</p>`
      : '';

    return `
      <article class="product-card group rounded-lg bg-light-surface-container-low border border-light-outline-variant/60 p-4 flex flex-col justify-between transition-transform duration-hover-lift ease-hover-lift hover:-translate-y-1.5 hover:shadow-lg" data-product-id="${escapeHtml(product.id)}">
        <div>
          <div class="product-media relative rounded-md overflow-hidden bg-light-surface-container-lowest mb-4 aspect-square">
            <button type="button" class="wishlist-btn absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-light-surface-container-lowest/90 shadow-sm flex items-center justify-center hover:scale-110 transition-transform duration-state-change ${active ? 'text-light-error' : 'text-light-on-surface'}" data-wishlist="${escapeHtml(product.id)}" aria-pressed="${active}" aria-label="${active ? 'Quitar' : 'Guardar'} ${escapeHtml(product.name)} ${active ? 'de' : 'en'} favoritos">
              <span class="material-symbols-outlined text-title-md" style="font-variation-settings: 'FILL' ${active ? 1 : 0};">favorite</span>
            </button>
            ${discount}
            <img src="${escapeHtml(product.image)}" data-fallback="${escapeHtml(product.imageRemote || '')}" alt="${escapeHtml(product.name)}" loading="lazy" decoding="async" class="w-full h-full object-cover transition-transform duration-500 ease-hover-lift group-hover:scale-110">
          </div>

          <p class="font-mono text-mono-sm text-light-secondary mb-1.5">${escapeHtml(product.category)}</p>
          <h3 class="font-title text-title-md text-light-on-surface mb-1.5">
            ${escapeHtml(product.name)}
          </h3>
          ${description}
        </div>

        <footer class="pt-3">
          <a href="${escapeHtml(product.productUrl)}" target="_blank" rel="noopener noreferrer" class="w-full inline-flex items-center justify-between gap-2 rounded-full bg-light-surface-container-lowest border border-light-outline-variant px-4 py-2 font-label text-label-sm text-light-on-surface hover:border-light-secondary hover:bg-light-secondary-container/30 transition-colors duration-state-change" aria-label="Pedir ${escapeHtml(product.name)} en Alma Orders">
            <span class="flex items-center gap-2">
              <span>Pedir en</span>
              <img src="/images/alma-orders.png" alt="Alma Orders" class="h-5 w-auto">
            </span>
            <span class="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">arrow_outward</span>
          </a>
        </footer>
      </article>`;
  }

  function isFiltering() {
    return state.wishlistOnly || state.group !== 'all' || state.query.trim().length > 0;
  }

  function renderProducts({ keepScroll = false } = {}) {
    const grid = $('#products-grid');
    const empty = $('#products-empty');
    const status = $('#results-status');
    const resetLabel = $('#reset-filter-label');
    if (!grid) return;

    if (!state.catalog) return;
    const previousScroll = grid.scrollLeft;

    const products = state.catalog.products;
    const query = normalize(state.query);
    let list = products;

    if (state.wishlistOnly) list = list.filter((p) => state.wishlist.includes(p.id));
    if (state.group !== 'all') list = list.filter((p) => p.group === state.group);
    if (query) {
      list = list.filter((p) => normalize(`${p.name} ${p.category} ${p.description}`).includes(query));
    }

    const filtering = isFiltering();
    if (!filtering && !state.showAll) {
      const featured = list.filter((p) => p.featured);
      list = featured.length ? featured : list.slice(0, 8);
    }

    grid.innerHTML = list.map(productCard).join('');
    grid.classList.toggle('hidden', list.length === 0);
    if (empty) empty.classList.toggle('hidden', list.length !== 0);
    grid.scrollLeft = keepScroll ? previousScroll : 0;
    const swipeHint = $('#swipe-hint');
    if (swipeHint) swipeHint.classList.toggle('is-on', list.length > 1);
    updateProductCarousel();

    if (status) {
      let text;
      if (state.wishlistOnly) text = `Tus favoritos: ${list.length} ${list.length === 1 ? 'producto' : 'productos'}`;
      else if (query) text = `${list.length} ${list.length === 1 ? 'resultado' : 'resultados'} para “${state.query.trim()}”`;
      else if (state.group !== 'all') {
        const group = state.catalog.groups.find((g) => g.id === state.group);
        text = `${group ? group.label : 'Categoría'}: ${list.length} ${list.length === 1 ? 'producto' : 'productos'}`;
      } else if (state.showAll) text = `${list.length} productos en el catálogo de Alma Orders`;
      else text = `Mostrando ${list.length} destacados de ${products.length} productos · Catálogo actualizado de Alma Orders`;
      status.textContent = text;
    }

    const searchStatus = $('#search-status');
    if (searchStatus) {
      if (query) {
        searchStatus.textContent = `${list.length} ${list.length === 1 ? 'resultado' : 'resultados'}`;
        searchStatus.classList.remove('hidden');
      } else {
        searchStatus.classList.add('hidden');
      }
    }

    if (resetLabel) resetLabel.textContent = filtering || !state.showAll ? 'Ver Todo' : 'Ver menos';
  }

  /* ---------------------- Carrusel de productos en el teléfono ---------------------- */

  const CAROUSEL_MEDIA = window.matchMedia('(max-width: 639px)');
  let carouselFrame = 0;

  function updateProductCarousel() {
    const grid = $('#products-grid');
    if (!grid) return;
    const cards = $$('article', grid);
    if (!CAROUSEL_MEDIA.matches) {
      cards.forEach((card) => {
        card.style.removeProperty('--carousel-t');
        card.classList.remove('is-centered');
      });
      return;
    }
    const gridRect = grid.getBoundingClientRect();
    const center = gridRect.left + gridRect.width / 2;
    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const distance = Math.abs(rect.left + width / 2 - center);
      const t = Math.min(1, Math.max(0, (distance / width - 0.15) / 0.7));
      card.style.setProperty('--carousel-t', t.toFixed(3));
      card.classList.toggle('is-centered', t < 0.05);
    });
  }

  function scheduleCarouselUpdate() {
    if (carouselFrame) return;
    carouselFrame = requestAnimationFrame(() => {
      carouselFrame = 0;
      updateProductCarousel();
    });
  }

  function resetFilters({ showAll = true } = {}) {
    state.group = 'all';
    state.query = '';
    state.wishlistOnly = false;
    state.showAll = showAll;
    const input = $('#product-search-input');
    if (input) input.value = '';
    updateWishlistCount();
    renderCategories();
    renderProducts();
  }

  /* ---------------------------------- Oferta real ---------------------------------- */

  function renderOffer() {
    const section = $('#oferta');
    if (!section || !state.catalog) return;
    const promos = state.catalog.products.filter((p) => p.discountPct > 0).sort((a, b) => b.discountPct - a.discountPct);
    const offer = promos[0];
    if (!offer) {
      section.classList.add('hidden');
      return;
    }
    const discount = $('#offer-discount');
    const text = $('#offer-text');
    const link = $('#offer-link');
    const image = $('#offer-image');
    if (discount) discount.textContent = `${offer.discountPct}% OFF`;
    if (text) {
      text.textContent = `En ${offer.name} · Pedilo con descuento en Alma Orders`;
    }
    if (link) {
      link.href = offer.productUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    if (image) {
      image.src = offer.image;
      image.dataset.fallback = offer.imageRemote || '';
      image.alt = offer.name;
    }
    section.classList.remove('hidden');
  }

  /* ------------------------- Horarios y estado del local ------------------------- */

  const DAY_LABELS = { lun: 'Lunes', mar: 'Martes', mie: 'Miércoles', jue: 'Jueves', vie: 'Viernes', sab: 'Sábado', dom: 'Domingo' };

  function renderHours(container, schedule) {
    if (!container) return;
    container.innerHTML = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']
      .map((key) => {
        const day = schedule[key];
        if (!day) return '';
        const hours = day.closed || !day.slots || !day.slots.length
          ? 'Cerrado'
          : day.slots.map((slot) => `${slot.open} a ${slot.close}`).join(' · ');
        return `<div class="hours-row"><span class="hours-day">${DAY_LABELS[key]}</span><span class="hours-time">${escapeHtml(hours)}</span></div>`;
      })
      .join('');
  }

  function toMinutes(time) {
    const [hours, minutes] = String(time || '0:0').split(':').map(Number);
    return hours * 60 + minutes;
  }

  function computeOpenStatus(schedule) {
    if (!schedule) return null;
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Argentina/Mendoza',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      })
        .formatToParts(new Date())
        .map((part) => [part.type, part.value]),
    );
    const todayKey = WEEKDAY_KEYS[parts.weekday];
    const nowMinutes = Number(parts.hour) * 60 + Number(parts.minute);

    const today = schedule[todayKey];
    if (today && !today.closed) {
      for (const slot of today.slots) {
        if (nowMinutes >= toMinutes(slot.open) && nowMinutes < toMinutes(slot.close)) {
          return { open: true, text: `Abierto ahora · hasta las ${slot.close}` };
        }
      }
    }

    const start = DAY_ORDER.indexOf(todayKey);
    for (let i = 0; i < 8; i += 1) {
      const key = DAY_ORDER[(start + i) % 7];
      const day = schedule[key];
      if (!day || day.closed || !day.slots.length) continue;
      const firstOpen = day.slots[0].open;
      if (i === 0 && nowMinutes < toMinutes(firstOpen)) {
        return { open: false, text: `Cerrado · abre hoy a las ${firstOpen}` };
      }
      if (i > 0) {
        return { open: false, text: `Cerrado · abre el ${DAY_NAMES[key]} a las ${firstOpen}` };
      }
    }
    return { open: false, text: 'Cerrado' };
  }

  function renderStoreInfo() {
    const store = state.catalog?.store;
    if (!store) return;
    const wa = `https://wa.me/${store.whatsapp || WHATSAPP}`;
    $$('a[href*="wa.me/"]').forEach((link) => {
      link.href = wa;
    });

    const schedule = store.schedule;
    if (schedule) {
      ['#footer-hours', '#nosotros-hours', '#map-hours', '#faq-hours'].forEach((selector) => {
        renderHours($(selector), schedule);
      });

      const status = computeOpenStatus(schedule);
      const statusText = $('#open-status-text');
      const statusBadge = $('#open-status');
      if (status && statusText) {
        statusText.textContent = status.text;
        if (statusBadge) {
          const dot = statusBadge.querySelector('span:first-child');
          if (dot) dot.classList.toggle('bg-light-secondary-container', status.open);
          if (dot) dot.classList.toggle('bg-light-on-primary/60', !status.open);
        }
      }
    }
  }

  /* ------------------------------------ Catálogo ------------------------------------ */

  async function loadCatalog() {
    const status = $('#results-status');
    let data = null;
    try {
      const res = await fetch('/api/catalog', { headers: { Accept: 'application/json' } });
      if (res.ok) data = await res.json();
    } catch {
      // Probamos el respaldo estático.
    }
    if (!data || !Array.isArray(data.products) || data.products.length === 0) {
      try {
        const res = await fetch('/data/catalog.json');
        if (res.ok) data = await res.json();
      } catch {
        // Sin catálogo.
      }
    }
    if (!data || !Array.isArray(data.products) || data.products.length === 0) {
      if (status) status.textContent = 'No pudimos cargar el catálogo. Podés ver los productos directamente en Alma Orders.';
      const grid = $('#products-grid');
      if (grid) {
        grid.innerHTML = `
          <div class="sm:col-span-2 lg:col-span-4 rounded-lg border border-light-outline-variant bg-light-surface-container-low p-8 text-center">
            <p class="font-body text-body-md text-light-on-surface-variant mb-4">Mirá el catálogo completo y hacé tu pedido en Alma Orders.</p>
            <a href="${STORE_URL}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-6 py-3 font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change">
              <span>Ir a Alma Orders</span>
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_outward</span>
            </a>
          </div>`;
      }
      return;
    }

    state.catalog = data;
    state.wishlist = state.wishlist.filter((id) => data.products.some((p) => p.id === id));
    saveWishlist();
    updateWishlistCount();
    renderCategories();
    renderOffer();
    renderStoreInfo();
    renderProducts();
    observeReveals();
  }

  /* ------------------------------------ Header ------------------------------------ */

  function initHeader() {
    const shell = $('#nav-shell');
    const menuBtn = $('#mobile-menu-btn');
    const menu = $('#mobile-menu');
    const menuIcon = $('#mobile-menu-icon');
    if (menuBtn && menu) {
      const setMenu = (open) => {
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.setAttribute('aria-label', open ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
        menu.classList.toggle('hidden', !open);
        if (menuIcon) menuIcon.textContent = open ? 'close' : 'menu';
      };
      setMenu(false);
      menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
      $$('#mobile-menu a, #mobile-menu button').forEach((link) => link.addEventListener('click', () => setMenu(false)));
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') setMenu(false);
      });
      window.addEventListener('resize', () => {
        if (window.innerWidth >= 1024) setMenu(false);
      });
    }

    // Barra de vidrio: sombra al hacer scroll y brillo que sigue al mouse.
    if (shell) {
      const onScroll = () => shell.classList.toggle('is-scrolled', window.scrollY > 8);
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      shell.addEventListener('pointermove', (event) => {
        const rect = shell.getBoundingClientRect();
        shell.style.setProperty('--glare-x', `${event.clientX - rect.left}px`);
        shell.style.setProperty('--glare-y', `${event.clientY - rect.top}px`);
      });
    }

    // Pastilla que se desliza detrás del link activo.
    const nav = $('#primary-nav');
    const pill = $('#nav-pill');
    const syncNavPill = () => {
      if (!nav || !pill) return;
      const active = nav.querySelector('.nav-link.is-active');
      if (!active || nav.offsetParent === null) {
        pill.classList.remove('is-ready');
        return;
      }
      pill.style.width = `${active.offsetWidth}px`;
      pill.style.transform = `translate(${active.offsetLeft}px, -50%)`;
      pill.classList.add('is-ready');
    };
    if (nav && pill) {
      syncNavPill();
      window.addEventListener('resize', syncNavPill);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncNavPill).catch(() => {});
    }

    // Scrollspy: marca el link activo según la sección visible.
    const links = $$('[data-nav-link]');
    const sections = links
      .map((link) => document.getElementById(link.getAttribute('data-nav-link')))
      .filter(Boolean);
    if (!links.length || !sections.length) return;

    const setActive = (id) => {
      links.forEach((link) => link.classList.toggle('is-active', link.getAttribute('data-nav-link') === id));
      syncNavPill();
    };

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) setActive(entry.target.id);
          });
        },
        { rootMargin: '-45% 0px -50% 0px', threshold: 0 },
      );
      sections.forEach((section) => observer.observe(section));
    }
  }

  /* ------------------------------------ Buscador ------------------------------------ */

  function initSearch() {
    const toggle = $('#toggle-search-btn');
    const drawer = $('#search-drawer');
    const input = $('#product-search-input');
    if (!toggle || !drawer || !input) return;

    const setOpen = (open) => {
      drawer.classList.toggle('hidden', !open);
      toggle.setAttribute('aria-expanded', String(open));
      if (open) input.focus();
    };

    toggle.addEventListener('click', () => setOpen(drawer.classList.contains('hidden')));

    input.addEventListener('input', () => {
      state.query = input.value;
      renderProducts();
    });

    input.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (input.value) {
          input.value = '';
          state.query = '';
          renderProducts();
        } else {
          setOpen(false);
        }
      }
      if (event.key === 'Enter' && input.value.trim()) {
        document.getElementById('favoritos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  /* ---------------------------------- Hero carrusel ---------------------------------- */

  const heroSlides = [
    {
      title: 'Horneado Fresco Con Amor',
      subtitle: 'Disfrutá nuestras tortas artesanales, pastelería fina y café de especialidad, elaborados cada mañana con los mejores ingredientes.',
      image: '/images/hero-1.jpg',
      alt: 'Cheesecake con frutillas y arándanos de Mi Pastelerita',
    },
    {
      title: 'Café y Croissants de Autor',
      subtitle: 'Combiná tu mañana con medialunas hojaldradas recién salidas del horno y nuestro blend exclusivo de café tostado.',
      image: '/images/hero-2.jpg',
      alt: 'Café de especialidad con latte art de Mi Pastelerita',
    },
    {
      title: 'Masa Madre y Panadería Real',
      subtitle: 'Fermentación lenta, harinas seleccionadas y el sabor auténtico de la panadería artesanal en cada sucursal.',
      image: '/images/hero-3.jpg',
      alt: 'Panes artesanales recién horneados de Mi Pastelerita',
    },
  ];

  function initHero() {
    const title = $('#hero-title');
    const subtitle = $('#hero-subtitle');
    const image = $('#hero-image');
    const dots = $$('.hero-dot');
    const section = $('#inicio');
    if (!title || !subtitle || !image || !dots.length) return;

    const applySlide = (index, animate = true) => {
      const slide = heroSlides[index];
      if (!slide) return;
      state.heroIndex = index;
      title.textContent = slide.title;
      subtitle.textContent = slide.subtitle;

      const swap = () => {
        image.src = slide.image;
        image.alt = slide.alt;
        image.classList.remove('is-switching');
      };
      if (animate) {
        image.classList.add('is-switching');
        setTimeout(swap, 180);
      } else {
        swap();
      }

      dots.forEach((dot, i) => {
        const active = i === index;
        dot.setAttribute('aria-current', String(active));
        dot.classList.toggle('bg-light-primary', active);
        dot.classList.toggle('scale-110', active);
        dot.classList.toggle('border', !active);
        dot.classList.toggle('border-light-primary', !active);
        dot.classList.toggle('bg-light-surface-container-lowest/70', !active);
        dot.classList.toggle('bg-transparent', false);
      });
    };

    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const stopAuto = () => {
      if (state.heroTimer) {
        clearInterval(state.heroTimer);
        state.heroTimer = null;
      }
    };
    const startAuto = () => {
      stopAuto();
      if (reduceMotion) return;
      state.heroTimer = setInterval(() => applySlide((state.heroIndex + 1) % heroSlides.length), 6500);
    };

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const index = Number(dot.getAttribute('data-slide') || 0);
        applySlide(index);
        startAuto();
      });
    });

    if (section) {
      section.addEventListener('pointerenter', stopAuto);
      section.addEventListener('pointerleave', startAuto);
      section.addEventListener('focusin', stopAuto);
      section.addEventListener('focusout', startAuto);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopAuto();
      else startAuto();
    });

    startAuto();
  }

  /* ---------------------------------- Aparición al scroll ---------------------------------- */

  const revealObserver =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries, observer) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            });
          },
          { threshold: 0.1 },
        )
      : null;

  function observeReveals(root = document) {
    $$('.reveal-on-scroll', root).forEach((el) => {
      if (el.classList.contains('is-visible')) return;
      if (revealObserver) revealObserver.observe(el);
      else el.classList.add('is-visible');
    });
  }

  /* ------------------------------------ Eventos generales ------------------------------------ */

  function initAnnouncement() {
    const bar = $('#announcement-bar');
    const closeBtn = $('#close-announcement');
    if (!bar || !closeBtn) return;
    let closed = false;
    try {
      closed = localStorage.getItem(ANNOUNCEMENT_KEY) === '1';
    } catch {
      closed = false;
    }
    if (closed) bar.classList.add('hidden');
    closeBtn.addEventListener('click', () => {
      bar.classList.add('hidden');
      try {
        localStorage.setItem(ANNOUNCEMENT_KEY, '1');
      } catch {
        // Sin persistencia.
      }
    });
  }

  function initFilters() {
    const categories = $('#categories-grid');
    if (categories) {
      categories.addEventListener('click', (event) => {
        const pill = event.target.closest('.category-pill');
        if (!pill) return;
        const id = pill.getAttribute('data-category');
        const next = state.group === id ? 'all' : id;
        state.group = next;
        state.wishlistOnly = false;
        state.showAll = false;
        updateWishlistCount();
        renderCategories();
        renderProducts();
        if (next !== 'all') {
          document.getElementById('favoritos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }

    const grid = $('#products-grid');
    if (grid) {
      grid.addEventListener('click', (event) => {
        const wish = event.target.closest('[data-wishlist]');
        if (wish) {
          toggleWishlist(wish.getAttribute('data-wishlist'));
        }
      });
      grid.addEventListener('scroll', scheduleCarouselUpdate, { passive: true });
    }

    const empty = $('#products-empty');
    if (empty) {
      empty.addEventListener('click', (event) => {
        if (event.target.closest('[data-action="reset"]')) {
          resetFilters({ showAll: true });
        }
      });
    }

    const resetBtn = $('#reset-filter-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (isFiltering()) resetFilters({ showAll: true });
        else {
          state.showAll = !state.showAll;
          renderProducts();
        }
      });
    }

    const wishlistBtn = $('#wishlist-filter-btn');
    if (wishlistBtn) {
      wishlistBtn.addEventListener('click', () => {
        if (!state.wishlist.length) {
          showToast('Todavía no guardaste productos en favoritos');
          return;
        }
        state.wishlistOnly = !state.wishlistOnly;
        state.group = 'all';
        state.showAll = false;
        updateWishlistCount();
        renderCategories();
        renderProducts();
        document.getElementById('favoritos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    // Aviso al abrir Alma Orders.
    $$('[data-alma-launch]').forEach((el) => {
      el.addEventListener('click', () => showToast('Abriendo tu tienda en Alma Orders…'));
    });
  }

  // Imágenes: si falta la copia local, usa la foto original de Alma Orders.
  document.addEventListener(
    'error',
    (event) => {
      const img = event.target;
      if (img instanceof HTMLImageElement && img.dataset.fallback && img.getAttribute('src') !== img.dataset.fallback) {
        img.src = img.dataset.fallback;
        img.removeAttribute('data-fallback');
      }
    },
    true,
  );

  function init() {
    initAnnouncement();
    initHeader();
    initSearch();
    initHero();
    initFilters();
    observeReveals();
    updateWishlistCount();
    loadCatalog();
    window.addEventListener('resize', scheduleCarouselUpdate);
    if (CAROUSEL_MEDIA.addEventListener) CAROUSEL_MEDIA.addEventListener('change', scheduleCarouselUpdate);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
