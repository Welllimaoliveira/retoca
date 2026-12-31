// Ferramentas por pessoa: automaquiagem, traços faciais, expressão e correção de rosto; e também músculo, tatuagem e aprimorar.

/* ---------- um rosto de cada vez ---------- */
// Cada rosto é trabalhado num recorte ampliado, com seus próprios valores. "Todos" usa os mesmos valores em todo mundo.
function cropOf(f) {
  const x = Math.max(0, Math.floor(f.cx - f.w * 1.35)), y = Math.max(0, Math.floor(f.cy - f.w * 1.6)), w = Math.max(2, Math.min(A.W, Math.ceil(f.cx + f.w * 1.35)) - x), h = Math.max(2, Math.min(A.H, Math.ceil(f.cy + f.w * 1.6)) - y);
  return { x, y, w, h, f: { ...f, on: true, p: f.p.map(q => [q[0] - x, q[1] - y]) } };
}
const cutOf = (src, c) => { const o = el(c.w, c.h); o.getContext('2d').drawImage(src, -c.x, -c.y); return o; };
const big = l => l.reduce((a, b) => b.w > a.w ? b : a);
const solo = T => ({
  tab: 1, face: true, solo: true, geo: true, ...T,
  async init() { this.S = new Map(); this.C = new Map(); this.cur = A.faces.length ? big(A.faces) : null; this.all = !!T.together || A.faces.length < 2; for (const f of A.faces) { this.S.set(f, { ...this.def }); this.C.set(f, cropOf(f)); } if (!this.all) A.P = this.S.get(this.cur); T.setup?.call(this); },
  of(f) { return this.all ? A.P : this.S.get(f); },
  pickFace(f) { if (this.all) { for (const o of A.faces) this.S.set(o, { ...A.P }); this.all = false; } this.cur = f; A.P = this.S.get(f); panel(); draw(); },
  pickAll() { if (this.all) return this.pickFace(this.cur); this.all = true; A.P = { ...A.P }; panel(); draw(); },
  back() { const n = Object.keys(this.def).some(k => A.P[k] !== this.def[k]); if (!n) return false; Object.assign(A.P, this.def); panel(); draw(); return true; },
  render() {
    const g = plain();
    for (const f of A.faces) { const c = this.C.get(f), r = this.one(c, this.of(f), f); if (r) { g.clearRect(c.x, c.y, c.w, c.h); g.drawImage(GL.cv, c.x, c.y); } }
  },
});
// Aplica as deformações num recorte e deixa o resultado na tela do WebGL.
function warp(t, c, ops, o = c) { const f = new Float32Array(N * N * 2); for (const p of ops) p.pts ? glide(f, p, c.w, c.h) : bend(f, p, c.w, c.h); GL.mesh(t, f, N, { w: Math.round(o.w), h: Math.round(o.h), fb: o.fb }); }
// Leva vários pontos ao lugar pedido, com transição suave entre eles.
function glide(f, o, W, H) {
  const s = 1 / (2 * o.r * o.r);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 2) {
    const X = x * W / (N - 1), Y = y * H / (N - 1); let n = .35, a = 0, b = 0;
    for (const [p, q] of o.pts) { const w = Math.exp(-((X - p[0]) ** 2 + (Y - p[1]) ** 2) * s); n += w; a += q[0] * w; b += q[1] * w; }
    f[i] -= a / n; f[i + 1] -= b / n;
  }
}
// Miniatura com o próprio rosto da pessoa.
function faceThumb(T, ops, part) {
  const c = T.C.get(T.cur), o = el(140, 168); if (!c) return o; const p = c.f.p, w = c.f.w, q = part ? part(p) : [c.f.cx - c.x, c.f.cy - c.y], z = part ? w * .62 : w * 1.25, s = Math.min(1, 140 / z), t = GL.tex(cutOf(A.base, c));
  warp(t, c, ops(c.f), { w: Math.max(2, c.w * s), h: Math.max(2, c.h * s) }); const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(GL.cv, (q[0] - z / 2) * s, (q[1] - z * .6) * s, z * s, z * 1.2 * s, 0, 0, 140, 168); GL.free(t); return o;
}
const geoTool = T => solo({
  ...T, one(c, P) { const ops = this.ops(c.f, P); if (!ops.length) return false; const t = GL.tex(cutOf(A.base, c)); warp(t, c, ops); GL.free(t); return true; },
});

/* ---------- traços faciais e expressão ---------- */
const TRAITS = {
  lip: ['Lábios', ['Nenhum', 'Em arco', 'Volumosos', 'Carnudos', 'Delicados'], p => p[13]],
  brow: ['Sobrancelhas', ['Nenhum', 'Espessas', 'Arqueadas', 'Retas', 'Finas'], p => p[168]],
  nose: ['Nariz', ['Nenhum', 'Fino', 'Delicado', 'Arrebitado', 'Reto'], p => p[195]],
  eye: ['Olhos', ['Nenhum', 'Grandes', 'Amendoados', 'Redondos', 'Raposa'], p => p[168]],
};
const MOODS = ['Nenhuma', 'Sorriso leve', 'Sorriso', 'Feliz', 'Surpresa', 'Meiga', 'Confiante', 'Séria'];
const traits = geoTool({
  id: 'traits', name: 'Traços faciais', icon: 'traits', def: { sec: 'lip', lip: 0, brow: 0, nose: 0, eye: 0, k_lip: 70, k_brow: 70, k_nose: 70, k_eye: 70 },
  ops: (f, P) => Object.keys(TRAITS).flatMap(s => P[s] ? Face.traitOps(f, s, P[s], P['k_' + s] / 100) : []),
  panel(P) { const s = P.sec, D = TRAITS[s]; return [{ t: 'chips', k: 'sec', opts: Object.entries(TRAITS).map(([k, v]) => [k, v[0]]) }, ...(this.cur ? [{ t: 'thumbs', k: s, v: A.faces.indexOf(this.cur), opts: D[1], make: i => faceThumb(this, f => i ? Face.traitOps(f, s, i, 1) : [], D[2]) }] : []), ...(P[s] ? [{ t: 'slider', k: 'k_' + s, label: 'Intensidade', min: 0, max: 150 }] : [])]; },
});
const mood = geoTool({
  id: 'mood', name: 'Expressão', icon: 'smile', def: { m: 0, k: 80 }, ops: (f, P) => P.m ? Face.moodOps(f, P.m, P.k / 100) : [],
  panel(P) { return [...(this.cur ? [{ t: 'thumbs', k: 'm', v: A.faces.indexOf(this.cur), opts: MOODS, make: i => faceThumb(this, f => i ? Face.moodOps(f, i, 1) : []) }] : []), ...(P.m ? [{ t: 'slider', k: 'k', label: 'Intensidade', min: 0, max: 150 }] : [])]; },
});
const EVEN = [['eyes', 'Olhos', 'eye', 0], ['brow', 'Sobrancelha', 'brow', 0], ['nose', 'Nariz', 'nose', 0], ['mouth', 'Boca', 'lip', 0], ['oval', 'Contorno', 'jaw', 0]];
const even = geoTool({
  id: 'even', name: 'Correção de rosto', icon: 'cmp', def: { param: 'eyes', eyes: 60, brow: 60, nose: 60, mouth: 60, oval: 60 },
  setup() { if (A.faces.some(f => Face.turned(f))) toast('Funciona melhor com o rosto de frente. Rosto muito virado fica como está.'); },
  ops: (f, P) => Face.evenOps(f, pc(P)), panel: () => [{ t: 'note', s: 'Deixa os dois lados do rosto mais parecidos.' }, { t: 'params', list: EVEN }],
});

/* ---------- automaquiagem ---------- */
// Cores por profundidade da pele (clara, média, escura); o subtom quente ou frio ajusta o resultado.
const TONES = {
  nude: ['#cf8278', '#b9675a', '#8f4a3e'], rosa: ['#dd6a82', '#cc5068', '#a8344e'], verm: ['#c4243c', '#b01c30', '#8a1426'], vinho: ['#9a2c44', '#7e1f36', '#5e1428'], pess: ['#e08468', '#cf6c50', '#a85038'],
  bPink: ['#f28ba8', '#ea6d84', '#c24a5c'], bPess: ['#ff9a80', '#f07f62', '#c85c40'], sCla: ['#c99680', '#b0785e', '#94593f'], sMar: ['#8f6250', '#7a4c3a', '#5e3628'], sRos: ['#b9788a', '#a05a6c', '#844152'], sEsc: ['#5e4040', '#4e3230', '#3c2422'], bro: ['#7a5a44', '#4c3428', '#2c1f1b'],
};
const AUTO = [
  ['Sem', {}], ['Natural', { lip: 45, lipC: 'nude', gloss: 25, blush: 35, blushC: 'bPess', shade: 20, shadeC: 'sCla', lash: 35, brow: 30, lite: 30, skin: 45 }], ['Dia a dia', { lip: 55, lipC: 'pess', gloss: 40, blush: 45, blushC: 'bPess', shade: 30, shadeC: 'sCla', lash: 55, liner: 20, brow: 35, lite: 40, contour: 15, skin: 55 }],
  ['Romântica', { lip: 60, lipC: 'rosa', gloss: 60, blush: 60, blushC: 'bPink', shade: 40, shadeC: 'sRos', lash: 65, liner: 25, brow: 30, lite: 45, skin: 60 }], ['Boca vermelha', { lip: 90, lipC: 'verm', lipline: 35, gloss: 20, blush: 25, blushC: 'bPink', shade: 20, shadeC: 'sCla', lash: 65, liner: 60, brow: 40, lite: 35, contour: 20, skin: 60 }],
  ['Elegante', { lip: 65, lipC: 'nude', lipline: 45, gloss: 30, blush: 35, blushC: 'bPess', shade: 60, shadeC: 'sMar', lash: 75, liner: 50, brow: 45, lite: 50, contour: 40, skin: 65 }], ['Noite', { lip: 80, lipC: 'vinho', lipline: 40, gloss: 25, blush: 30, blushC: 'bPink', shade: 80, shadeC: 'sEsc', lash: 95, liner: 85, brow: 50, lite: 55, contour: 50, skin: 70 }], ['Festa', { lip: 70, lipC: 'rosa', gloss: 80, lipline: 25, blush: 50, blushC: 'bPink', shade: 65, shadeC: 'sRos', glit: 80, lash: 95, liner: 65, brow: 45, lite: 75, contour: 35, skin: 70 }],
];
const PART = { lip: 'lips', lipline: 'lips', gloss: 'lips', shade: 'eyes', lash: 'eyes', liner: 'eyes', glit: 'eyes', brow: 'eyes', blush: 'cheek', lite: 'cheek', contour: 'cheek' };
// Lê a cor da pele nas bochechas e na testa.
function toneOf(cv, f) {
  const g = cv.getContext('2d'), r = Math.max(1, Math.round(f.w * .03)), v = [];
  for (const i of [50, 280, 205, 425, 151]) { const x = Math.round(f.p[i][0]) - r, y = Math.round(f.p[i][1]) - r; if (x < 0 || y < 0 || x + r * 2 >= cv.width || y + r * 2 >= cv.height) continue; const d = g.getImageData(x, y, r * 2 + 1, r * 2 + 1).data, m = [0, 0, 0]; for (let j = 0; j < d.length; j += 4) for (let c = 0; c < 3; c++) m[c] += d[j + c]; v.push(m.map(c => c / (d.length / 4) / 255)); }
  if (!v.length) return { deep: 1, warm: true }; v.sort((a, b) => lumOf(a) - lumOf(b)); const m = v[v.length >> 1], l = lumOf(m); return { deep: l > .66 ? 0 : l > .42 ? 1 : 2, warm: m[1] - m[2] > (m[0] - m[1]) * .55, l };
}
const lumOf = c => c[0] * .299 + c[1] * .587 + c[2] * .114;
const tint = (h, warm) => '#' + rgb(h).map((v, i) => Math.round(Math.max(0, Math.min(1, v + (warm ? [.015, .015, -.03] : [0, -.015, .035])[i])) * 255).toString(16).padStart(2, '0')).join('');
function autoLook(i, P, tone) {
  const o = { ...MK0, gloss: 0 }, a = AUTO[i][1]; for (const [k, v] of Object.entries(a)) o[k] = typeof v === 'string' ? tint(TONES[v][tone.deep], tone.warm) : v * P.k / 100 * (PART[k] ? P[PART[k]] / 100 : 1); o.browC = TONES.bro[tone.deep]; return o;
}
const automake = solo({
  id: 'automake', name: 'Automaquiagem', icon: 'automake', together: true, def: { look: 2, param: 'k', k: 80, lips: 100, eyes: 100, cheek: 100, vol: 20 },
  setup() { this.tone = new Map(); this.n = 0; },
  // Máscaras e versões lisas de cada rosto, feitas uma vez só.
  prep(c, f) { if (c.tx) return c.tx; const cut = cutOf(A.base, c); this.tone.set(f, toneOf(cut, c.f)); const tx = { t: GL.tex(cut) }, w = c.f.w, h = GL.blur(tx.t, Math.max(2, w * .05), 'bilateral'); tx.s = GL.blur(h, Math.max(1.5, w * .025), 'bilateral'); GL.free(h); tx.b = GL.blur(tx.t, Math.max(1, w * .014)); tx.L = GL.blur(tx.t, w * .16); const [m, n] = Face.skinMasks([c.f], c.w, c.h); tx.m = GL.tex(m); tx.n = GL.tex(n); Face.makeupMasks([c.f], c.w, c.h).forEach((q, i) => tx['m' + (i + 1)] = GL.tex(q)); for (const k in tx) this.tx[k + '_' + this.n] = tx[k]; this.n++; return c.tx = tx; },
  one(c, P, f, o = c) {
    if (!P.look) return false; const tx = this.prep(c, f), F = [0, 0].map(() => GL.fbo(c.w, c.h)), k = AUTO[P.look][1].skin * P.k / 10000;
    GL.pass('skin', tx, { smooth_: k, even: k * .6, oil: k * .5, dark: k * .9, eyes: k * .5 }, F[0]); GL.pass('makeup', { ...tx, t: F[0] }, mkU(autoLook(P.look, P, this.tone.get(f))), F[1]);
    warp(F[1], c, P.vol ? Face.traitOps(c.f, 'lip', 2, P.vol / 100) : [], o); GL.free(...F); return true;
  },
  thumb(i) { const o = el(140, 168), c = this.C.get(this.cur); if (!c) return o; const g = o.getContext('2d'), w = c.f.w * 1.25, s = Math.min(1, 140 / w), x = c.f.cx - c.x - w / 2, y = c.f.cy - c.y - w * .6; g.imageSmoothingQuality = 'high'; if (this.one(c, { ...this.def, look: i, vol: 0 }, this.cur, { w: c.w * s, h: c.h * s })) g.drawImage(GL.cv, x * s, y * s, w * s, w * 1.2 * s, 0, 0, 140, 168); else g.drawImage(A.base, x + c.x, y + c.y, w, w * 1.2, 0, 0, 140, 168); return o; },
  panel(P) { return [...(this.cur ? [{ t: 'thumbs', k: 'look', v: A.faces.indexOf(this.cur), opts: AUTO.map(a => a[0]), make: i => this.thumb(i) }] : []), ...(P.look ? [{ t: 'params', list: [['k', 'Tudo', 'spark', 0], ['lips', 'Cor dos lábios', 'lipstick', 0], ['vol', 'Volume dos lábios', 'lip', -60], ['eyes', 'Olhos', 'eye', 0], ['cheek', 'Bochechas', 'face', 0]] }] : [])]; },
});

/* ---------- músculo ---------- */
// Luz e sombra desenhadas sobre o corpo, no lugar certo para cada pessoa.
const MUS = { abs: 'Abdômen', pec: 'Peitoral', arm: 'Braços' };
const muscle = {
  id: 'muscle', name: 'Músculo', icon: 'arm2', tab: 1, geo: true, def: { part: 'abs', k: 0, z: 100, v: 0 },
  async init() {
    this.B = []; this.cur = this.al = this.drag = null; let L = []; try { L = await busy('Procurando as pessoas', () => Face.bodies(A.base)); } catch (e) { console.warn(e); }
    await segMask(this, 'person'); this.B = L.map(p => bodyShape(p, 'bust', () => true));
    if (!this.B.length) { const L = Math.min(A.W, A.H) * .4; this.B = [{ p: null, d: [0, 1], u: [1, 0], L, man: true }]; toast('Não achei o corpo. Arraste o desenho para o lugar certo.'); }
    for (const b of this.B) { b.S = b.p ? [(b.p[11][0] + b.p[12][0]) / 2, (b.p[11][1] + b.p[12][1]) / 2] : [A.W / 2, A.H * .3]; b.sw = b.p ? Math.max(b.L * .45, Math.hypot(b.p[11][0] - b.p[12][0], b.p[11][1] - b.p[12][1])) : b.L * .7; b.m = Object.fromEntries(Object.keys(MUS).map(k => [k, { k: 0, z: 100, v: 0, o: [0, 0] }])); }
    if (this.B.length > 1) toast('Toque na pessoa que quer editar'); else this.take(this.B[0]);
  },
  take(b) { this.cur = b; if (!Object.values(b.m).some(m => m.k || m.v)) b.m[A.P.part].k = 50; this.load(); },
  load() { const m = this.cur.m[A.P.part]; A.P.k = m.k; A.P.z = m.z; A.P.v = m.v; },
  panel(P) { if (!this.cur) return [{ t: 'note', s: 'Toque na pessoa que quer editar.' }]; return [{ t: 'chips', k: 'part', opts: Object.entries(MUS), on: () => { const m = this.cur.m[P.part]; if (!m.k && !m.v && !m.seen) m.k = 50; m.seen = 1; this.load(); } }, { t: 'slider', k: 'k', label: 'Definição', min: 0, max: 100 }, ...(P.part === 'arm' ? [{ t: 'slider', k: 'v', label: 'Volume', min: 0, max: 100 }] : [{ t: 'slider', k: 'z', label: 'Tamanho', min: 50, max: 160 }])]; },
  at(b, part) { const m = b.m[part], t = b.L * (part === 'abs' ? .68 : .27); return [b.S[0] + b.d[0] * t + m.o[0], b.S[1] + b.d[1] * t + m.o[1]]; },
  down(p) {
    const c = this.cur; if (c && A.P.part !== 'arm') { const q = this.at(c, A.P.part); if (Math.hypot(p[0] - q[0], p[1] - q[1]) < c.L * .45) { this.drag = [p, [...c.m[A.P.part].o]]; return; } }
    if (this.B.length < 2) return false; let b = null, best = .6; for (const o of this.B) if (o.p) { const t = Math.min(...BONES.map(([i, j]) => segDist(p[0], p[1], o.p[i], o.p[j]))) / o.L; if (t < best) { best = t; b = o; } } if (!b || b === c) return false; this.take(b); panel(); draw();
  },
  move(p) { if (this.drag) { const [s, o] = this.drag; this.cur.m[A.P.part].o = [o[0] + p[0] - s[0], o[1] + p[1] - s[1]]; draw(); } }, up() { this.drag = null; draw(); },
  back() { const m = this.cur?.m[A.P.part]; if (!m || !(m.k || m.v || m.o[0] || m.o[1])) return false; Object.assign(m, { k: 0, v: 0, z: 100, o: [0, 0] }); this.load(); panel(); draw(); return true; },
  overlay(g) { if (this.B.length > 1) for (const b of this.B) { const q = this.at(b, 'pec'), on = b === this.cur; if (on) continue; g.beginPath(); g.arc(A.v.x + q[0] * A.v.s, A.v.y + q[1] * A.v.s, 11, 0, 7); g.fillStyle = '#171415cc'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); } },
  paintOn(g, s, b) {
    const OFF = 9000, put = (M, blur, col, a, fn, w) => { for (const m of [1, -1]) { g.save(); g.setTransform(M[0] * m, M[1] * m, M[2], M[3], M[4] - OFF, M[5]); g.shadowOffsetX = OFF; g.shadowColor = g.fillStyle = g.strokeStyle = col; g.shadowBlur = blur * Math.hypot(M[2], M[3]) * 2; g.globalAlpha = a; g.lineCap = 'round'; g.beginPath(); fn(g); if (w) { g.lineWidth = w; g.stroke(); } else g.fill(); g.restore(); } };
    const D = '#000', W = '#fff', oval = (x, y, a, c, r = 0) => q => q.ellipse(x, y, a, c, r, 0, 7);
    for (const part of ['abs', 'pec']) {
      const m = b.m[part]; if (!m.k) continue; const k = m.k / 100, c = this.at(b, part), z = m.z / 100 * s, X = part === 'pec' ? b.sw : (b.L * .55 + b.sw * .5), Y = b.L, M = [b.u[0] * X * z, b.u[1] * X * z, b.d[0] * Y * z, b.d[1] * Y * z, c[0] * s, c[1] * s];
      if (part === 'abs') {
        put(M, .012, D, k * .5, q => { q.moveTo(0, -.3); q.lineTo(0, .3); }, .014);
        for (const y of [-.17, -.035, .1]) put(M, .012, D, k * .75, q => { q.moveTo(.02, y + .006); q.quadraticCurveTo(.085, y + .022, .145, y - .012); }, .016);
        put(M, .02, D, k * .7, q => { q.moveTo(.165, -.3); q.bezierCurveTo(.185, -.12, .17, .06, .14, .16); q.quadraticCurveTo(.11, .27, .05, .35); }, .022);
        for (const [y, h] of [[-.24, .04], [-.1, .042], [.035, .042], [.185, .06]]) put(M, .02, W, k * .7, oval(.08, y, .042, h));
      } else {
        put(M, .02, D, k * .8, q => { q.moveTo(.03, .11); q.bezierCurveTo(.12, .17, .27, .15, .37, .02); }, .026); put(M, .015, D, k * .45, q => { q.moveTo(0, -.1); q.lineTo(0, .11); }, .018);
        put(M, .035, W, k * .75, oval(.2, .02, .11, .06)); put(M, .02, D, k * .35, q => { q.moveTo(.06, -.15); q.quadraticCurveTo(.2, -.17, .33, -.13); }, .018);
      }
    }
    // O antebraço que passa na frente do corpo não recebe a sombra do abdômen.
    if (b.p) { g.save(); g.globalCompositeOperation = 'destination-out'; g.scale(s, s); g.lineCap = g.lineJoin = 'round'; g.lineWidth = b.L * .16; for (const q of ARMS) if (b.p[q[2]][2] > .5) { const [, e, w] = q.map(i => b.p[i]); g.beginPath(); g.moveTo(e[0], e[1]); g.lineTo(w[0] + (w[0] - e[0]) * .4, w[1] + (w[1] - e[1]) * .4); g.stroke(); } g.restore(); }
    const m = b.m.arm; if (m.k && b.p) for (const q of ARMS) {
      const [a, e, w] = q.map(i => b.p[i]), k = m.k / 100; if (e[2] < .5) continue; const M = (i, j) => { const x = (j[0] - i[0]) * s, y = (j[1] - i[1]) * s; return [y, -x, x, y, i[0] * s, i[1] * s]; }, U = M(a, e);
      put(U, .04, W, k * .38, oval(0, .1, .07, .12)); put(U, .025, D, k * .5, q => { q.moveTo(.13, .2); q.quadraticCurveTo(.06, .36, 0, .4); }, .03); put(U, .04, W, k * .42, oval(0, .6, .05, .14)); put(U, .025, D, k * .4, q => { q.moveTo(.1, .45); q.quadraticCurveTo(.115, .65, .07, .85); }, .03);
      if (w[2] > .5) { const F = M(e, w); put(F, .03, W, k * .3, oval(0, .3, .035, .17)); put(F, .025, D, k * .35, q => { q.moveTo(.08, .12); q.quadraticCurveTo(.075, .4, .04, .65); }, .025); }
    }
  },
  render(P) {
    const c = this.cur; if (c) Object.assign(c.m[P.part], { k: P.k, z: P.z, v: P.v }); const g = plain(), E = this.B.filter(b => Object.values(b.m).some(m => m.k)); 
    if (E.length) { const s = Math.min(1, 1600 / Math.max(A.W, A.H)), t = el(A.W * s, A.H * s), x = t.getContext('2d'); for (const b of E) { const o = el(t.width, t.height); this.paintOn(o.getContext('2d'), s, b); x.drawImage(o, 0, 0); }
      const w = this.auto.width, h = this.auto.height; if (!this.al) { this.al = el(w, h); const q = this.al.getContext('2d'); q.drawImage(this.auto, 0, 0); const d = q.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) d.data[i + 3] = d.data[i]; q.putImageData(d, 0, 0); }
      if (!E.some(b => b.man)) { x.globalCompositeOperation = 'destination-in'; x.drawImage(this.al, 0, 0, t.width, t.height); } g.globalCompositeOperation = 'soft-light'; g.drawImage(t, 0, 0, A.W, A.H); g.drawImage(t, 0, 0, A.W, A.H); g.globalCompositeOperation = 'source-over'; }
    const V = this.B.filter(b => b.m.arm.v && b.p); if (V.length) { const f = new Float32Array(N * N * 2), t = GL.tex(A.view); for (const b of V) for (const q of ARMS) { const l = q.map(i => b.p[i]).filter((o, i) => i < 2 || o[2] > .4); if (l[1][2] < .5) continue; pinch(f, { p: l, r: Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) * .27 }, -b.m.arm.v / 100 * .35); } GL.mesh(t, f, N, out()); show(); GL.free(t); }
  },
};

/* ---------- tatuagem ---------- */
// Traços num quadro de −50 a 50; o segundo item true espelha o desenho.
const TAT = {
  'Borboleta': ['M0-14V24M0-14C2-24 8-32 15-36M0-8C10-34 44-40 46-18 47-2 24 6 1 4M2 6C20 6 36 16 30 30 24 42 6 32 1 14M10-8C18-22 32-26 36-17 37-8 24-3 12-3M10 12C18 12 26 18 22 25', true],
  'Rosa': ['M0-22C8-30 20-26 18-15 17-6 6-3 0-9-5-15 1-22 7-18M-14-27C-26-20-24-2-8 3 6 7 24 2 26-14 27-26 16-37 2-37-6-37-13-33-14-27ZM-2 5C0 20 0 34-6 48M-1 22C10 12 24 12 30 18 24 28 10 30-1 24M-2 32C-12 24-24 24-30 30-24 38-12 40-4 36M7 21 22 19M-9 32-22 31'],
  'Flor': ['M0-6A6 6 0 1 0 .1-6M0-7C-12-20-8-38 0-42 8-38 12-20 0-7M6-2C20-14 36-10 42-1 36 8 20 10 6 2M-6-2C-20-14-36-10-42-1-36 8-20 10-6 2M4 5C18 14 20 32 14 38 4 38-4 22 0 7M-4 5C-18 14-20 32-14 38-6 38-2 30 0 20'],
  'Ramo': ['M-4 46C4 20-4-10 6-44M2 26C14 24 22 14 22 6 10 6 2 14 2 26M0 14C-12 12-20 2-20-6-8-6 0 2 0 14M1 0C12-2 20-12 20-20 8-20 1-12 1 0M1-12C-10-14-17-24-17-32-6-32 1-24 1-12M3-24C11-28 15-36 14-43'],
  'Coração': ['M0 34C-48 2-40-34-18-34-8-34-2-27 0-18 2-27 8-34 18-34 40-34 48 2 0 34'],
  'Infinito': ['M0 0C-14-20-44-20-44 0-44 20-14 20 0 0 14-20 44-20 44 0 44 20 14 20 0 0'],
  'Lua': ['M16-40A42 42 0 1 0 16 40 32 32 0 1 1 16-40M30-14V6M20-4H40M36 18V28M31 23H41'],
  'Estrela': ['M0-44 10-12 44-12 17 8 27 40 0 21-27 40-17 8-44-12-10-12Z'],
  'Andorinha': ['M-46-20C-26-24-10-16-2-6 6-22 24-34 46-34 34-24 28-10 22 0 16 10 8 12 2 12L-12 38-12 20-30 26-8 6C-16-4-28-14-46-20M12 0 13 0'],
  'Cruz': ['M0-44V44M-24-16H24M-6-44H6M-6 44H6M-24-22V-10M24-22V-10'],
  'Âncora': ['M0-24V40M0-44A10 10 0 1 0 .1-44M-16-14H16M-34 10C-32 30-16 40 0 42 16 40 32 30 34 10M-40 18-34 8-26 16M40 18 34 8 26 16'],
  'Coroa': ['M-38 26H38M-38 26-44-16-20 4 0-30 20 4 44-16 38 26M-34 34H34M0-36V-37M-45-22V-23M45-22V-23'],
  'Sol': ['M0-16A16 16 0 1 0 .1-16M0-24V-44M0 24V44M-24 0H-44M24 0H44M-17-17-31-31M17-17 31-31M-17 17-31 31M17 17 31 31'],
  'Pata': ['M0 0C-14 0-24 14-22 26-19 38-8 32 0 32 8 32 19 38 22 26 24 14 14 0 0 0M-12-34A8 11 0 1 0-11.9-34M12-34A8 11 0 1 0 12.100-34M-31-16A7 10 0 1 0-30.900-16M31-16A7 10 0 1 0 31.100-16'],
};
function drawTat(g, it, z) {
  g.globalCompositeOperation = 'multiply'; g.lineCap = g.lineJoin = 'round'; const r = z * .5; it.bw = it.bh = r;
  if (it.img) { const k = z / Math.max(it.img.width, it.img.height); it.bw = it.img.width * k / 2; it.bh = it.img.height * k / 2; return g.drawImage(it.img, -it.bw, -it.bh, it.bw * 2, it.bh * 2); }
  const [d, two] = TAT[it.tat], p = new Path2D(d); g.scale(r / 50, r / 50); g.strokeStyle = it.color; g.shadowColor = it.color; g.shadowBlur = r * .02; g.lineWidth = 1.1 + it.line / 22; for (const s of two ? [1, -1] : [1]) { g.save(); g.scale(s, 1); g.stroke(p); g.restore(); }
}
const tattoo = {
  id: 'tattoo', name: 'Tatuagem', icon: 'tattoo', tab: 1, ...items, proto: { tat: 'Borboleta', color: '#20262b', z: 22, line: 35, alpha: 82, txt: 'Minha frase', font: 'Caveat', style: 'flat' },
  panel(p) { return [{ t: 'chips', k: 'tat', opts: [['Frase', 'Frase'], ...Object.keys(TAT).map(k => [k, k])], on: () => { A.P.img = null; if (A.P.tat === 'Frase') document.fonts.load(`700 40px "${A.P.font}"`).then(draw, () => {}); } }, ...(p.tat === 'Frase' ? [{ t: 'text', k: 'txt', label: 'Frase (use | para quebrar linha)' }, { t: 'chips', k: 'font', opts: FONTS, on: () => document.fonts.load(`700 40px "${A.P.font}"`).then(draw, () => {}) }] : []), { t: 'slider', k: 'z', label: 'Tamanho', min: 3, max: 120 }, { t: 'slider', k: 'rot', label: 'Girar', min: -180, max: 180 }, { t: 'slider', k: 'alpha', label: 'Tinta', min: 20, max: 100 }, { t: 'sw', k: 'color', opts: ['#20262b', '#2f4a5c', '#5a2f2a', '#a3202e', '#2f5a44', '#5a3a7a'] }, { t: 'btns', opts: [['Usar minha imagem', () => $('bgfile').click()], ['Adicionar outra', () => { this.add(); panel(); draw(); }], ['Apagar esta', () => this.back()]] }]; },
};

/* ---------- aprimorar ---------- */
const BOOST = { auto: ['Automático', { light: 80, sharp: 35, noise: 20 }], hd: ['Mais nítida', { light: 30, sharp: 80, noise: 25 }], dark: ['Foto escura', { light: 100, sharp: 20, noise: 60 }], grain: ['Tirar ruído', { light: 0, sharp: 25, noise: 90 }] };
const boost = {
  id: 'boost', name: 'Aprimorar', icon: 'hd', tab: 1, def: { kind: 'auto', param: 'light', ...BOOST.auto[1] },
  init() { const t = this.tx, m = Math.max(A.W, A.H); t.s = GL.blur(t.t, Math.max(3, m * .003), 'bilateral'); t.b = GL.blur(t.s, Math.max(1.2, m * .0012)); this.av = autoVals(); },
  panel(P) { return [{ t: 'chips', k: 'kind', opts: Object.entries(BOOST).map(([k, v]) => [k, v[0]]), on: () => Object.assign(P, BOOST[P.kind][1]) }, { t: 'params', list: [['light', 'Luz e cor', 'sun', 0], ['sharp', 'Nitidez', 'tri', 0], ['noise', 'Tirar ruído', 'grain', 0]] }]; },
  render(P) { const o = GL.fbo(A.W, A.H), v = this.av; GL.pass('hd', this.tx, { sharp: P.sharp / 100, noise: P.noise / 100 }, o); if (needs(v) && !this.tx.B) this.tx.B = GL.blur(this.tx.t, Math.max(A.W, A.H) * .03); adjust({ t: o, B: this.tx.B }, P.kind === 'dark' ? { ...v, bright: Math.max(v.bright, 18), shadow: Math.max(v.shadow, 30) } : v, P.light / 100); show(); GL.free(o); },
};

/* ---------- ordem na tela ---------- */
TOOLS.push(automake, boost, traits, mood, even, muscle, tattoo, bodyTool('hips', 'Quadril', 'hips'));
const ORDER = ['smart', 'automake', 'boost', '|', 'skin', 'traits', 'shape', 'mood', 'even', 'makeup', 'viral', 'heal', 'teeth', 'eyes', 'hair', '|', 'tall', 'belly', 'hips', 'bust', 'arms', 'muscle', 'tattoo', 'liquify'];
