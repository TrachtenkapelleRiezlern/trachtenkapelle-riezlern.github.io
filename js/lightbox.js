// Großansicht der Fotos auf der Rückblick-Detailseite (HTML dazu in rueckblick.html).

// Liefert eine Funktion, die die Großansicht öffnet: open(bilder, index)
export function initLightbox() {
  const lightbox = document.getElementById('rueckblick-lightbox');
  const img = document.getElementById('rueckblick-lb-img');
  const counter = document.getElementById('rueckblick-lb-counter');
  let images = [];
  let current = 0;

  function show(index) {
    current = (index + images.length) % images.length;
    img.src = images[current];
    counter.textContent = `${current + 1} / ${images.length}`;
  }

  function close() {
    lightbox.classList.remove('lb-open');
    document.body.style.overflow = '';
  }

  ['rueckblick-lb-backdrop', 'rueckblick-lb-img', 'rueckblick-lb-close'].forEach(id =>
    document.getElementById(id).addEventListener('click', close)
  );
  document.getElementById('rueckblick-lb-prev').addEventListener('click', () => show(current - 1));
  document.getElementById('rueckblick-lb-next').addEventListener('click', () => show(current + 1));
  document.addEventListener('keydown', e => {
    if (!lightbox.classList.contains('lb-open')) return;
    if (e.key === 'ArrowRight') show(current + 1);
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'Escape') close();
  });

  return function open(bilder, index) {
    images = bilder;
    lightbox.classList.toggle('lb-single', images.length === 1);
    show(index);
    lightbox.classList.add('lb-open');
    document.body.style.overflow = 'hidden';
  };
}
