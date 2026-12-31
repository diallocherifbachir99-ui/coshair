/* COSHAIR, habillage sonore entièrement synthétisé ici (aucun fichier, aucun droit à payer).
   Rien ne joue avant un clic du visiteur. Volume général : VOLUME. */
(() => {
  const VOLUME = 1.35, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const NOTES = [174.61, 220, 261.63, 293.66, 349.23, 440, 523.25, 587.33, 698.46, 880];   // fa majeur, couleur kora

  /* moteur : marche aussi dans un OfflineAudioContext (mesures) ; t = instant de départ */
  function creer(c) {
    const sr = c.sampleRate, out = c.createGain(), comp = c.createDynamicsCompressor(); out.gain.value = VOLUME;
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2; out.connect(comp).connect(c.destination);
    const bruit = c.createBuffer(1, sr * 3, sr), bd = bruit.getChannelData(0); for (let i = 0; i < bd.length; i++) bd[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, sr * 2.4, sr); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < d.length; i++) { const x = i / d.length; y += (Math.random() * 2 - 1 - y) * (0.55 - 0.45 * x); d[i] = y * Math.pow(1 - x, 3.2); } }
    const salle = c.createConvolver(), rev = c.createGain(); salle.buffer = ir; rev.gain.value = 0.5; salle.connect(rev).connect(out);
    const sortie = (pan, env) => { const g = c.createGain(), p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); if (env) { const e = c.createGain(); e.gain.value = env; p.connect(e).connect(salle); } return g; };
    const envel = (g, t, v, a, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
    // bulle : le son d'une goutte est une bulle d'air dont la hauteur monte
    const bulle = (t, f, v, d = 0.12, monte = 1.9, pan = 0, env = 0.4) => { const o = c.createOscillator(), g = sortie(pan, env); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * monte, t + d); envel(g, t, v, 0.004, d); o.connect(g); o.start(t); o.stop(t + d + 0.05); };
    const souffle = (t, d, v, type, f0, f1, q = 0.7, a = 0.3, env = 0.3, pan = 0) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = sortie(pan, env); s.buffer = bruit; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); envel(g, t, v, d * a, d * (1 - a)); s.connect(f).connect(g); s.start(t, Math.random() * 2); s.stop(t + d + 0.05); };
    const cordes = {};
    const corde = (f) => cordes[f] || (cordes[f] = (() => {   // corde pincée (Karplus-Strong), attaque adoucie
      const n = Math.floor(sr * 2.2), b = c.createBuffer(1, n, sr), d = b.getChannelData(0), N = sr / f - 0.5, L = Math.floor(N), r = new Float32Array(L + 2), fr = N - L; let y = 0, m = 0;
      for (let i = 0; i < L + 2; i++) { y += (Math.random() * 2 - 1 - y) * 0.5; r[i] = y; m += y / (L + 2); } for (let i = 0; i < L + 2; i++) r[i] -= m;
      const am = Math.pow(0.001, 1 / (f * 2.4)); let pic = 0;
      for (let i = 0; i < n; i++) { const v = i < L + 2 ? r[i] : am * 0.5 * ((1 - fr) * (d[i - L] + d[i - L - 1]) + fr * (d[i - L - 1] + d[i - L - 2])); d[i] = v; pic = Math.max(pic, Math.abs(v)); }
      for (let i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / (sr * 0.2)) / pic; return b; })());
    const kora = (t, i, v = 0.2, pan = 0) => { const s = c.createBufferSource(), g = sortie(pan, 0.55), f = c.createBiquadFilter(); s.buffer = corde(NOTES[i]); f.type = 'lowpass'; f.frequency.value = 3400; g.gain.value = v; s.connect(f).connect(g); s.start(t); };
    const phrase = (t, l, v = 0.2, pas = 0.13) => l.forEach((i, k) => kora(t + k * pas, i, v * (1 - k * 0.06), (k % 2 ? 1 : -1) * 0.3));

    /* nappe et matières continues, pilotées par film() */
    const nappe = c.createGain(), nf = c.createBiquadFilter(); nappe.gain.value = 0; nf.type = 'lowpass'; nf.frequency.value = 620; nf.connect(nappe); nappe.connect(out); nappe.connect(salle);
    [[87.31, 0.5], [130.81, 0.32], [174.61, 0.22], [220.0, 0.12]].forEach(([f, v], k) => [-3, 3].forEach((d) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = d + k; g.gain.value = v / 2; o.connect(g).connect(nf); o.start(); }));
    const flux = [['lowpass', 240, 0.8], ['bandpass', 420, 1.1], ['bandpass', 900, 2.2], ['highpass', 4200, 0.5]].map(([type, f, q]) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = bruit; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g); g.connect(out); s.start(0, Math.random() * 2); return g; });
    const PLEIN = [0.34, 0.22, 0.2, 0.06];
    let vit = 0, pa = null, sa = 0, chap = 0, dernier = -9, prochain = 0;

    const S = {
      pompe(t = c.currentTime) { souffle(t, 0.2, 0.16, 'bandpass', 700, 260, 1.4, 0.35, 0.15); bulle(t + 0.17, 118, 0.3, 0.09, 0.6, 0.1, 0.15); souffle(t + 0.3, 0.26, 0.07, 'bandpass', 380, 900, 1.6, 0.6, 0.1); },
      goutte(n = 0, t = c.currentTime) { bulle(t, 420 + 260 * n, 0.34, 0.11, 2.1); bulle(t + 0.07, 760 + 320 * n, 0.12, 0.07, 1.7, 0.2); kora(t + 0.02, clamp(Math.round(n * 5), 0, 9), 0.13); },
      plein(t = c.currentTime) { phrase(t, [2, 4, 5, 6, 8], 0.2, 0.09); },
      entrer(t = c.currentTime) { S.pompe(t); bulle(t + 0.12, 300, 0.36, 0.16, 2.2); souffle(t + 0.15, 1.5, 0.26, 'bandpass', 180, 1500, 0.6, 0.45, 0.6); phrase(t + 0.55, [0, 2, 4, 5, 7], 0.2, 0.15); },
      impact(t = c.currentTime) { bulle(t, 210, 0.5, 0.24, 2.4, 0.15, 0.9); bulle(t + 0.1, 520, 0.2, 0.1, 2, -0.2, 0.7); bulle(t + 0.19, 760, 0.12, 0.08, 1.8, 0.3, 0.7); souffle(t + 0.03, 1.5, 0.3, 'bandpass', 160, 1300, 0.6, 0.4, 0.6); phrase(t + 0.5, [0, 4, 6], 0.2, 0.16); },
      clic(haut, t = c.currentTime) { bulle(t, haut ? 620 : 460, 0.14, 0.05, haut ? 1.5 : 0.75, 0, 0.1); },
      // p = position dans le film (1 à 6), s = position de défilement avec la fin, actif = film à l'écran
      film(p, s, dt, actif, F, t = c.currentTime) {
        if (pa === null) { pa = p; sa = s; }
        const v = dt > 0 ? Math.abs(p - pa) / dt : 0, av = p >= pa; vit += (clamp(v / 0.9) - vit) * (1 - Math.exp(-dt * (v > vit ? 12 : 5)));
        const e = Math.sqrt(vit) * (actif ? 1 : 0), pres = (x, l) => clamp(1 - Math.abs(p - x) / l), w = [clamp(2 - p) * 0.8 + pres(1.7, 0.7), pres(2.5, 0.8), pres(3.5, 0.8), pres(4.6, 0.8)];
        flux.forEach((g, i) => g.gain.setTargetAtTime(PLEIN[i] * clamp(w[i]) * e, t, 0.06));
        nappe.gain.setTargetAtTime(actif ? 0.1 + 0.05 * e : 0, t, actif ? 0.9 : 0.5); nf.frequency.setTargetAtTime(480 + 110 * p, t, 0.6);
        if (e > 0.15 && t > prochain) {   // bulles : grasses dans la crème, rondes dans l'huile, fines dans la mousse
          const m = w.indexOf(Math.max(...w)), R = Math.random, pan = R() * 1.2 - 0.6;
          if (m === 0) souffle(t, 0.05, 0.1 * e, 'bandpass', 900 + 1500 * R(), 700, 3, 0.1, 0.2, pan); else if (m === 1) bulle(t, 130 + 110 * R(), 0.2 * e, 0.12, 1.7, pan); else if (m === 2) bulle(t, 330 + 380 * R(), 0.12 * e, 0.09, 1.9, pan); else bulle(t, 1500 + 2300 * R(), 0.03 * e, 0.025, 1.4, pan, 0.2);
          prochain = t + [0.13, 0.17, 0.12, 0.028][m] * (0.5 + R()) / (0.4 + 0.6 * e);
        }
        const n = p < 1.55 ? 1 : p < 2.55 ? 2 : p < 3.6 ? 3 : p < 4.65 ? 4 : 5;
        if (n !== chap) { if (chap && actif && n > 1 && t - dernier > 0.45) { dernier = t; phrase(t, [[], [], [1, 4, 2], [2, 5, 4], [4, 6, 5], [5, 8, 6]][n].slice(0, av ? 3 : 1), 0.17); if (av && n === 3) bulle(t, 95, 0.4, 0.2, 1.8, 0, 0.4); if (av && n === 5) souffle(t, 1.1, 0.07, 'highpass', 3200, 6500, 0.5, 0.3, 0.3); } chap = n; }
        if (actif && sa < F.FIN + 0.15 && s >= F.FIN + 0.15) { phrase(t, [0, 2, 4, 5, 6, 8], 0.22, 0.12); }
        if (sa < F.CHUTE && s >= F.CHUTE) S.impact(t);
        pa = p; sa = s;
      },
    };
    return S;
  }

  /* côté page : débloqué par un clic, coupé quand l'onglet est caché, choix mémorisé */
  let c = null, S = null, veut = true; try { veut = localStorage.getItem('coshair-son') !== 'non'; } catch (e) { /* stockage refusé */ }
  const marche = () => !!(S && veut && c.state === 'running');
  const boutons = () => document.querySelectorAll('[data-son]').forEach((b) => { const m = marche(); b.classList.toggle('muet', !m); b.setAttribute('aria-pressed', m); });
  const reveil = () => {
    if (!veut || document.hidden) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    if (!c) { c = new A(); c.addEventListener('statechange', boutons); try { S = creer(c); } catch (e) { S = null; } }
    if (c.state !== 'running') c.resume().catch(() => {});
  };
  const regler = (on) => { veut = on; try { localStorage.setItem('coshair-son', on ? 'oui' : 'non'); } catch (e) { /* stockage refusé */ } if (on) reveil(); else if (c) c.suspend(); boutons(); };
  document.querySelectorAll('[data-son]').forEach((b) => { b.hidden = !(window.AudioContext || window.webkitAudioContext); b.addEventListener('click', () => regler(!marche())); });
  ['click', 'keydown'].forEach((n) => addEventListener(n, (e) => { if (!(e.target.closest && e.target.closest('[data-son]')) && !(c && c.state === 'running')) reveil(); }, true));
  document.addEventListener('visibilitychange', () => { if (!c) return; if (document.hidden) c.suspend(); else if (veut) c.resume().catch(() => {}); });
  boutons();
  window.SON = { creer, etat: () => ({ marche: marche(), ctx: c ? c.state : 'aucun', veut }) };
  ['pompe', 'goutte', 'plein', 'entrer', 'clic', 'film'].forEach((k) => { window.SON[k] = (...a) => { if (S && veut && (c.state === 'running' || k === 'entrer')) S[k](...a); }; });
})();
