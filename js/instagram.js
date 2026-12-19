// 2-Klick-Lösung für das Instagram-Embed (DSGVO-konform).
// Lädt das Instagram-Iframe erst nach ausdrücklicher Zustimmung per Klick.

function initInstagramEmbed() {
  const wrap = document.getElementById('instaEmbedWrap');
  const btn = document.getElementById('instaLoadBtn');
  if (!wrap || !btn) return;

  btn.addEventListener('click', () => {
    const src = wrap.dataset.embedSrc;
    if (!src) return;

    const iframe = document.createElement('iframe');
    iframe.src = src;
    iframe.title = 'Instagram @trachtenkapelle_riezlern';
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    wrap.replaceChildren(iframe);
  });
}

initInstagramEmbed();
