/* COSHAIR. Le plan 1 se joue seul au chargement, le défilement parcourt les plans 2 à 6,
   puis le mot COSHAIR passe derrière les produits et la goutte du robinet ouvre la page. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), range = (x, a, b) => clamp((x - a) / (b - a));
  const doux = (x) => x * x * x * (x * (x * 6 - 15) + 10), mix = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
  root.classList.add('js');
  const film = $('#film'), scene = $('#scene'), plateau = $('#plateau'), ks = $$('.k'), v = $('#v'), mot = $('#mot'), der = $('.derriere');
  const txts = $$('.txt'), goutte = $('#goutte'), o1 = $('#onde1'), o2 = $('#onde2'), indice = $('#indice'), tete = $('#tete');
  const son = (k, ...a) => { if (window.SON) window.SON[k](...a); };   // la page marche sans le son
  let lenis = null;
  if (!reduce && window.Lenis) lenis = new Lenis({ lerp: 0.1, smoothWheel: true });

  const NK = 6, FIN = 6.2, MOT = FIN + 0.75, LIRE = MOT + 0.35, CHUTE = LIRE + 0.75, OUVRE = CHUTE + 0.75, D = OUVRE + 0.05;
  film.style.height = `${(D + 1) * 100}lvh`;

  /* ---- film et carte de vitesse ---- */
  const F = window.FILM || null, VIDEO = !!(F && !reduce), FPS = F ? F.fps : 24, U = F ? F.U : [0, 1], NI = U.length - 1, FINT = NI / FPS, T1 = F ? F.debuts[1] : 4.8;
  const uAt = (t) => { const f = clamp(t * FPS, 0, NI), i = Math.min(NI - 1, Math.floor(f)); return U[i] + (U[i + 1] - U[i]) * (f - i); }, U1 = F ? uAt(T1) : 0;
  const timeAt = (s) => { if (s <= 0) return T1; if (s >= FIN) return FINT; const u = U1 + (s / FIN) * (1 - U1); let a = 0, b = NI; while (b - a > 1) { const m = (a + b) >> 1; U[m] <= u ? a = m : b = m; } return (a + (u - U[a]) / Math.max(1e-6, U[b] - U[a])) / FPS; };
  const pAtT = (t) => { const d = F.debuts, f = F.fins; for (let i = 0; i < d.length; i++) { const a = i ? (d[i] + f[i - 1]) / 2 : 0, b = i < d.length - 1 ? (d[i + 1] + f[i]) / 2 : f[i]; if (t < b || i === d.length - 1) return i + clamp((t - a) / (b - a)); } return NK; };
  let pret = false, seek = false, cur = 0, sansFilm = !VIDEO, h = 0, joue = true, t0 = 0, charge = VIDEO ? 0 : 1, entre = false;
  const DUREE = 5.2;   // révélation : départ et arrivée en douceur
  if (VIDEO) {
    v.addEventListener('seeked', () => { seek = false; });
    v.addEventListener('error', () => { if (!pret) sansFilm = true; });
    fetch(matchMedia('(max-width: 800px)').matches ? F.mobile : F.bureau).then((r) => { if (!r.ok) throw 0; const n = +r.headers.get('Content-Length'); if (!n || !r.body) return r.blob();
      const l = r.body.getReader(), m = []; let o = 0; const lire = () => l.read().then(({ done, value }) => { if (done) return new Blob(m, { type: 'video/mp4' }); m.push(value); o += value.length; charge = Math.min(0.99, o / n); return lire(); }); return lire(); }).then((b) => {
      v.addEventListener('loadeddata', () => { pret = true; v.style.opacity = 1; ks.forEach((k) => { k.style.visibility = 'hidden'; }); }, { once: true });
      v.src = URL.createObjectURL(b); v.load();
    }).catch(() => { sansFilm = true; });
    addEventListener('touchstart', () => { v.play().then(() => v.pause()).catch(() => {}); }, { once: true, passive: true });
  }

  /* ---- cadrage : plein écran en paysage ; en portrait la fenêtre suit le produit [centre x, largeur en écrans] ---- */
  const CADRE = [[0.575, 1.6], [0.575, 1.6], [0.58, 1.6], [0.575, 2.3], [0.57, 2.3], [0.57, 2.1], [0.505, 1.4]];
  let W = 0, H = 0, portrait = false, bx = 0, by = 0, bw = 0;
  const taille = () => { mot.style.width = ''; W = scene.clientWidth; H = scene.clientHeight; portrait = W / H < 1.15; root.classList.toggle('portrait', portrait); };
  taille(); addEventListener('resize', taille);
  const cadrer = (p) => {
    if (portrait) {
      const i = Math.min(NK - 1, Math.floor(p)), t = doux(p - i), a = CADRE[i], b = CADRE[i + 1];
      bw = Math.min(mix(a[1], b[1], t) * W, H * 0.62 * 16 / 9); bw = Math.max(bw, W * 1.35);
      bx = W / 2 - mix(a[0], b[0], t) * bw; by = H * 0.4 - bw * 9 / 32;
    } else { bw = Math.max(W, H * 16 / 9); bx = (W - bw) / 2; by = (H - bw * 9 / 16) / 2; }
    plateau.style.transform = `translate(${bx.toFixed(2)}px,${by.toFixed(2)}px) scale(${(bw / W).toFixed(5)})`;
  };

  /* ---- écran d'entrée : chaque coup de pompe verse une goutte dans le C. Le niveau ne dépasse jamais le chargement
     réel du film ; après 15 s on peut entrer quand même, la page montre alors ses images fixes. ---- */
  (() => {
    const e = $('#entree'), pompe = $$('.pompe', e), vague = $('#vague'), larme = $('#larme'), pct = $('#pct'), bt = $('#entrer'), rond = $('#entreeO');
    const autres = [$('.saut'), tete, $('main'), $('.pied')], COUP = 0.86, NB = 5, debut = performance.now();
    history.scrollRestoration = 'manual'; scrollTo(0, 0); if (lenis) lenis.stop(); autres.forEach((x) => { x.inert = true; });
    let t = 0, last = debut, coup = 0, but = 0, niv = 0, plein = false, sortie = 0, vu = -1, cyc = -1;
    const poser = (n) => {
      const c = Math.round(n * 100); if (c !== vu) { vu = c; pct.textContent = `${c}\u00a0%`; pct.setAttribute('aria-valuenow', c); }
      vague.setAttribute('transform', `translate(${(-(performance.now() / 6) % 400).toFixed(1)} ${mix(530, -20, n).toFixed(1)})`);
    };
    const goutteA = (ech, y, sy = ech) => larme.setAttribute('transform', `translate(447.7 ${y.toFixed(1)}) scale(${ech.toFixed(3)} ${sy.toFixed(3)}) translate(-447.7 -202)`);
    const pret100 = () => { plein = true; niv = 1; poser(1); goutteA(1, 202); pompe.forEach((p) => p.removeAttribute('transform')); bt.disabled = false; bt.focus({ preventScroll: true }); };
    const ouvrir = () => {
      if (!plein || sortie) return; sortie = performance.now(); entre = true; son('entrer');
      if (pret) v.play().then(() => v.pause()).catch(() => {}); else { joue = false; h = T1; }
      autres.forEach((x) => { x.inert = false; });
      if (reduce) fermer();
    };
    const fermer = () => { root.classList.remove('verrou'); e.remove(); if (lenis) lenis.start(); };
    bt.addEventListener('click', ouvrir);
    const clavier = () => { root.classList.add('clavier'); }; addEventListener('keydown', clavier); addEventListener('pointerdown', () => root.classList.remove('clavier'));
    // le bouton penche vers la souris et la suit un peu
    if (!reduce && matchMedia('(hover: hover)').matches) e.addEventListener('pointermove', (ev) => {
      if (bt.disabled || sortie) return; const q = bt.parentNode.getBoundingClientRect(), x = ev.clientX - q.left - q.width / 2, y = ev.clientY - q.top - q.height / 2, k = Math.max(0, 1 - Math.hypot(x / (q.width * 1.1), y / (q.height * 2.2)));
      bt.style.translate = `${(x * 0.16 * k).toFixed(1)}px ${(y * 0.22 * k).toFixed(1)}px`; bt.style.rotate = k ? `${(-y).toFixed(1)} ${(x * 0.4).toFixed(1)} 0 ${(14 * k * Math.min(1, Math.hypot(x / q.width, y / q.height) * 1.6)).toFixed(1)}deg` : 'none';
    });
    function tour(now) {
      const dt = Math.min(64, now - last) / 1000; last = now;
      if (sortie) {   // une onde verte part de la goutte du logo, le site apparaît derrière elle
        const q = (now - sortie) / 1150, L = $('.entree__logo', e).getBoundingClientRect(), x = L.left + L.width * 0.559, y = L.top + L.height * 0.53, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 4;
        const a = R * doux(range(q, 0, 0.8)), b = R * doux(range(q, 0.2, 1));
        rond.style.clipPath = `circle(${a.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
        const m = `radial-gradient(circle at ${x.toFixed(1)}px ${y.toFixed(1)}px, transparent ${b.toFixed(1)}px, #000 ${(b + 1).toFixed(1)}px)`;
        e.style.webkitMaskImage = m; e.style.maskImage = m;
        if (q >= 1) return fermer();
      } else if (!plein) {
        if (sansFilm || pret || now - debut > 15000) charge = 1;
        t += dt; const c = Math.floor(t / COUP), f = t / COUP - c;
        if (c !== cyc) { cyc = c; son('pompe'); }
        if (c === coup && f > 0.62) { coup++; son('goutte', niv); but = Math.min(coup / NB, charge); }
        niv += (but - niv) * (1 - Math.exp(-7 * dt));
        const bas = f < 0.26 ? doux(f / 0.26) : 1 - doux(range(f, 0.3, 0.72)), press = 46 * bas;
        pompe.forEach((p) => p.setAttribute('transform', `translate(0 ${press.toFixed(1)})`));
        // la goutte gonfle au bec, tombe dans le creux du C, puis s'y vide
        const fin = coup > c && but >= 1;
        if (f < 0.32) goutteA(doux(range(f, 0.08, 0.32)) * 0.8, 192 + press); else if (f < 0.6) { const k = range(f, 0.32, 0.6); goutteA(mix(0.8, 1, k), mix(238, 202, Math.min(1, k * 1.4)) + 14 * Math.sin(Math.PI * k)); }
        else if (fin) goutteA(1, 202); else { const k = doux(range(f, 0.62, 0.95)); goutteA(1 - 0.5 * k, 202 + 158 * k, Math.max(0.001, 1 - k)); }
        poser(niv); if (fin && niv > 0.995) { pret100(); son('plein'); }
      } else poser(1);
      requestAnimationFrame(tour);
    }
    if (reduce) { charge = 1; pret100(); } else { poser(0); goutteA(0.001, 192); requestAnimationFrame(tour); }
    window.__entree = () => ({ niv, coup, charge, plein, fini: !e.isConnected });
  })();

  /* ---- textes et images fixes ---- */
  let ch = 1;
  const texte = (n) => { if (n === ch) return; ch = n; txts.forEach((t) => t.classList.toggle('on', +t.dataset.ch === n)); };
  const images = (p) => {
    if (pret) return;
    const q = reduce ? Math.round(p) : p, i = Math.min(NK - 1, Math.floor(q)), f = doux(range(q - i, 0.35, 1));
    ks.forEach((k, n) => { k.style.opacity = n === i ? 1 : n === i + 1 ? f.toFixed(3) : 0; });
  };

  /* ---- fin : mot, goutte, ouverture. BEC = pointe du robinet, SOL = point d'impact (parts du plateau) ---- */
  const BEC = [0.7215, 0.25], SOL = 0.79;
  function fin(s) {
    const m = doux(range(s, FIN, MOT)); mot.style.width = `${(W * (portrait ? 0.92 : 0.9) / bw * 100).toFixed(2)}%`; der.style.visibility = m > 0 ? 'visible' : 'hidden';
    mot.style.opacity = m.toFixed(3); mot.style.transform = `translate(-50%,-50%) translateY(${((1 - m) * 60).toFixed(1)}%)`;
    const bh = bw * 9 / 16, x = bx + BEC[0] * bw, g = range(s, LIRE, CHUTE), gonfle = doux(range(g, 0, 0.45)), t = range(g, 0.45, 1), o = range(s, CHUTE, OUVRE);
    const L = Math.max(30, bw * 0.026), y = mix(by + BEC[1] * bh, by + SOL * bh, t * t);
    goutte.style.visibility = g > 0 && o <= 0 && !reduce ? 'visible' : 'hidden';
    goutte.style.transform = `translate(${(x - L / 2 * gonfle).toFixed(2)}px,${y.toFixed(2)}px) scale(${(L / 100 * gonfle).toFixed(4)},${(L / 100 * gonfle * (1 + 0.25 * t)).toFixed(4)})`;
    const yc = by + SOL * bh, R = Math.hypot(Math.max(x, W - x), Math.max(yc, H - yc)) + 4;
    [[o1, 0, 0.8], [o2, 0.2, 1]].forEach(([el, a, b]) => { const q = range(o, a, b); el.style.visibility = q > 0 ? 'visible' : 'hidden'; el.style.clipPath = `circle(${(R * q * q * (3 - 2 * q)).toFixed(1)}px at ${x.toFixed(1)}px ${yc.toFixed(1)}px)`; });
  }

  /* ---- boucle ---- */
  const formes = $$('.forme'), gestes = $$('.geste');
  let last = performance.now(), Sv = null, yp = scrollY, monte = false;
  const depart = last;
  function loop(now) {
    const dt = Math.min(64, now - last) / 1000; last = now; if (lenis) lenis.raf(now);
    const S = clamp((scrollY - film.offsetTop) / Math.max(1, film.offsetHeight - H)) * D, Sf = Math.min(S, FIN);
    if (Sv === null) Sv = S;
    let p, bout = true;
    if (joue && entre && (reduce || S > 1 || (sansFilm && now - depart > 300))) { joue = false; h = T1; cur = pret ? timeAt(Sf) : cur; }
    if (joue && pret && entre) { if (!t0) t0 = now; if (S > 0.01) h += Math.max(2.5, T1 - h) * 2.2 * dt; else h = T1 * doux(clamp((now - t0) / 1000 / DUREE)) ; if (h >= T1 - 0.002) { h = T1; joue = false; } }
    if (!sansFilm) {
      const vise = joue ? h : timeAt(Sf);
      cur += (vise - cur) * (1 - Math.pow(0.8, dt * 60)); if (Math.abs(vise - cur) < 0.0005) cur = vise;
      if (pret) { const t = Math.min(v.duration - 0.001, FINT - cur < 0.02 ? v.duration - 0.001 : cur); if (!seek && Math.abs(v.currentTime - t) > 0.008) { seek = true; v.currentTime = t; } }
      p = pAtT(cur); bout = pret && FINT - cur < 0.06;
    } else p = 1 + (Sf / FIN) * (NK - 1);
    images(p); cadrer(p);
    // la fin suit le défilement à rythme plafonné et attend la dernière image du film ; hors de l'écran elle est posée
    const hors = scrollY > film.offsetTop + film.offsetHeight - H + 4;
    if (hors || reduce) Sv = S; else if (S <= FIN && Sv <= FIN) Sv = S; else Sv = S < Sv ? Math.max(S, FIN - 0.001, Sv - 4 * dt) : bout || Sv > FIN ? Math.min(S, Math.max(Sv, FIN) + 2.4 * dt) : Math.min(Sv, FIN);
    fin(Sv);
    if (entre) son('film', p, Sv, dt, !hors, window.__film);
    texte(Sv > (portrait ? LIRE + 0.1 : FIN + 0.1) ? 0 : S < 0.3 ? 1 : p < 2.25 ? 2 : p < 3.2 ? 3 : p < 4.5 ? 4 : p < 5.35 ? 5 : 6);
    root.classList.toggle('ouvert', Sv > OUVRE - 0.12);
    // en-tête : présent sur le film, puis seulement quand on remonte
    const apres = scrollY > film.offsetTop + film.offsetHeight - H * 0.62 - 160; if (Math.abs(scrollY - yp) > 3) { monte = scrollY < yp; yp = scrollY; }
    tete.classList.toggle('plein', apres);
    indice.style.opacity = S < 0.05 ? 1 : 0;
    // rituel : la carte suivante recouvre la précédente ; son fond étant sous les rubans, on rogne le texte recouvert
    if (apres) gestes.forEach((g, i) => { const n = gestes[i + 1]; if (!n) return; const c = Math.max(0, Math.round(g.getBoundingClientRect().bottom - n.getBoundingClientRect().top)); if (c !== g._c) { g._c = c; g.style.clipPath = c ? `inset(0 0 ${c}px 0)` : ''; } });
    if (!reduce) formes.forEach((f) => { const y = f.parentNode.getBoundingClientRect().top; { const e = doux(clamp((H * 0.95 - y) / (H * 0.72))); if (e !== f._e) { f._e = e; f.style.setProperty('--e', e.toFixed(4)); } } });
    window.__site = { S, Sv, p, cur, vt: pret ? v.currentTime : -1, pret, joue };
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  window.__film = { NK, FIN, MOT, LIRE, CHUTE, OUVRE, D };
  window.__yDe = (s) => film.offsetTop + (s / D) * (film.offsetHeight - H);

  /* ---- sections ---- */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.rev').forEach((e) => io.observe(e));
  const vues = $$('.soins__v img');
  const so = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) vues.forEach((im) => im.classList.toggle('on', +im.dataset.i <= +e.target.dataset.i)); }), { rootMargin: '-49% 0px -49% 0px' });
  $$('.soin').forEach((e) => so.observe(e));
  const aller = (el) => { const y = el.id === 'film' ? 0 : el; if (lenis) lenis.scrollTo(y, { duration: 1.2, force: true }); else if (y === 0) scrollTo(0, 0); else el.scrollIntoView(); };

  // « Voir plus » : déplie la présentation d'un soin ; au repli, le bouton reste au même endroit de l'écran
  $$('.plus').forEach((b) => b.addEventListener('click', () => {
    const c = document.getElementById(b.getAttribute('aria-controls')), o = b.getAttribute('aria-expanded') !== 'true', y = scrollY, h = b.getBoundingClientRect().top, t = o ? 'Voir moins' : 'Voir plus';
    c.classList.toggle('ouvert', o); b.setAttribute('aria-expanded', o); b.firstElementChild.textContent = t; b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/^Voir (plus|moins)/, t));
    const v = o ? y : Math.max(0, scrollY + b.getBoundingClientRect().top - h); if (lenis) { lenis.resize(); lenis.scrollTo(v, { immediate: true, force: true }); } else scrollTo(0, v);
    if (o) c.focus({ preventScroll: true });
  }));

  /* ---- commande ---- */
  const form = $('#form'), qs = $$('.qte input'), msg = $('#msg'), err = $('#err'), num = form.dataset.whatsapp.replace(/\D/g, '');
  if (num && form.dataset.email.trim()) $('#noteNum').hidden = true;
  const panier = () => qs.filter((q) => +q.value > 0).map((q) => `${+q.value} × ${q.dataset.nom}`);
  // téléphone du client : 9 chiffres au Sénégal (+221 ajouté), ou numéro international commençant par + ou 00
  const lireTel = () => {
    const b = form.tel.value.trim(), d = b.replace(/\D/g, ''); if (!b) return { vide: true, ok: true };
    const s = /^(\+|00)?221\d/.test(b.replace(/[^\d+]/g, '')) && d.replace(/^00/, '').length === 12 ? d.replace(/^00/, '').slice(3) : d, inter = /^(\+|00)/.test(b) && s === d;
    if (inter) { const n = d.replace(/^00/, ''); return { inter, ok: n.length >= 8 && n.length <= 15 && !n.startsWith('221'), joli: b.replace(/^00/, '+') }; }
    const ok = /^[37]\d{8}$/.test(s); return { ok, joli: ok ? s.replace(/(..)(...)(..)(..)/, '$1 $2 $3 $4') : b };
  };
  const mailOk = () => { const v = form.mail.value.trim(); return !v || /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(v); };
  const ecrire = () => {
    if (mailOk()) { $('#errMail').hidden = true; form.mail.removeAttribute('aria-invalid'); }
    const tl = lireTel(); $('#ind').hidden = /^(\+|00)/.test(form.tel.value.trim()); if (tl.ok) { $('#errTel').hidden = true; form.tel.removeAttribute('aria-invalid'); }
    const l = panier(), n = form.nom.value.trim(), c = form.lieu.value.trim();
    msg.textContent = l.length ? `Bonjour COSHAIR, je souhaite commander :\n${l.join('\n')}${n ? `\nNom : ${n}` : ''}${!tl.vide && tl.ok ? `\nTéléphone : ${tl.inter ? '' : '+221 '}${tl.joli}` : ''}${form.mail.value.trim() && mailOk() ? `\nE-mail : ${form.mail.value.trim()}` : ''}${c ? `\nLivraison : ${c}` : ''}` : 'Ajoutez un soin pour composer votre message.';
    if (l.length) err.hidden = true;
    const total = qs.reduce((t, q) => t + +q.value * (+q.dataset.soins || 1), 0), nb = $('#nb'); nb.hidden = !total; nb.textContent = `${total} soin${total > 1 ? 's' : ''}`;
    qs.forEach((q) => q.closest('.ligne').classList.toggle('pris', +q.value > 0)); msg.classList.toggle('vide', !l.length);
    if (msg._t !== undefined && msg._t !== msg.textContent && document.activeElement?.tagName !== 'INPUT' && !matchMedia('(prefers-reduced-motion: reduce)').matches) msg.animate([{ transform: 'scale(.94)' }, { transform: 'scale(1.02)', offset: 0.6 }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' });
    msg._t = msg.textContent;
  };
  const poser = (q, n) => { q.value = clamp(Math.round(n) || 0, 0, 99); ecrire(); };
  $$('.qte button').forEach((b) => b.addEventListener('click', () => { const q = $('input', b.parentNode); son('clic', +b.dataset.d > 0); poser(q, +q.value + +b.dataset.d); }));
  qs.forEach((q) => q.addEventListener('change', () => poser(q, +q.value)));
  const fautTel = () => { const k = !lireTel().ok; $('#errTel').hidden = !k; k ? form.tel.setAttribute('aria-invalid', 'true') : form.tel.removeAttribute('aria-invalid'); return k; };
  form.tel.addEventListener('blur', () => { const t = lireTel(); if (!t.vide && t.ok) form.tel.value = t.joli; fautTel(); ecrire(); });
  const fautMail = () => { const k = !mailOk(); $('#errMail').hidden = !k; k ? form.mail.setAttribute('aria-invalid', 'true') : form.mail.removeAttribute('aria-invalid'); return k; };
  form.mail.addEventListener('blur', fautMail);
  form.addEventListener('input', ecrire); ecrire();
  // vérifie, ouvre WhatsApp ou la messagerie, puis dit ce qu'il reste à faire (le site n'envoie rien lui-même)
  const valide = () => { if (!panier().length) { err.hidden = false; qs[0].focus(); return false; } if (fautTel()) { form.tel.focus(); return false; } if (fautMail()) { form.mail.focus(); return false; } return true; };
  const statut = $('#statut'), oublie = () => { statut.textContent = ''; }; form.addEventListener('input', oublie); $$('.qte button').forEach((b) => b.addEventListener('click', oublie));
  form.addEventListener('submit', (e) => {
    e.preventDefault(); oublie(); if (!valide()) return; son('clic', true);
    window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg.textContent)}`, '_blank', 'noopener');
    statut.textContent = 'WhatsApp s’ouvre avec votre commande. Appuyez sur Envoyer dans WhatsApp pour terminer.';
  });
  $('#parMail').addEventListener('click', () => {
    oublie(); if (!valide()) return; son('clic', true);
    window.open(`mailto:${form.dataset.email.trim()}?subject=${encodeURIComponent('Commande COSHAIR')}&body=${encodeURIComponent(msg.textContent.replace(/\n/g, '\r\n'))}`, '_self');
    statut.textContent = 'Votre messagerie s’ouvre avec la commande. Appuyez sur Envoyer pour terminer. Si rien ne s’ouvre, passez par WhatsApp.';
  });
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const c = $(a.getAttribute('href')); if (!c) return; e.preventDefault();
    if (a.dataset.ajoute) a.dataset.ajoute.split(' ').forEach((s) => { const q = $(`#q-${s}`); if (+q.value === 0) poser(q, 1); });
    aller(c); if (c.id !== 'film') { c.tabIndex = -1; c.focus({ preventScroll: true }); }
  }));
})();
