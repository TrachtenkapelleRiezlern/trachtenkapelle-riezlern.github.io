// Rückblicke: Vorschau auf der Startseite, Übersicht mit Filter und Detailseite.

import { MONTH_SHORT, escapeHtml, formatResponsiveDateDisplay, loadJson } from './util.js';
import { initLightbox } from './lightbox.js';

const RUECKBLICKE_DATA = 'data/rueckblicke'; // erzeugt von python_scripts/build_rueckblicke.py
const MAX_HOME_RUECKBLICKE = 6;
const ALBUM_PREVIEW = 8; // Fotos pro Album, bevor „Weitere Bilder laden“ geklickt wird

function rueckblickYear(item) {
  return String(item.datum || '').slice(0, 4) || 'Archiv';
}

function formatRueckblickDate(item) {
  const datum = item.datum || '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(datum)) return formatResponsiveDateDisplay(datum);
  return escapeHtml(datum) || 'Archiv';
}

function rueckblickAssetPath(memoryId, filePath) {
  if (!filePath) return 'images/logo.png';
  if (/^(https?:)?\/\//.test(filePath) || filePath.startsWith('/')) return filePath;
  return `Rueckblicke/${memoryId}/${filePath}`.split('/').map(encodeURIComponent).join('/');
}

function rueckblickTagList(item) {
  return [item.kategorie, ...(item.tags || [])].filter(Boolean);
}

function renderRueckblickTags(tags = []) {
  return tags.map(tag => `<span>${escapeHtml(tag)}</span>`).join('');
}

// ── STARTSEITE ───────────────────────────────────────────────────────────────
function rueckblickHomeCard(item) {
  const href = `rueckblick.html?id=${encodeURIComponent(item.ordner)}`;
  const tagHtml = renderRueckblickTags(rueckblickTagList(item).slice(0, 2));

  const title = item.titel.replace(/\s\d\d\d\d\s?/g, ' ').trim();
  let datePill = item.datum || 'Archiv';
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePill)) {
    const date = new Date(`${datePill}T00:00:00`);
    datePill = `${MONTH_SHORT[date.getMonth()]} ${date.getFullYear()}`;
  }

  return `
    <a href="${escapeHtml(href)}" class="g-item g-item-rueckblick">
      <img src="${escapeHtml(rueckblickAssetPath(item.ordner, item.cover))}" alt="${escapeHtml(item.titel)}" loading="lazy"
           onerror="this.style.display='none'" />
      <div class="g-overlay">
        <div class="g-rueckblick-card">
          <h3>${escapeHtml(title)}</h3>
          <div class="g-rueckblick-meta">
            <span>${escapeHtml(datePill)}</span>
            ${tagHtml}
          </div>
        </div>
      </div>
    </a>
  `;
}

async function initHomeRueckblicke() {
  const grid = document.getElementById('homeRueckblickeGrid');
  if (!grid) return;

  try {
    const { rueckblicke } = await loadJson(`${RUECKBLICKE_DATA}/index.json`);
    const items = rueckblicke.slice(0, MAX_HOME_RUECKBLICKE);

    if (!items.length) {
      grid.innerHTML = '<div class="gallery-loading">Noch keine Rückblicke vorhanden.</div>';
      return;
    }

    grid.innerHTML = items.map(rueckblickHomeCard).join('');
  } catch (err) {
    console.warn('Homepage Rückblicke Ladefehler:', err.message);
    grid.innerHTML = '<div class="gallery-loading">Rückblicke konnten nicht geladen werden.</div>';
  }
}

// ── ÜBERSICHT ────────────────────────────────────────────────────────────────
function rueckblickCard(item, isFirstInYear) {
  const image = rueckblickAssetPath(item.ordner, item.cover);
  const href = `rueckblick.html?id=${encodeURIComponent(item.ordner)}`;
  const labels = item.bilder ? [...rueckblickTagList(item), 'Bilder'] : rueckblickTagList(item);
  const tagHtml = renderRueckblickTags(labels);
  const isCancelled = item.status === 'abgesagt';

  return `
    <article class="rueckblick-item${isFirstInYear ? ' year-start' : ''}" onclick="location.href='${escapeHtml(href)}'">
      <div class="rueckblick-year-marker" aria-hidden="${isFirstInYear ? 'false' : 'true'}">${isFirstInYear ? escapeHtml(rueckblickYear(item)) : ''}</div>
      <a class="rueckblick-image-link" href="${escapeHtml(href)}" aria-label="${escapeHtml(item.titel)} ansehen">
        <img src="${escapeHtml(image)}" alt="${escapeHtml(item.titel)}" loading="lazy"
             onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" />
        <div class="rueckblick-image-placeholder" style="display:none;">&#127926;</div>
        ${isCancelled ? '<div class="rueckblick-image-cancelled-overlay"></div><div class="rueckblick-cancelled-stamp" aria-label="Abgesagt">ABGESAGT</div>' : ''}
      </a>
      <div class="rueckblick-content">
        <div class="rueckblick-meta">
          <span>${formatRueckblickDate(item)}</span>
          ${tagHtml}
        </div>
        <h3>${escapeHtml(item.titel)}</h3>
        ${item.beschreibung ? `<p>${escapeHtml(item.beschreibung)}</p>` : ''}
        <div class="rueckblick-links">
          <a class="rueckblick-link" href="${escapeHtml(href)}" onclick="event.stopPropagation()">Rückblick ansehen</a>
        </div>
      </div>
    </article>
  `;
}

function renderRueckblickTimeline(timeline, items) {
  let lastYear = '';
  timeline.innerHTML = items.map(item => {
    const year = rueckblickYear(item);
    const isFirstInYear = year !== lastYear;
    lastYear = year;
    return rueckblickCard(item, isFirstInYear);
  }).join('') || '<div class="termine-empty">Noch keine Rückblicke vorhanden.</div>';
}

function initRueckblickeFilter(timeline, rueckblicke, kategorien) {
  const filters = document.getElementById('rueckblickeFilters');
  const used = kategorien.filter(k => rueckblicke.some(r => r.kategorie === k));

  function apply(kategorie) {
    filters.querySelectorAll('.filter-btn').forEach(btn => {
      const active = btn.dataset.filter === kategorie;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active);
    });
    renderRueckblickTimeline(timeline, kategorie
      ? rueckblicke.filter(r => r.kategorie === kategorie)
      : rueckblicke);
  }

  filters.innerHTML = ['', ...used].map(k =>
    `<button class="filter-btn" type="button" data-filter="${escapeHtml(k)}">${escapeHtml(k || 'Alle')}</button>`
  ).join('');
  filters.addEventListener('click', e => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    const kategorie = btn.dataset.filter;
    // Auswahl in der Adresse merken, damit „Zurück“ und geteilte Links funktionieren.
    history.replaceState(null, '', kategorie ? `#${encodeURIComponent(kategorie)}` : location.pathname);
    apply(kategorie);
  });

  apply(used.find(k => `#${encodeURIComponent(k)}` === location.hash) || '');
}

async function initRueckblicke() {
  const timeline = document.getElementById('rueckblickeTimeline');
  if (!timeline) return;

  try {
    const { kategorien, rueckblicke } = await loadJson(`${RUECKBLICKE_DATA}/index.json`);
    initRueckblickeFilter(timeline, rueckblicke, kategorien);
  } catch (err) {
    console.warn('Rückblicke Ladefehler:', err.message);
    timeline.innerHTML = '<div class="termine-empty">Rückblicke konnten nicht geladen werden.</div>';
  } finally {
    document.getElementById('rueckblickeLoading')?.remove();
  }
}

// ── DETAILSEITE ──────────────────────────────────────────────────────────────
function renderRueckblickPhotos(album, albumIndex, limit) {
  return album.bilder.slice(0, limit).map((path, idx) => `
    <button class="rueckblick-photo" type="button" data-album="${albumIndex}" data-index="${idx}">
      <img src="${escapeHtml(path)}" alt="" loading="lazy" />
    </button>
  `).join('');
}

function renderRueckblickAlbum(album, albumIndex, bare) {
  const count = album.bilder.length;
  const remaining = Math.max(0, count - ALBUM_PREVIEW);
  const photosHtml = `
    <div class="rueckblick-photo-grid">${renderRueckblickPhotos(album, albumIndex, ALBUM_PREVIEW)}</div>
    ${remaining ? `<button class="btn btn-green rueckblick-load-photos" type="button" data-album="${albumIndex}">Weitere ${remaining} Bilder laden</button>` : ''}`;

  if (bare) return `<div class="rueckblick-album-inline">${photosHtml}</div>`;

  return `
    <section class="rueckblick-detail-block rueckblick-album-block">
      <h2>${escapeHtml(album.titel)}</h2>
      ${album.titel === 'Bilder' ? '' : `<p class="rueckblick-detail-muted">${count} Bilder</p>`}
      ${photosHtml}
    </section>`;
}

function initRueckblickPhotos(content, albums) {
  const openLightbox = initLightbox();

  // Titelbild und Bilder im Text anklickbar machen (verlinkte Bilder behalten ihren Link).
  const textImages = [...content.querySelectorAll('.rueckblick-detail-cover, .rueckblick-detail-text img')]
    .filter(img => !img.closest('a'));
  textImages.forEach(img => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'rueckblick-zoom';
    button.setAttribute('aria-label', img.alt ? `${img.alt} vergrößern` : 'Bild vergrößern');
    img.replaceWith(button);
    button.append(img);
  });

  content.addEventListener('click', e => {
    const zoom = e.target.closest('.rueckblick-zoom');
    if (zoom) {
      const index = textImages.indexOf(zoom.querySelector('img'));
      openLightbox(textImages.map(img => img.src), index);
      return;
    }

    const photo = e.target.closest('.rueckblick-photo');
    if (photo) {
      openLightbox(albums[photo.dataset.album].bilder, Number(photo.dataset.index));
      return;
    }

    const more = e.target.closest('.rueckblick-load-photos');
    if (more) {
      more.previousElementSibling.innerHTML = renderRueckblickPhotos(albums[more.dataset.album], more.dataset.album);
      more.remove();
    }
  });
}

async function initRueckblickDetailPage() {
  const content = document.getElementById('rueckblickDetailContent');
  if (!content) return;

  const params = new URLSearchParams(location.search);
  const id = params.get('id');
  if (!id) {
    content.innerHTML = '<div class="termine-empty">Kein Rückblick angegeben.</div>';
    return;
  }

  try {
    const meta = await loadJson(`${RUECKBLICKE_DATA}/${encodeURIComponent(id)}.json`);
    const albums = meta.albums.map(album => ({
      ...album,
      bilder: album.bilder.map(path => rueckblickAssetPath(id, path))
    }));
    const title = meta.titel || id;
    document.title = `${title} – Trachtenkapelle Riezlern`;
    document.getElementById('rueckblickDetailTitle').textContent = title;
    document.getElementById('rueckblickDetailDate').innerHTML = formatRueckblickDate(meta);
    document.getElementById('rueckblickDetailTags').innerHTML = renderRueckblickTags(rueckblickTagList(meta));
    document.getElementById('rueckblickDetailLead').textContent = meta.beschreibung || '';

    const albumOnly = !meta.inhalt && albums.length === 1;

    content.innerHTML = `
      ${meta.detailbild ? `<img class="rueckblick-detail-cover" src="${escapeHtml(rueckblickAssetPath(id, meta.detailbild))}" alt="${escapeHtml(title)}" />` : ''}
      ${meta.inhalt ? `<div class="artikel-text rueckblick-detail-text">${meta.inhalt}</div>` : ''}
      ${albums.map((album, index) => renderRueckblickAlbum(album, index, albumOnly)).join('')}
    `;

    initRueckblickPhotos(content, albums);
  } catch (err) {
    console.warn('Rückblick Detail Ladefehler:', err.message);
    content.innerHTML = '<div class="termine-empty">Dieser Rückblick konnte nicht geladen werden.</div>';
  }
}

initHomeRueckblicke();
initRueckblicke();
initRueckblickDetailPage();
