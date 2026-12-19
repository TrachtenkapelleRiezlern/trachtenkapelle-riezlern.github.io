// Kopfzeile, Fußzeile und Menü. Wird auf jeder Seite geladen.
// Menüpunkte und Fußzeile hier ändern, dann gelten sie überall.

const HEADER_HTML = `<nav>
  <a class="nav-logo" href="index.html" aria-label="Trachtenkapelle Riezlern – Startseite">
    <img src="images/logo.png" alt="Trachtenkapelle Riezlern" class="nav-logo-img" />
  </a>
  <ul class="nav-links">
    <li><a href="index.html">Startseite</a></li>
    <li><a href="verein.html">Verein</a></li>
    <li><a href="termine.html">Termine</a></li>
    <li><a href="rueckblicke.html">Rückblicke</a></li>
    <li><a href="index.html#instagram">Instagram</a></li>
    <li><a href="kontakt.html" class="nav-btn">Kontakt</a></li>
  </ul>
  <button class="nav-hamburger" id="hamburger" aria-label="Menü öffnen" aria-expanded="false">
    <span></span><span></span><span></span>
  </button>
</nav>

<div class="mobile-menu" id="mobileMenu" role="navigation" aria-label="Mobile Navigation">
  <a href="index.html">Startseite</a>
  <a href="verein.html">Verein</a>
  <a href="termine.html">Termine</a>
  <a href="rueckblicke.html">Rückblicke</a>
  <a href="index.html#instagram">Instagram</a>
  <a href="kontakt.html" class="m-btn">Kontakt</a>
</div>

<!-- <a href="geburtstagsfest.html" class="nav-birthday-pill" id="birthdayPill" aria-label="ZÄÄMA 2hundertzehn – Unser Geburtstagsfest">
  <span class="nbp-zaema">ZÄÄMA</span>
  <span class="nbp-zahl"><span class="nbp-2">2</span><span class="nbp-rest">hundert<br/>zehn</span></span>
  <span class="nbp-date">28. Juni 2026</span>
</a> -->`;

const FOOTER_HTML = `<footer>
  <div class="footer-inner">
    <div class="footer-brand">
      <div class="footer-brand-name">Trachtenkapelle Riezlern</div>
      <p>Die erste Kapelle des Kleinwalsertals – seit über 200 Jahren Musik, Gemeinschaft und Tradition in Riezlern, Vorarlberg.</p>
    </div>
    <div class="footer-col">
      <h4>Verein</h4>
      <ul>
        <li><a href="verein.html">Unser Verein</a></li>
        <li><a href="musikanten.html">Mitglieder</a></li>
        <li><a href="verein.html#vorstandschaft">Vorstand</a></li>
        <li><a href="verein.html#jugend">Jugendarbeit</a></li>
        <li><a href="verein.html#alphorn">Alphorn</a></li>
        <li><a href="geschichte.html">Geschichte</a></li>
      </ul>
    </div>
    <div class="footer-col">
      <h4>Erleben</h4>
      <ul>
        <li><a href="index.html">Startseite</a></li>
        <li><a href="termine.html">Termine</a></li>
        <li><a href="rueckblicke.html">Rückblicke</a></li>
        <li><a href="index.html#instagram">Instagram</a></li>
      </ul>
    </div>
  </div>
  <div class="footer-bottom">
    <span>© 2026 Trachtenkapelle Riezlern · Riezlern, Kleinwalsertal</span>
    <span><a href="musik.html">Musikarchiv</a> · <a href="kontakt.html">Kontakt</a> · <a href="impressum.html">Impressum &amp; Datenschutz</a></span>
  </div>
</footer>`;

function injectHeaderFooter() {
  const headerEl = document.getElementById('site-header');
  const footerEl = document.getElementById('site-footer');
  if (headerEl) headerEl.outerHTML = HEADER_HTML;
  if (footerEl) footerEl.outerHTML = FOOTER_HTML;
}

function initHamburger() {
  const hamburger  = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');
  if (!hamburger || !mobileMenu) return;
  hamburger.addEventListener('click', () => {
    const open = mobileMenu.classList.toggle('open');
    hamburger.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', open);
  });
  mobileMenu.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => { mobileMenu.classList.remove('open'); hamburger.classList.remove('open'); })
  );
  document.addEventListener('click', e => {
    if (!hamburger.contains(e.target) && !mobileMenu.contains(e.target)) {
      mobileMenu.classList.remove('open'); hamburger.classList.remove('open');
    }
  });
}

function initActiveNav() {
  const page = window.location.pathname.split('/').pop() || 'index.html';
  const rueckblickePages = ['rueckblick.html'];
  const navPage = page === 'geschichte.html'
    ? 'verein.html'
    : rueckblickePages.includes(page) ? 'rueckblicke.html' : page;

  document.querySelectorAll('.nav-links a, .mobile-menu a').forEach(a => {
    const href = a.getAttribute('href') || '';
    // Anchor-only links (z.B. index.html#instagram) nicht als aktiv markieren
    const hrefPage = href.split('#')[0];
    if (hrefPage && hrefPage !== '' && navPage === hrefPage && !href.includes('#')) a.classList.add('active');
  });
}

function initBirthdayPill() {
  const pill = document.getElementById('birthdayPill');
  if (!pill) return;
  const NAV_HEIGHT = parseInt(getComputedStyle(document.documentElement)
    .getPropertyValue('--nav-height')) || 70;
  const THRESHOLD = NAV_HEIGHT + 20;

  function update() {
    if (window.scrollY > THRESHOLD) {
      pill.classList.add('pill-visible');
    } else {
      pill.classList.remove('pill-visible');
    }
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
}

injectHeaderFooter();
initHamburger();
initActiveNav();
initBirthdayPill();
