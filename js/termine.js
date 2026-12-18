// Termine: Vorschau auf der Startseite und Liste auf termine.html.

import { escapeHtml, loadJson, parseDatum } from './util.js';

const TERMINE_INDEX = 'Termine/index.json';
const MAX_HERO_TERMINE = 5;
const TERMINE_INITIAL = 5;  // sichtbar bevor "mehr anzeigen" geklickt wird
const KATEGORIE_LABEL = { konzert:'Konzert', kirchliches:'Kirchliches', fest:'Fest', auswaerts:'Auswärtsspiel', sonstiges:'Sonstiges' };

let _allTermine = [];

async function loadTermine() {
  const index = await loadJson(TERMINE_INDEX);
  const now = new Date(); now.setHours(0,0,0,0);

  return index
    .map((t, idx) => ({
      ...t,
      _ordner: t.id || t._ordner || String(idx)
    }))
    .filter(t => new Date(t.datum + 'T00:00:00') >= now)
    .sort((a,b) => new Date(a.datum) - new Date(b.datum));
}

function terminElementId(t) {
  return `termin-${t._ordner || String(t.datum || '').replaceAll('-', '_')}`;
}

function resolveTerminMapQuery(ort = '') {
  const normalized = String(ort).toLowerCase();
  if (!normalized.trim()) return '';
  if (normalized.includes('gemeindeamt') || normalized.includes('gemeindeplatz')) {
    return 'Walserstraße 52, 6991 Riezlern';
  }
  if (normalized.includes('walserhaus') || normalized.includes('hirschegg')) {
    return 'Walserstraße 264, 6992 Hirschegg';
  }
  if (normalized.includes('kirche riezlern')) {
    return 'Walserstraße 132, 6991 Riezlern';
  }
  return ort;
}

function googleMapsUrl(ort = '') {
  const query = resolveTerminMapQuery(ort);
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : '';
}

function renderTerminLocationLink(ort) {
  const url = googleMapsUrl(ort);
  if (!url) return '';
  return ` · <a class="tc-map-link" href="${escapeHtml(url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Google Maps</a>`;
}

function renderHeroTermine(termine) {
  const list = document.getElementById('heroTermineList');
  if (!list) return;
  list.classList.remove('loading');
  list.innerHTML = '';

  if (!termine.length) {
    list.innerHTML = '<span style="color:rgba(255,255,255,0.4);padding:0 24px;font-size:0.8rem;">Keine bevorstehenden Termine</span>';
    return;
  }

  termine.slice(0, MAX_HERO_TERMINE).forEach(t => {
    const { day, month, time } = parseDatum(t);
    const el = document.createElement('a');
    el.className = 'hero-termin';
    el.href = `termine.html#${encodeURIComponent(terminElementId(t))}`;
    el.innerHTML = `
      <div class="ht-date"><div class="ht-day">${day}</div><div class="ht-month">${month}</div></div>
      <!-- <div class="ht-divider"></div> -->
      <div class="ht-info">
        <div class="ht-title">${escapeHtml(t.titel)}</div>
        <div class="ht-details">${escapeHtml(time)}${t.ort ? ' · ' + escapeHtml(t.ort) : ''}</div>
      </div>`;
    list.appendChild(el);
  });
}

function renderTerminePage(termine, filter = 'all') {
  const container = document.getElementById('termineList');
  const moreBtn   = document.getElementById('termineMoreBtn');
  if (!container) return;
  document.getElementById('termineLoading')?.remove();

  const filtered = filter === 'all' ? termine : termine.filter(t => {
    const kat = (t.kategorie || 'sonstiges');
    // Support both old keys (konzert/prozession/fest) and new keys
    const aliases = { konzerte:'konzerte', kirchliches:'kirchliches', feste:'feste' };
    return kat === filter || aliases[kat] === filter;
  });
  container.innerHTML = '';

  if (!filtered.length) {
    container.innerHTML = '<div class="termine-empty">Keine Termine in dieser Kategorie.</div>';
    if (moreBtn) moreBtn.style.display = 'none';
    return;
  }

  filtered.forEach((t, idx) => {
    const { day, month, monthLong, weekday, year, time } = parseDatum(t);
    const kat  = KATEGORIE_LABEL[t.kategorie] || 'Veranstaltung';
    const bild = t.bilder?.length ? `Termine/${t._ordner}/${t.bilder[0]}` : null;

    const card = document.createElement('div');
    card.className = 'termin-card' + (idx >= TERMINE_INITIAL ? ' termin-hidden' : '');
    card.id = terminElementId(t);
    card.tabIndex = -1;
    card.innerHTML = `
      <div class="tc-date"><div class="tc-day">${day}</div><div class="tc-month">${month}</div></div>
      <div class="tc-info">
        <div class="tc-title">${t.titel}</div>
        <div class="tc-meta">
          ${weekday}, ${day}. ${monthLong} ${year}
          ${t.uhrzeit ? ' · ' + time : ''}
          ${t.ort     ? ' · ' + t.ort  : ''}
          ${t.ort     ? renderTerminLocationLink(t.ort) : ''}
        </div>
        ${t.beschreibung ? `<div class="tc-desc">${t.beschreibung.substring(0,160)}${t.beschreibung.length>160?'…':''}</div>` : ''}
        ${t.eintritt    ? `<div class="tc-eintritt">🎟 Eintritt: ${t.eintritt}</div>` : ''}
      </div>
      <div class="tc-right">
        ${bild ? `<img class="tc-img" src="${bild}" alt="${t.titel}" loading="lazy" />` : ''}
        <span class="tc-badge">${kat}</span>
      </div>`;
    container.appendChild(card);
  });

  // "Mehr anzeigen"-Button
  if (moreBtn) {
    if (filtered.length > TERMINE_INITIAL) {
      moreBtn.style.display = '';
      moreBtn.textContent = `Alle ${filtered.length} Termine anzeigen ▾`;
      moreBtn.onclick = () => {
        container.querySelectorAll('.termin-hidden').forEach(el => el.classList.remove('termin-hidden'));
        moreBtn.style.display = 'none';
      };
    } else {
      moreBtn.style.display = 'none';
    }
  }

  scrollToTargetTermin();
}

function scrollToTargetTermin() {
  if (!location.hash.startsWith('#termin-')) return;
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (!target) return;

  if (target.classList.contains('termin-hidden')) {
    document.querySelectorAll('.termin-hidden').forEach(el => el.classList.remove('termin-hidden'));
    const moreBtn = document.getElementById('termineMoreBtn');
    if (moreBtn) moreBtn.style.display = 'none';
  }

  requestAnimationFrame(() => {
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.focus({ preventScroll: true });
    target.classList.add('termin-highlight');
    window.setTimeout(() => target.classList.remove('termin-highlight'), 2600);
  });
}

function initTermineFilter() {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderTerminePage(_allTermine, btn.dataset.filter);
    });
  });
}

async function initTermine() {
  const hasHero = !!document.getElementById('heroTermineList');
  const hasPage = !!document.getElementById('termineList');
  if (!hasHero && !hasPage) return;

  try {
    _allTermine = await loadTermine();
    if (hasHero) renderHeroTermine(_allTermine);
    if (hasPage) { initTermineFilter(); renderTerminePage(_allTermine, 'all'); }
  } catch (err) {
    console.warn('Termine Ladefehler:', err.message);
    const heroList = document.getElementById('heroTermineList');
    if (heroList) { heroList.classList.remove('loading'); heroList.innerHTML = ''; }
    const termineList = document.getElementById('termineList');
    if (termineList) {
      document.getElementById('termineLoading')?.remove();
      termineList.innerHTML = '<div class="termine-empty">Termine konnten nicht geladen werden.<br/><small>Bitte <code>sync_termine.py</code> ausführen und <code>Termine/index.json</code> prüfen.</small></div>';
    }
  }
}

initTermine();
