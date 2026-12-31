/* COSHAIR, rubans de karité (ivoire) et de cacao (doré) enroulés, en vraie 3D (WebGL, sans bibliothèque).
   Ils descendent la page derrière les photos ; leur trajet contourne les textes (calculé à chaque mise en page). */
(() => {
  const root = document.documentElement, toile = document.getElementById('ruban'), haut = document.getElementById('beurres'), film = document.getElementById('film'), bas = document.querySelector('.pied');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const gl = toile && toile.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) { if (toile) toile.remove(); return; }   // sans WebGL, la page reste comme avant

  const VS = `attribute vec3 P,N;attribute vec4 A;uniform vec2 E;varying vec3 n;varying vec4 a;varying float z;
  void main(){n=N;a=A;z=P.z;gl_Position=vec4(P.x/E.x*2.-1.,1.-P.y/E.y*2.,-P.z/600.,1.);}`;
  const FS = `precision highp float;varying vec3 n;varying vec4 a;varying float z;uniform float R;
  float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float b(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
  void main(){vec3 m=normalize(n);float s=a.x,o=a.z;vec3 q=vec3(cos(a.y)*1.3,sin(a.y)*1.3,s*2.2)+7.;
    float g=b(q),g2=b(q*vec3(2.2,2.2,.9)+3.);
    m=normalize(m+vec3(g2-.5,g-.5,0.)*.22);
    vec3 L=normalize(vec3(-.45,-.72,.6));float d=dot(m,L),w=clamp(d*.5+.5,0.,1.),f=pow(1.-clamp(m.z,0.,1.),2.4);
    vec3 r=reflect(vec3(0.,0.,-1.),m);
    float boite=smoothstep(.80,.93,dot(r,normalize(vec3(-.42,-.62,.66)))),bande=smoothstep(.93,.985,dot(r,normalize(vec3(.72,-.1,.5))));
    float ao=mix(.80,1.,smoothstep(-1.1,.6,z/R));vec3 c;float t=1.;
    if(o<.5){c=mix(vec3(.74,.665,.55),vec3(.995,.975,.925),smoothstep(.22,.96,w));c+=vec3(.05,.03,.0)*f;c=mix(c,vec3(1.),boite*.62+bande*.22);c*=ao;}
    else{float e=clamp(m.z,0.,1.),tr=smoothstep(.1,.95,dot(m,normalize(vec3(.35,.6,.72))));
      c=mix(vec3(.55,.27,.03),vec3(.90,.62,.15),smoothstep(.05,.8,e));c=mix(c,vec3(1.,.83,.40),tr*.55);
      c*=mix(1.,.72,smoothstep(.56,.80,g)*.8);c=mix(c,vec3(1.,.97,.86),boite*.8+bande*.4);c*=mix(.9,1.,ao);t=mix(.97,.88,e*(1.-boite));}
    gl_FragColor=vec4(c*t,t);}`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  let pr, uE, uR, vb, ib, atts;
  const monter = () => {
    pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    uE = gl.getUniformLocation(pr, 'E'); uR = gl.getUniformLocation(pr, 'R'); vb = gl.createBuffer(); ib = gl.createBuffer();
    atts = [['P', 3, 0], ['N', 3, 12], ['A', 4, 24]].map(([n, k, o]) => [gl.getAttribLocation(pr, n), k, o]);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  };
  try { monter(); } catch (e) { toile.remove(); return; }
  toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perdu = true; }); toile.addEventListener('webglcontextrestored', () => { monter(); perdu = false; });

  /* ---- trajet : x en fonction de y, par programmation dynamique ; les textes sont des obstacles ---- */
  let W = 0, H = 0, R = 0, r = 0, pas = 9, ax = [], y0 = 0, tot = 0, perdu = false, dpr = 1, obst = [], cartes = [], TOUR = 14;
  const PASY = 22;
  function trajet() {
    const sy = scrollY, larg = root.clientWidth;
    W = larg; H = toile.clientHeight; dpr = Math.min(devicePixelRatio || 1, W < 900 ? 1.75 : 2); toile.width = Math.round(W * dpr); toile.height = Math.round(H * dpr);
    R = clamp(W * 0.047, 26, 84); r = R * 0.44; pas = clamp(R * 0.075, 3.4, 6); TOUR = W < 900 ? 14 : 22;
    obst = [...document.querySelectorAll('.beurres h2,.soins h2,.rituel h2,.gamme h2,.gamme__i p,.cmd h2,.cmd__i p')].map((e) => {
      const b = e.getBoundingClientRect(); let l = b.left, d = b.right; if (/H2|H3|^P$/.test(e.tagName)) { const g = document.createRange(); g.selectNodeContents(e); l = 1e9; d = -1e9; for (const q of g.getClientRects()) { l = Math.min(l, q.left); d = Math.max(d, q.right); } }
      return b.height ? [l, b.top + sy, d, b.bottom + sy] : null; }).filter(Boolean);
    // cartes du rituel : elles se figent en haut de l'écran, leur texte balaie donc le bas de sa carte
    const ol = document.querySelector('.rituel ol'), ot = ol.getBoundingClientRect().top + sy; cartes = [...ol.children].map((li, i) => { const c = li.getBoundingClientRect(), t = ot + i * c.height; li.querySelectorAll('.geste__t>*').forEach((e) => { const b = e.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(e); let l = 1e9, d = -1e9; for (const q of g.getClientRects()) { l = Math.min(l, q.left); d = Math.max(d, q.right); } obst.push([l, t + b.top - c.top + (e.tagName === 'SPAN' ? parseFloat(getComputedStyle(e).paddingTop) : 0), d, i === ol.children.length - 1 ? t + b.bottom - c.top - (e.tagName === 'SPAN' ? Math.max(0, b.height - parseFloat(getComputedStyle(e).paddingTop) - 34) : 0) : t + c.height]); }); return [t, c.height]; });
    const dc = cartes[cartes.length - 1], fc = dc[0] + dc[1] * 0.42, ft = document.querySelector('.cmd__i p').getBoundingClientRect().bottom + sy;
    const hb = haut.getBoundingClientRect().top + sy; y0 = hb + H * 0.12; const y1 = bas.getBoundingClientRect().top + sy - 40;
    const gq = document.querySelector('.gamme').getBoundingClientRect(), g0 = gq.top + sy, g1 = gq.bottom + sy - H * 0.25;   // la gamme : les rubans repassent à l'écran, derrière son verre
    const n = Math.max(8, Math.floor((y1 - y0) / PASY)), M = R * 3.2, K = 72, px = (k) => -M + (W + 2 * M) * k / (K - 1), cell = (W + 2 * M) / (K - 1), clair = R + r + 22, saut = Math.max(2, Math.ceil(70 / cell));
    const cout = Array.from({ length: n }, () => new Float32Array(K)), de = Array.from({ length: n }, () => new Int16Array(K));
    for (let i = 0; i < n; i++) {
      const y = y0 + i * PASY, ca = W > 900 && cartes.find((q) => y >= q[0] && y < q[0] + q[1] * 0.62), but = W > 900 && y > fc ? W * (y > g0 && y < g1 ? 0.6 + 0.3 * Math.sin((y - g0) / (H * 0.3) + 0.9) : y < ft ? -0.09 : 0.46 + 0.36 * Math.sin((y - ft) / (H * 0.3) - 0.9)) : ca ? W * (0.24 + 0.07 * Math.sin((y - ca[0]) / ca[1] * 5)) : W * (0.5 + 0.44 * Math.sin(1.25 + (y - y0) / (H * 0.36))), loc = new Float32Array(K);
      for (let k = 0; k < K; k++) { const x = px(k); let c = Math.pow((x - but) / W, 2) * (W > 900 && y > fc ? 9 : ca ? 5 : 1.4); if (x < R || x > W - R) c += 0.25; if (!i && x < W + R * 1.6) c += 900; for (const o of obst) { if (y > o[1] - clair - PASY && y < o[3] + clair + PASY && x > o[0] - clair && x < o[2] + clair) c += 60; } loc[k] = c; }
      for (let k = 0; k < K; k++) { let m = 1e9, q = k; if (!i) m = 0; else for (let j = Math.max(0, k - saut); j <= Math.min(K - 1, k + saut); j++) { const e = cout[i - 1][j] + Math.pow((k - j) * cell / 70, 2) * 0.5; if (e < m) { m = e; q = j; } } cout[i][k] = m + loc[k]; de[i][k] = q; }
    }
    let k = 0; for (let j = 1; j < K; j++) if (cout[n - 1][j] < cout[n - 1][k]) k = j; let xs = new Array(n); for (let i = n - 1; i >= 0; i--) { xs[i] = px(k); k = de[i][k]; }
    for (let t = 0; t < 14; t++) xs = xs.map((x, i) => i && i < n - 1 ? (xs[i - 1] + 2 * x + xs[i + 1]) / 4 : x);   // adoucit les virages
    // rééchantillonnage à pas constant le long de la courbe
    const f = (y) => { const u = clamp((y - y0) / PASY, 0, n - 1.001), i = Math.floor(u), t = u - i, a = xs[Math.max(0, i - 1)], b = xs[i], c = xs[i + 1], d = xs[Math.min(n - 1, i + 2)]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };
    ax = []; let lx = f(y0), ly = y0, acc = 0; ax.push([lx, ly]); for (let y = y0; y < y1; y += 1.5) { const x = f(y), d = Math.hypot(x - lx, y - ly); acc += d; if (acc >= pas) { ax.push([x, y]); acc = 0; } lx = x; ly = y; }
    tot = ax.length - 1;
  }

  /* ---- géométrie, refaite à chaque image pour la seule partie visible ---- */
  const PMAX = 65000; let V = new Float32Array(0), I = new Uint16Array(0), nv = 0, ni = 0;
  const sommet = (x, y, z, a, b, c, s, u, o) => { const i = nv * 10; V[i] = x; V[i + 1] = y; V[i + 2] = z; V[i + 3] = a; V[i + 4] = b; V[i + 5] = c; V[i + 6] = s; V[i + 7] = u; V[i + 8] = o; V[i + 9] = 0; nv++; };
  const cadre = (i) => { const a = ax[clamp(i - 6, 0, tot)], b = ax[clamp(i + 6, 0, tot)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const PAS_HELICE = 5.6;   // longueur d'un tour, en rayons
  const centre = (i, o, rot, sy, q) => { const p = ax[clamp(i, 0, tot)], t = cadre(i), ph = i * pas / (R * PAS_HELICE) * 6.28318 + rot + o * 3.14159, c = Math.cos(ph), s = Math.sin(ph); q[0] = p[0] - t[1] * c * R; q[1] = p[1] - sy + t[0] * c * R; q[2] = s * R; q[3] = -t[1] * c; q[4] = t[0] * c; q[5] = s; };
  const A = [0, 0, 0, 0, 0, 0], B = A.slice(), C = A.slice();
  function tube(o, i0, i1, tete, rot, sy) {
    const base = nv; let rang = 0;
    for (let i = i0; i <= i1; i++) {
      centre(i, o, rot, sy, A); centre(i + 1, o, rot, sy, B); centre(i - 1, o, rot, sy, C);
      let tx = B[0] - C[0], ty = B[1] - C[1], tz = B[2] - C[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      const d = A[3] * tx + A[4] * ty + A[5] * tz; let ux = A[3] - tx * d, uy = A[4] - ty * d, uz = A[5] - tz * d; const m = Math.hypot(ux, uy, uz) || 1; ux /= m; uy /= m; uz /= m;
      const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
      // pointes effilées aux deux bouts, matière un peu irrégulière
      const bout = Math.min(i * pas, (tete - i) * pas) - o * R * 0.7, fin = Math.sqrt(clamp(bout / (R * 3.4))) * (0.8 + 0.2 * clamp(bout / (R * 9))), ry = r * fin * (1 + 0.07 * Math.sin(i * pas / R * 0.9 + o * 2) + 0.05 * Math.sin(i * pas / R * 2.3));
      for (let k = 0; k <= TOUR; k++) { const a = k / TOUR * 6.28318, c = Math.cos(a), s = Math.sin(a), nx = ux * c + vx * s, nyy = uy * c + vy * s, nz = uz * c + vz * s; sommet(A[0] + nx * ry, A[1] + nyy * ry, A[2] + nz * ry, nx, nyy, nz, i * pas / R * 0.35, a, o); }
      if (rang) { const e = base + rang * (TOUR + 1); for (let k = 0; k < TOUR; k++) { const p = e + k, q = p - TOUR - 1; I[ni++] = q; I[ni++] = p; I[ni++] = q + 1; I[ni++] = q + 1; I[ni++] = p; I[ni++] = p + 1; } }
      rang++;
    }
  }
  function bille(x, y, z, ra, o, s) {
    const e = nv, a = 10, b = 14; for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) { const t = i / a * Math.PI, f = j / b * 6.28318, nx = Math.sin(t) * Math.cos(f), ny = Math.cos(t), nz = Math.sin(t) * Math.sin(f); sommet(x + nx * ra, y + ny * ra, z + nz * ra, nx, ny, nz, s, f, o); }
    for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const p = e + i * (b + 1) + j, q = p + b + 1; I[ni++] = p; I[ni++] = q; I[ni++] = p + 1; I[ni++] = p + 1; I[ni++] = q; I[ni++] = q + 1; }
  }

  const indice = (y) => { let a = 0, b = tot; while (b - a > 1) { const m = (a + b) >> 1; ax[m][1] < y ? a = m : b = m; } return a; };
  let tete = 0, last = 0, vis = false, tourne = 0, sale = true, cle = '';
  function dessine(now) {
    requestAnimationFrame(dessine); if (perdu) return;
    const on = root.classList.contains('ouvert') && !document.hidden; if (!on) { if (vis) { gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); vis = false; } tete = 0; last = now; return; }
    const dt = Math.min(64, now - last) / 1000; last = now; if (sale) { trajet(); sale = false; }
    const sy = scrollY, max = Math.max(1, root.scrollHeight - innerHeight), page = clamp(sy / max), but = reduce ? tot : indice(sy + H * mix(0.86, 1.25, Math.pow(page, 6)));
    tete = reduce ? tot : tete === 0 ? Math.max(1, Math.min(but, indice(sy))) : tete + (but - tete) * (1 - Math.exp(-4.2 * dt)); if (!reduce) tourne += dt * 0.35;
    const g = R * 2.4, i0 = Math.max(0, indice(sy - g) - 6), i1 = Math.min(Math.floor(tete), indice(sy + H + g) + 6), rot = reduce ? 0 : -tourne - sy * 0.0011;
    const c = `${i0},${i1},${rot},${sy}`; if (c === cle && vis) return; cle = c;
    nv = 0; ni = 0; const rangs = Math.max(0, i1 - i0 + 1), besoin = Math.min(PMAX, rangs * 2 * (TOUR + 1) + 40 * 165);
    if (V.length < besoin * 10) { V = new Float32Array(besoin * 10); I = new Uint16Array(besoin * 6); }
    gl.viewport(0, 0, toile.width, toile.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); vis = true; if (rangs < 3) return;
    tube(0, i0, i1, tete, rot, sy); const ec = Math.round(R * 8.5 / pas);
    const billes = (o) => { for (let j = Math.ceil(i0 / ec); j * ec < i1; j++) { const i = j * ec + 16; if (((j * 7) % 3 === 0 ? 1 : 0) !== o || i > tete - 20) continue; const p = ax[clamp(i, 0, tot)], t = cadre(i), cote = j % 2 ? 1 : -1, vie = clamp((tete - i) * pas / (R * 4)), d = R * (1.05 + 0.32 * vie), a = rot * 0.6 + j; bille(p[0] - t[1] * cote * d, p[1] - sy + t[0] * cote * d + Math.sin(a) * R * 0.12, R * 0.9 * Math.cos(a), R * (0.13 + 0.09 * ((j * 5) % 3) / 2) * vie, o, j * 3.1); } };
    billes(0); const n0 = ni; tube(1, i0, i1, tete, rot, sy); billes(1);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V.subarray(0, nv * 10), gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I.subarray(0, ni), gl.DYNAMIC_DRAW);
    atts.forEach(([l, k, o]) => { if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 40, o); });
    gl.uniform2f(uE, W, H); gl.uniform1f(uR, R); gl.drawElements(gl.TRIANGLES, n0, gl.UNSIGNED_SHORT, 0); gl.drawElements(gl.TRIANGLES, ni - n0, gl.UNSIGNED_SHORT, n0 * 2);
    // les cartes figées du rituel sont sous la toile : on évide leurs photos pour que les rubans passent derrière
  }
  new ResizeObserver(() => { sale = true; }).observe(document.querySelector('main')); addEventListener('resize', () => { sale = true; });
  if (document.fonts) document.fonts.ready.then(() => { sale = true; });
  requestAnimationFrame(dessine);
  // contrôle : écart entre les rubans et les textes (négatif = chevauchement)
  window.__ruban = () => { let pire = [1e9]; for (const o of obst) for (const p of ax) { const dx = Math.max(o[0] - p[0], 0, p[0] - o[2]), dy = Math.max(o[1] - p[1], 0, p[1] - o[3]), d = Math.hypot(dx, dy) - R - r; if (d < pire[0]) pire = [Math.round(d), Math.round(p[0]), Math.round(p[1]), o.map(Math.round)]; } return { W, H, R: Math.round(R), tete: Math.round(tete), tot, pire, sommets: nv, visible: +(ax.filter((p) => p[0] > 0 && p[0] < W).length / ax.length).toFixed(2) }; };
})();
