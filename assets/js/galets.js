/* COSHAIR, cadres liquides des trois soins : bol (crème), goutte (huile), capsule (shampoing).
   Le contour ondule, s'agite avec la vitesse du défilement et passe d'une forme à l'autre. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), doux = (x) => x * x * (3 - 2 * x);
  const N = 120, ANG = Array.from({ length: N }, (_, i) => -Math.PI / 2 + i / N * 2 * Math.PI), CO = ANG.map(Math.cos), SI = ANG.map(Math.sin);
  // repère : cadre de largeur 1 et de hauteur h, centre du rayon en (0,5 ; 0,56 h)
  const HT = 1.25, CX = 0.5, CY = 0.56 * HT, B = 0.025;
  const arrondi = (nh, nb) => (x, y) => { const u = Math.abs(x - 0.5) / (0.5 - B), v = (y - HT / 2) / (HT / 2 - B); return Math.pow(u, v < 0 ? nh : nb) + Math.pow(Math.abs(v), v < 0 ? nh : nb) < 1; };
  const R = 0.5 - B, YC = HT - B - R, goutte = (x, y) => {   // cercle, puis deux tangentes jusqu'à la pointe légèrement adoucie
    if (Math.hypot(x - 0.5, y - YC) < R) return true; const L = YC - B, s = R / L, yt = YC - R * s; return y > B && y < yt && Math.abs(x - 0.5) < (y - B) * Math.tan(Math.asin(s)); };
  const rayons = (dans) => ANG.map((_, i) => { let a = 0, b = 1.4; for (let k = 0; k < 22; k++) { const m = (a + b) / 2; dans(CX + CO[i] * m, CY + SI[i] * m) ? a = m : b = m; } return a; });
  const FORMES = [rayons(arrondi(5.5, 2.15)), rayons(goutte), rayons(arrondi(2.1, 6)), rayons(arrondi(3.4, 3.4))], ROND = ANG.map(() => 0.36);
  const contour = (r, t, a, k = 1) => { let s = ''; for (let i = 0; i < N; i++) { const q = ANG[i], o = a * (Math.sin(3 * q + t * 1.15) + 0.7 * Math.sin(2 * q - t * 0.8 + 1) + 0.45 * Math.sin(5 * q + t * 1.7)), m = Math.max(0, r[i] * k + o); s += `${i ? ',' : ''}${((CX + CO[i] * m) * 100).toFixed(2)}% ${((CY + SI[i] * m) / HT * 100).toFixed(2)}%`; } return `polygon(${s})`; };

  /* photos du rituel : cadre de proportions libres ; mousse (laver), galet de crème (nourrir), goutte inclinée (sceller) */
  const M = 240, AN = Array.from({ length: M }, (_, i) => -Math.PI / 2 + i / M * 2 * Math.PI), AC = AN.map(Math.cos), AS = AN.map(Math.sin);
  const quart = (nhg, nhd, nbd, nbg) => (h) => AN.map((_, i) => { const n = AS[i] < 0 ? (AC[i] < 0 ? nhg : nhd) : (AC[i] < 0 ? nbg : nbd); return Math.pow(Math.pow(Math.abs(AC[i]) / 0.47, n) + Math.pow(Math.abs(AS[i]) / (h / 2 - 0.03), n), -1 / n); });
  const LIBRES = [quart(3, 3, 3, 3), quart(2.05, 5.5, 2.05, 5.5), quart(2.1, 16, 2.1, 2.1)];
  const libre = (g, t, a, k, e, d) => { const h = g.h; let s = ''; for (let i = 0; i < M; i++) { const q = AN[i];
    let r = g.l[i]; if (g.geste === 0) r *= 0.9 + 0.1 * Math.sqrt(Math.pow(Math.cos(4.5 * q + d), 2) + 0.012);   // lobes de mousse, qui tournent lentement
    const rond = 0.3 * Math.min(1, h), o = a * (Math.sin(3 * q + t * 1.15) + 0.7 * Math.sin(2 * q - t * 0.8 + 1) + 0.45 * Math.sin(5 * q + t * 1.7)), m = Math.max(0, (rond + (r - rond) * e + o) * k);
    s += `${i ? ',' : ''}${((0.5 + AC[i] * m) * 100).toFixed(2)}% ${((0.5 + AS[i] * m / h) * 100).toFixed(2)}%`; } return `polygon(${s})`; };
  const gestes = [...document.querySelectorAll('.geste')];

  const galets = [...document.querySelectorAll('.galet')].map((el) => ({ el, p: el.querySelector('.galet__p'), f: el.querySelector('.galet__f'), geste: el.dataset.geste === undefined ? -1 : +el.dataset.geste, h: 0, l: null, fixe: el.dataset.forme === undefined ? -1 : +el.dataset.forme, r: null, n: -1, agite: 0, vu: false }));
  const vues = [...document.querySelectorAll('.soins__v img')], io = new IntersectionObserver((es) => es.forEach((e) => { galets.find((g) => g.el === e.target).vu = e.isIntersecting; }), { rootMargin: '15% 0px' });
  galets.forEach((g) => io.observe(g.el));
  document.addEventListener('click', (e) => { const l = e.target.closest('.qte button') && e.target.closest('.ligne'); if (l) galets.find((g) => l.contains(g.el)).agite = 1.6; });   // la photo frémit quand on change la quantité
  let last = performance.now(), yp = scrollY, vit = 0;
  const pose = (g, r, t, a, e) => { g.p.style.clipPath = contour(r, t, a); g.f.style.clipPath = contour(r, t - 0.7, a * 1.5); g.el.style.setProperty('--e', e.toFixed(3)); };
  function tour(now) {
    const dt = Math.min(64, now - last) / 1000, t = now / 1000; last = now; const v = dt ? Math.abs(scrollY - yp) / dt / innerHeight : 0; yp = scrollY; vit += (clamp(v / 1.6) - vit) * (1 - Math.exp(-dt * (v > vit ? 7 : 2.6)));
    for (const g of galets) {
      if (!g.vu || !g.el.offsetWidth) continue;
      if (g.geste >= 0) {   // la photo se contracte comme une goutte quand la carte suivante monte, et s'ouvre quand la sienne arrive
        const h = g.el.offsetHeight / g.el.offsetWidth; if (Math.abs(h - g.h) > 0.002) { g.h = h; g.l = LIBRES[g.geste](h); g.n = -1; }
        if (reduce) { if (g.n) { g.n = 0; g.p.style.clipPath = g.f.style.clipPath = libre(g, 0, 0, 1, 1, 0.5); } continue; }
        const q = g.el.getBoundingClientRect(), s = gestes[g.geste + 1], c = s ? clamp((q.bottom - s.getBoundingClientRect().top) / q.height) : 0, e = doux(clamp((innerHeight - q.top) / (Math.min(innerHeight, q.height) * 0.85))), k = clamp(1 - 2.15 * c), a = 0.0035 + 0.011 * vit;
        g.p.style.clipPath = libre(g, t, a, k, e, 0.5 + t * 0.16); g.f.style.clipPath = libre(g, t - 0.7, a * 1.5, k, e, 0.5 + t * 0.16); g.el.style.setProperty('--e', (e * (1 - c)).toFixed(3));
        if (s) { const tx = gestes[g.geste].firstElementChild; tx.style.opacity = clamp((s.getBoundingClientRect().top - tx.lastElementChild.getBoundingClientRect().bottom) / 48).toFixed(2); }   // le texte s'efface avant d'être recouvert
        continue;
      }
      const n = g.fixe >= 0 ? g.fixe : Math.max(0, vues.filter((x) => x.classList.contains('on')).length - 1, vues.reduce((m, x, i) => x.classList.contains('on') ? i : m, 0));
      if (reduce) { if (g.n !== n) { g.n = n; pose(g, FORMES[n], 0, 0, 1); } continue; }
      const q = g.el.getBoundingClientRect(), e = doux(clamp((innerHeight - q.top) / (Math.min(innerHeight, q.height) * 0.8)));
      if (n !== g.n) { if (g.n >= 0) g.agite = 1; g.n = n; } g.agite *= Math.exp(-dt * 2.2);
      if (!g.r) g.r = FORMES[n].slice(); const k = 1 - Math.exp(-dt * 5); for (let i = 0; i < N; i++) g.r[i] += (FORMES[n][i] - g.r[i]) * k;
      pose(g, e < 1 ? g.r.map((x, i) => ROND[i] + (x - ROND[i]) * e) : g.r, t, 0.0035 + 0.011 * vit + 0.014 * g.agite, e);
    }
    requestAnimationFrame(tour);
  }
  requestAnimationFrame(tour);
})();
