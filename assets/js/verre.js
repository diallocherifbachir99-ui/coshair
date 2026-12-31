/* COSHAIR, verre liquide (barre du haut, plaques des beurres). Une carte de déplacement calculée à la taille
   et à la forme de chaque plaque courbe ce qui passe derrière ses bords, comme une lentille.
   Navigateurs Chromium ; ailleurs, verre dépoli (CSS). data-force : déviation, data-bord : largeur du biseau, data-flou. */
(() => {
  const verres = [...document.querySelectorAll('.verre')]; if (!verres.length) return;
  if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) addEventListener('pointermove', (e) => verres.forEach((v) => { const q = v.getBoundingClientRect(); if (q.bottom < 0 || q.top > innerHeight) return; v.parentNode.style.setProperty('--x', `${((e.clientX - q.left) / q.width * 100).toFixed(1)}%`); }), { passive: true });
  if (!window.chrome || !CSS.supports('backdrop-filter', 'url(#a)')) return;
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute'; document.body.append(svg);
  let n = 0;
  function carte(v) {
    const w = Math.round(v.offsetWidth), h = Math.round(v.offsetHeight); if (!w || !h || v._cle === `${w}x${h}`) return; v._cle = `${w}x${h}`;
    const s = getComputedStyle(v), ray = (k) => Math.min(h / 2, w / 2, parseFloat(s[k]) || 0), R = [[ray('borderTopLeftRadius'), ray('borderTopRightRadius')], [ray('borderBottomLeftRadius'), ray('borderBottomRightRadius')]];
    const force = +v.dataset.force || 58, bord = Math.min(+v.dataset.bord || 24, h * 0.36), c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = i + 0.5 - w / 2, py = j + 0.5 - h / 2, r = R[py < 0 ? 0 : 1][px < 0 ? 0 : 1], qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r), l = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)), prof = r - l - Math.min(Math.max(qx, qy), 0);
      let nx = 0, ny = 0; if (qx > 0 && qy > 0) { nx = qx / (l || 1); ny = qy / (l || 1); } else if (qx > qy) nx = 1; else ny = 1;
      const t = Math.min(1, Math.max(0, 1 - prof / bord)), m = 1 - Math.sqrt(1 - t * t), k = (j * w + i) * 4;   // profil d'un bord bombé
      d[k] = 127.5 - Math.sign(px) * nx * m * 127; d[k + 1] = 127.5 - Math.sign(py) * ny * m * 127; d[k + 2] = 128; d[k + 3] = 255;
    }
    x.putImageData(im, 0, 0); if (v._f) v._f.remove(); const id = `lentille${++n}`, g = document.createElementNS(NS, 'g'); v._f = g;
    g.innerHTML = `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="m" preserveAspectRatio="none"/><feGaussianBlur in="SourceGraphic" stdDeviation="${+v.dataset.flou || 1.6}" result="f"/><feDisplacementMap in="f" in2="m" scale="${force}" xChannelSelector="R" yChannelSelector="G" result="g"/><feColorMatrix in="g" type="saturate" values="1.35"/></filter>`;
    svg.append(g); v.style.backdropFilter = `url(#${id})`;
  }
  const ro = new ResizeObserver((es) => es.forEach((e) => carte(e.target))); verres.forEach((v) => ro.observe(v));
})();
