// Catálogo de ferramentas. Cada uma descreve seu painel e como desenha o resultado a partir da foto (A.base).
const el = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
const out = () => ({ w: A.W, h: A.H });
const pc = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? v / 100 : v]));

/* ---------- cor e filtros ---------- */
const ADJ = [['exposure', 'Exposição', 'sun'], ['bright', 'Brilho', 'bright'], ['contrast', 'Contraste', 'contrast'], ['high', 'Realces', 'high'], ['shadow', 'Sombras', 'moon'], ['sat', 'Saturação', 'drop'], ['vib', 'Vibração', 'wave'], ['temp', 'Temperatura', 'temp'], ['tint', 'Matiz', 'tint'], ['sharp', 'Nitidez', 'tri', 0], ['clarity', 'Clareza', 'dia'], ['vig', 'Vinheta', 'vig'], ['grain', 'Granulado', 'grain', 0], ['fade', 'Desbotar', 'fade', 0]];
const FILTERS = [['Original', {}], ['Pêssego', { temp: 18, bright: 14, sat: 6, st: [.03, .005, .01], ht: [.02, .005, -.01] }], ['Rosé', { tint: 28, bright: 14, contrast: -6, ht: [.03, 0, .015] }], ['Leite', { bright: 26, sat: -16, contrast: -10, high: 10 }], ['Dourado', { temp: 42, vib: 22, contrast: 8, ht: [.035, .015, -.03] }], ['Bronze', { temp: 30, contrast: 18, bright: -6, sat: 8 }], ['Praia', { exposure: 10, vib: 34, st: [-.02, .02, .04], ht: [.02, .01, -.01] }], ['Verão', { bright: 12, sat: 24, temp: 14, contrast: 10 }], ['Café', { temp: 24, sat: -26, contrast: 10, fade: 24, st: [.03, .015, 0] }], ['Cinema', { contrast: 22, sat: -6, st: [-.03, .015, .045], ht: [.045, .015, -.03] }], ['Noite', { temp: -26, contrast: 20, shadow: -12, st: [-.01, 0, .04] }], ['Gelo', { temp: -34, bright: 14, sat: -10 }], ['Analógico', { fade: 42, grain: 30, temp: 14, contrast: 10, st: [.01, .015, .02] }], ['Vintage', { fade: 52, sat: -22, temp: 26, vig: 32, grain: 16 }], ['Polaroid', { fade: 34, bright: 14, st: [0, .02, .035], ht: [.03, .02, -.02], sat: 8 }], ['Drama', { clarity: 55, contrast: 24, sat: -22, vig: 34 }], ['Vivo', { vib: 55, contrast: 14, sharp: 20 }], ['P&B suave', { bw: 100, bright: 10, contrast: -4 }], ['P&B forte', { bw: 100, contrast: 46, clarity: 26 }], ['Sépia', { bw: 100, st: [.07, .03, -.01], ht: [.055, .02, -.045] }]];
const needs = v => v.sharp || v.clarity;
function adjTex(tx) { const m = Math.max(A.W, A.H); tx.b = tx.b || GL.blur(tx.t, m * .0018 + 1); tx.B = tx.B || GL.blur(tx.t, m * .03); return tx; }
const adjust = (tx, v, k, o = out()) => GL.pass('adjust', { t: tx.t, b: tx.b || tx.t, B: tx.B || tx.t }, { ...pc(v), px: [1 / A.W, 1 / A.H], seed: 3, k }, o);

/* ---------- pele ---------- */
const SKIN = [['smooth_', 'Alisar', 'smooth', 0], ['even', 'Uniformizar', 'even', 0], ['oil', 'Tirar brilho', 'drop', 0], ['lines', 'Suavizar rugas', 'lines', 0], ['dark', 'Olheiras', 'bag', 0], ['glow', 'Luminosidade', 'sun'], ['warm', 'Tom quente', 'temp']];
function skinTex(tx) {
  const on = A.faces.filter(f => f.on), w = on.length ? on.reduce((s, f) => s + f.w, 0) / on.length : Math.min(A.W, A.H) * .35;
  GL.free(tx.s, tx.b, tx.L); const h = GL.blur(tx.t, Math.max(3, w * .05), 'bilateral'); tx.s = GL.blur(h, Math.max(2, w * .025), 'bilateral'); GL.free(h);
  tx.b = GL.blur(tx.t, Math.max(1.5, w * .014)); tx.L = GL.blur(tx.t, w * .16);
}
function skinMask(tx, paint) {
  const [m, n] = Face.skinMasks(A.faces, A.W, A.H);
  if (paint) { const g = m.getContext('2d'); for (const s of paint) { g.save(); g.scale(m.width / A.W, m.height / A.H); soft(g, s, s.add ? '#f00' : '#0ff', s.add ? 'lighter' : 'multiply'); g.restore(); } }
  tx.m = GL.tex(m, tx.m); tx.n = GL.tex(n, tx.n);
}
// Traço com borda macia: vários círculos em degradê.
function soft(g, s, col, op) {
  g.globalCompositeOperation = op; const c = col.length < 5 ? '#' + [...col.slice(1)].map(x => x + x).join('') : col, end = op === 'multiply' ? '#ffffff' : c + '00', r = s.r, step = r * .3; let L = null;
  const dab = (x, y) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(.45, c); q.addColorStop(1, end); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  for (const [x, y] of s.p) { if (!L) { dab(x, y); L = [x, y]; continue; } const d = Math.hypot(x - L[0], y - L[1]), n = Math.floor(d / step); for (let i = 1; i <= n; i++) dab(L[0] + (x - L[0]) * i * step / d, L[1] + (y - L[1]) * i * step / d); if (n) L = [L[0] + (x - L[0]) * n * step / d, L[1] + (y - L[1]) * n * step / d]; }
}
const brushR = () => (A.P.size || 30) / 100 * 90 / A.v.s;

/* ---------- maquiagem ---------- */
const MK = { lip: ['Batom', ['#c2253f', '#e2476b', '#d9736b', '#b5564a', '#8e1f33', '#6b1a2e', '#f0607a', '#a8453a'], 'lipC'], blush: ['Blush', ['#ff6f7d', '#ff8f70', '#e85d6a', '#f28ba8', '#c9594d'], 'blushC'], shade: ['Sombra', ['#8a5a44', '#b87a5e', '#5c3a3a', '#a14f66', '#6b4a7d', '#2f4f6e', '#3c5c4a', '#d6a36a'], 'shadeC'], liner: ['Delineado'], lash: ['Cílios'], glit: ['Glitter'], freck: ['Sardas'], lipline: ['Contorno labial'], brow: ['Sobrancelha', ['#6b4a38', '#4a3026', '#2c1f1b', '#9a7350'], 'browC'], contour: ['Contorno'], lite: ['Iluminador'], iris: ['Lentes', ['#5f8fb8', '#5f9a72', '#9a7a45', '#8b95a1', '#6b4226', '#8068a8'], 'irisC'] };
const LOOKS = [['Nenhum', {}], ['Natural', { lip: 35, lipC: '#d9736b', blush: 30, brow: 25, lite: 25 }], ['Rosado', { lip: 50, lipC: '#e2476b', gloss: 40, blush: 50, blushC: '#f28ba8', shade: 25, shadeC: '#a14f66', liner: 25, lite: 30 }], ['Pêssego', { lip: 45, lipC: '#d9736b', gloss: 30, blush: 55, blushC: '#ff8f70', shade: 35, shadeC: '#b87a5e', lite: 40 }], ['Clássico', { lip: 75, lipC: '#c2253f', blush: 25, liner: 65, brow: 35, contour: 20, lite: 25 }], ['Festa', { lip: 60, lipC: '#b5564a', gloss: 45, blush: 40, shade: 70, shadeC: '#5c3a3a', liner: 70, brow: 45, contour: 45, lite: 55 }], ['Marcante', { lip: 80, lipC: '#6b1a2e', blush: 25, blushC: '#c9594d', shade: 75, shadeC: '#5c3a3a', liner: 80, brow: 50, contour: 45, lite: 30 }], ['Bronze', { lip: 45, lipC: '#a8453a', blush: 35, blushC: '#c9594d', shade: 55, shadeC: '#d6a36a', contour: 50, lite: 60 }]];
const MK0 = { lip: 0, gloss: 15, blush: 0, shade: 0, liner: 0, brow: 0, contour: 0, lite: 0, iris: 0, lash: 0, glit: 0, freck: 0, lipline: 0, lipC: '#c2253f', blushC: '#ff6f7d', shadeC: '#8a5a44', browC: '#4a3026', irisC: '#5f8fb8' };
const mkU = P => { const u = pc(P); for (const k of ['lipC', 'blushC', 'shadeC', 'browC', 'irisC']) u[k] = rgb(P[k]); return u; };
function mkMask(tx) { Face.makeupMasks(A.faces, A.W, A.H).forEach((c, i) => tx['m' + (i + 1)] = GL.tex(c, tx['m' + (i + 1)])); }
const SMART = [['Automático', { smooth_: 50, even: 35, oil: 35, dark: 50, eyes: 35, teeth: 40, lines: 35, glow: 4 }, null, { lip: 18, lipC: '#d9736b', blush: 15 }], ['Natural', { smooth_: 35, even: 20, oil: 20, dark: 30, eyes: 20, teeth: 25, lines: 20 }, { bright: 4, vib: 8 }, {}], ['Suave', { smooth_: 60, even: 40, oil: 40, dark: 50, eyes: 35, teeth: 45, lines: 40, glow: 8 }, { bright: 8, vib: 10, contrast: 4 }, { lip: 15, lipC: '#d9736b', blush: 15 }], ['Radiante', { smooth_: 65, even: 50, oil: 30, dark: 60, eyes: 50, teeth: 60, lines: 50, glow: 20, warm: 15 }, { bright: 8, vib: 18, temp: 8, clarity: 8 }, { lip: 25, lipC: '#d9736b', blush: 30, lite: 35 }], ['Glamour', { smooth_: 75, even: 60, oil: 60, dark: 70, eyes: 60, teeth: 70, lines: 60, glow: 10 }, { contrast: 8, vib: 14 }, { lip: 55, lipC: '#c2253f', blush: 35, shade: 45, shadeC: '#5c3a3a', liner: 50, brow: 35, contour: 30, lite: 40 }]];

// Looks de rede social: pele, maquiagem, formato e cor num toque só.
const VIRAL = [
  ['Clean', { smooth_: 60, even: 45, oil: 25, dark: 55, eyes: 30, glow: 10 }, { lip: 28, lipC: '#d9736b', gloss: 70, blush: 40, blushC: '#ff8f70', brow: 40, lash: 45, lite: 55 }, { bright: 6, temp: 6 }, { eyes: 15, lips: 15 }],
  ['Boneca', { smooth_: 80, even: 60, oil: 40, dark: 70, eyes: 65, glow: 18 }, { lip: 50, lipC: '#f0607a', gloss: 80, lipline: 25, blush: 75, blushC: '#f28ba8', shade: 25, shadeC: '#a14f66', liner: 40, lash: 90, lite: 50 }, { bright: 10, tint: 10 }, { eyes: 60, slim: 35, chin: -15, nose: 35, lips: 25 }],
  ['Olhar de raposa', { smooth_: 65, even: 45, oil: 45, dark: 60, eyes: 45 }, { lip: 45, lipC: '#b5564a', gloss: 35, lipline: 60, blush: 25, blushC: '#c9594d', shade: 45, shadeC: '#8a5a44', liner: 85, lash: 85, brow: 45, contour: 55, lite: 45 }, { contrast: 6, temp: 6 }, { slim: 40, jaw: 25, brow: 45, nose: 40, lips: 35 }],
  ['Sardinhas', { smooth_: 45, even: 25, oil: 20, dark: 50, eyes: 35 }, { freck: 75, lip: 35, lipC: '#d9736b', gloss: 55, blush: 60, blushC: '#ff8f70', lash: 50, brow: 25, lite: 45 }, { temp: 14, vib: 10 }, { eyes: 20 }],
  ['Glow', { smooth_: 65, even: 50, dark: 60, eyes: 50, glow: 22, warm: 15 }, { lip: 40, lipC: '#d9736b', gloss: 100, blush: 35, blushC: '#ff8f70', shade: 30, shadeC: '#d6a36a', glit: 35, lash: 60, lite: 100 }, { bright: 6, temp: 12 }, { slim: 15, lips: 20 }],
  ['Latte', { smooth_: 65, even: 50, oil: 40, dark: 55, eyes: 35, warm: 25 }, { lip: 55, lipC: '#a8453a', lipline: 60, gloss: 35, blush: 30, blushC: '#c9594d', shade: 65, shadeC: '#8a5a44', liner: 30, lash: 65, brow: 45, contour: 60, lite: 45 }, { temp: 18, contrast: 6 }, { slim: 25, nose: 25, lips: 25 }],
  ['Pink', { smooth_: 70, even: 50, oil: 40, dark: 60, eyes: 50, glow: 10 }, { lip: 70, lipC: '#e2476b', gloss: 65, lipline: 30, blush: 65, blushC: '#ff6f7d', shade: 55, shadeC: '#a14f66', glit: 45, liner: 45, lash: 75, lite: 45 }, { tint: 14, vib: 12 }, { eyes: 25, lips: 20 }],
  ['Balada', { smooth_: 75, even: 60, oil: 60, dark: 70, eyes: 60 }, { lip: 75, lipC: '#8e1f33', gloss: 50, lipline: 60, blush: 30, blushC: '#c9594d', shade: 80, shadeC: '#5c3a3a', glit: 100, liner: 90, lash: 100, brow: 55, contour: 65, lite: 65 }, { contrast: 12 }, { slim: 30, jaw: 20, eyes: 20, lips: 25 }],
];
const scale = (o, k) => Object.fromEntries(Object.entries(o).map(([x, v]) => [x, typeof v === 'number' ? v * k : v]));

/* ---------- malha de deformação ---------- */
const N = 200;
function bend(f, o, W = A.W, H = A.H) {
  const cx = o.c[0], cy = o.c[1], r = o.r, gx = W / (N - 1), gy = H / (N - 1), src = o.live ? f.slice() : f;
  for (let y = Math.max(0, Math.ceil((cy - r) / gy)); y <= Math.min(N - 1, (cy + r) / gy); y++) for (let x = Math.max(0, Math.ceil((cx - r) / gx)); x <= Math.min(N - 1, (cx + r) / gx); x++) {
    const X = x * gx - cx, Y = y * gy - cy, q = (X * X + Y * Y) / (r * r); if (q >= 1) continue; const k = (1 - q) ** 2, i = (y * N + x) * 2;
    if (o.back) { f[i] *= 1 - k * .25; f[i + 1] *= 1 - k * .25; continue; }
    const e = o.u ? X * o.u[0] + Y * o.u[1] : 0, dx = o.d ? -o.d[0] * k : -(o.u ? o.u[0] * e : X) * k * o.z, dy = o.d ? -o.d[1] * k : -(o.u ? o.u[1] * e : Y) * k * o.z; // com u, estica só nessa direção
    if (!o.live) { f[i] += dx; f[i + 1] += dy; continue; }
    const u = Math.min(N - 1.001, Math.max(0, x + dx / gx)), v = Math.min(N - 1.001, Math.max(0, y + dy / gy)), a = u | 0, b = v | 0, s = u - a, t = v - b;
    for (let c = 0; c < 2; c++) { const g = (i, j) => src[((b + j) * N + a + i) * 2 + c]; f[i + c] = (g(0, 0) * (1 - s) + g(1, 0) * s) * (1 - t) + (g(0, 1) * (1 - s) + g(1, 1) * s) * t + (c ? dy : dx); }
  }
}
// Estreita em direção ao eixo de um traço; perto das pontas o efeito some aos poucos.
function pinch(f, L, k) {
  const P = L.p, R = L.r * 1.9, gx = A.W / (N - 1), gy = A.H / (N - 1), xs = P.map(p => p[0]), ys = P.map(p => p[1]), acc = [0]; for (let i = 1; i < P.length; i++) acc.push(acc[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = acc[acc.length - 1]; if (T < 1) return;
  for (let y = Math.max(0, Math.ceil((Math.min(...ys) - R) / gy)); y <= Math.min(N - 1, (Math.max(...ys) + R) / gy); y++) for (let x = Math.max(0, Math.ceil((Math.min(...xs) - R) / gx)); x <= Math.min(N - 1, (Math.max(...xs) + R) / gx); x++) {
    const X = x * gx, Y = y * gy; let best = 1e18, dx = 0, dy = 0, at = 0;
    for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], u = P[i][0] - a, v = P[i][1] - b, l = u * u + v * v; if (!l) continue; const t = Math.max(0, Math.min(1, ((X - a) * u + (Y - b) * v) / l)), ex = X - a - u * t, ey = Y - b - v * t, d = ex * ex + ey * ey; if (d < best) { best = d; dx = ex; dy = ey; at = acc[i - 1] + (acc[i] - acc[i - 1]) * t; } }
    const q = best / (R * R); if (q >= 1) continue; const e = Math.min(1, Math.min(at, T - at) / (T * .22)), s = (1 - q) ** 2 * e * e * (3 - 2 * e) * k, i = (y * N + x) * 2; f[i] += dx * s; f[i + 1] += dy * s;
  }
}
const SHAPE = [['slim', 'Afinar rosto', 'face'], ['jaw', 'Maxilar', 'jaw'], ['chin', 'Queixo', 'chin'], ['forehead', 'Testa', 'fore'], ['eyes', 'Olhos', 'eye'], ['eyegap', 'Distância', 'gap'], ['brow', 'Sobrancelha', 'brow'], ['nose', 'Afinar nariz', 'nose'], ['nosetip', 'Altura nariz', 'nose'], ['lips', 'Lábios', 'lip'], ['smile', 'Sorriso', 'smile']];

/* ---------- fundo e cabelo (máscaras) ---------- */
async function segMask(T, kind) {
  T.paint = []; T.raw = await busy(kind === 'hair' ? 'Procurando o cabelo' : 'Recortando as pessoas', () => Face.segment(A.base, kind)).catch(e => { console.warn(e); toast('Não consegui recortar sozinho. Use o pincel para marcar.'); const c = el(64, 64), g = c.getContext('2d'); g.fillRect(0, 0, 64, 64); return c; });
  const s = Math.min(1, 1024 / Math.max(A.W, A.H)), raw = GL.tex(T.raw), sm = GL.fbo(A.W * s, A.H * s); GL.pass('copy', { t: T.tx.t }, {}, sm);
  const a = GL.fbo(sm.w, sm.h); GL.pass('refine', { t: sm, m: raw }, { d: [1.6 / sm.w, 1.6 / sm.h] }, a);
  const o = { w: sm.w, h: sm.h }; GL.pass('refine', { t: sm, m: a }, { d: [.8 / sm.w, .8 / sm.h] }, o); T.auto = el(o.w, o.h); T.auto.getContext('2d').drawImage(GL.cv, 0, 0); GL.free(raw, sm, a); remask(T);
}
function remask(T) {
  const c = T.mk = T.mk && T.mk.width === T.auto.width && T.mk.height === T.auto.height ? T.mk : el(T.auto.width, T.auto.height), g = c.getContext('2d');
  g.globalCompositeOperation = 'copy'; g.drawImage(T.auto, 0, 0); g.save(); g.scale(c.width / A.W, c.height / A.H); for (const s of T.paint) soft(g, s, s.add ? '#ffffff' : '#000000', 'source-over'); g.restore();
  T.tx.m = GL.tex(c, T.tx.m); T.fresh = false;
}
const maskBrush = {
  down(p) { if (A.P.mode === 'auto') return false; this.paint.push({ add: A.P.mode === 'add', r: brushR(), p: [p] }); this.remake(); },
  move(p) { this.paint[this.paint.length - 1].p.push(p); this.remake(); },
  back() { if (!this.paint?.length) return false; this.paint.pop(); this.remake(); return true; },
  overlay(g) {
    if (A.P.mode === 'auto') return; const m = this.mk || null; if (m) {
      const t = el(m.width, m.height), x = t.getContext('2d', { willReadFrequently: true }); if (!this.tint || this.tintOf !== this.paint.length + '/' + (this.paint.at(-1)?.p.length || 0)) { x.drawImage(m, 0, 0); const d = x.getImageData(0, 0, t.width, t.height); for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i] * .42; d.data[i] = 255; d.data[i + 1] = 111; d.data[i + 2] = 97; } x.putImageData(d, 0, 0); this.tint = t; this.tintOf = this.paint.length + '/' + (this.paint.at(-1)?.p.length || 0); }
      g.drawImage(this.tint, A.v.x, A.v.y, A.W * A.v.s, A.H * A.v.s);
    }
  },
};
const MODE = { t: 'chips', k: 'mode', opts: [['auto', 'Automático'], ['add', 'Pincel +'], ['sub', 'Pincel −']] }, SIZE = { t: 'slider', k: 'size', label: 'Tamanho', min: 5, max: 100 };
const brushy = p => p.mode === 'auto' ? [] : [SIZE];
const COLORS = ['#ffffff', '#171415', '#ff6f61', '#ffd166', '#7ad0a8', '#5aa9e6', '#f4a6c0', '#8a5a44', '#c9c2bd'];
const GRADS = [['#ff9a8b', '#ffd3a5'], ['#a1c4fd', '#dff0ff'], ['#f6d5cf', '#fff6f0'], ['#2b3a55', '#0f1626'], ['#f9d976', '#f39f86'], ['#c3e8d5', '#f4fff9']];

/* ---------- barriga e busto ---------- */
// Recorta a pessoa, reconstrói o fundo atrás dela e deforma só a pessoa: paredes e objetos em volta não entortam.
const BONES = [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28], [0, 11], [0, 12]];
const ARMS = [[11, 13, 15], [12, 14, 16]];
const segDist = (x, y, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))); return Math.hypot(x - a[0] - u * t, y - a[1] - v * t); };
function bodyShape(p, kind, see) {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], S = mid(p[11], p[12]), sw = Math.hypot(p[11][0] - p[12][0], p[11][1] - p[12][1]), hip = p[23][2] > .4 && p[24][2] > .4;
  const H = hip ? mid(p[23], p[24]) : [S[0], S[1] + sw * 1.4], l = Math.hypot(H[0] - S[0], H[1] - S[1]) || 1, d = [(H[0] - S[0]) / l, (H[1] - S[1]) / l], u = [d[1], -d[0]], L = Math.max(l, sw * 1.1), b = { p, d, u, L, k: 0, area: 100 };
  if (kind === 'bust') {
    const r = Math.max(sw * .36, L * .24), q = [p[11], p[12]].map(s => [s[0] + (S[0] - s[0]) * .42 + d[0] * L * .32, s[1] + (S[1] - s[1]) * .42 + d[1] * L * .32]);
    if (Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) > r * .6) return { ...b, c: q, rx: r, ry: r };
    const m = mid(q[0], q[1]), n = Math.sign((p[0][0] - S[0]) * u[0] + (p[0][1] - S[1]) * u[1]) * r * .4; return { ...b, c: [[m[0] + u[0] * n, m[1] + u[1] * n]], rx: r, ry: r }; // de lado: um só, para a frente
  }
  // Mede a largura da cintura pelo recorte da pessoa.
  const at = kind === 'hips' ? 1.04 : .7, c = [S[0] + d[0] * L * at, S[1] + d[1] * L * at], cap = Math.max(sw * .75, L * .5), arm = (x, y) => ARMS.some(q => segDist(x, y, p[q[0]], p[q[1]]) < L * .08 || segDist(x, y, p[q[1]], p[q[2]]) < L * .08),
    run = s => { let t = 0; const st = cap / 60; while (t < cap) { const x = c[0] + u[0] * s * (t + st), y = c[1] + u[1] * s * (t + st); if (!see(x, y) || (t > cap * .35 && arm(x, y))) break; t += st; } return t; }, a = run(1), z = run(-1);
  let w = (a + z) / 2, o = (a - z) / 2; if (w < Math.max(sw, L * .5) * .25) { w = Math.max(sw * .45, L * .28); o = 0; } return { ...b, c: [[c[0] + u[0] * o, c[1] + u[1] * o]], rx: w * 1.7, ry: L * (kind === 'hips' ? .4 : .52), hw: w, sw };
}
// Campo de deformação de uma pessoa; k > 0 aumenta, k < 0 diminui.
function swell(f, b, kind) {
  const gx = A.W / (N - 1), gy = A.H / (N - 1), g = b.area / 100, rx = b.rx * g, ry = b.ry * g, R = Math.hypot(rx, ry), z = -b.k / 100 * (kind === 'bust' ? .36 : .32);
  for (const [cx, cy] of b.c) for (let y = Math.max(0, Math.ceil((cy - R) / gy)); y <= Math.min(N - 1, (cy + R) / gy); y++) for (let x = Math.max(0, Math.ceil((cx - R) / gx)); x <= Math.min(N - 1, (cx + R) / gx); x++) {
    const X = x * gx - cx, Y = y * gy - cy, s = X * b.u[0] + Y * b.u[1], t = X * b.d[0] + Y * b.d[1], i = (y * N + x) * 2, a = (s / rx) ** 2, e = (t / ry) ** 2;
    if (kind === 'bust') { if (a + e >= 1) continue; const w = (1 - a - e) ** 2 * z; f[i] += X * w; f[i + 1] += Y * w; }
    else { if (a >= 1 || e >= 1) continue; const w = (1 - a * a) ** 2 * (1 - e) ** 2 * z * s; f[i] += b.u[0] * w; f[i + 1] += b.u[1] * w; }
  }
}
const bodyTool = (id, name, icon) => ({
  id, name, icon, tab: 1, geo: true, def: { k: 0, area: 100, keep: 1 },
  async init() {
    this.B = []; this.cur = null; this.drag = null; let P = [];
    try { P = await busy('Procurando as pessoas', () => Face.bodies(A.base)); } catch (e) { console.warn(e); }
    await segMask(this, 'person'); const w = this.auto.width, h = this.auto.height, d = this.auto.getContext('2d').getImageData(0, 0, w, h).data, see = (x, y) => { x = Math.floor(x / A.W * w); y = Math.floor(y / A.H * h); return x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4] > 127; };
    this.see = see; this.B = P.map(p => bodyShape(p, id, see));
    if (!this.B.length) { const L = Math.min(A.W, A.H) * .4; this.B = [{ p: null, d: [0, 1], u: [1, 0], L, k: 0, area: 100, c: [[A.W / 2, A.H * .6]], rx: L * .5, ry: L * .45, man: true }]; toast('Não achei o corpo. Toque no lugar certo da foto.'); }
    else if (this.B.length > 1) toast('Toque na pessoa que quer editar');
    if (this.B.length === 1) this.cur = this.B[0];
  },
  panel() { return [{ t: 'note', s: this.cur ? 'Para a esquerda diminui, para a direita aumenta. Arraste o círculo para acertar o lugar.' : 'Toque na pessoa que quer editar.' }, ...(this.cur ? [{ t: 'slider', k: 'k', label: name, min: -100, max: 100 }, { t: 'slider', k: 'area', label: 'Área', min: 50, max: 150 }, { t: 'chips', k: 'keep', opts: [[1, 'Fundo protegido'], [0, 'Modo simples']] }] : [])]; },
  down(p) {
    let b = null, best = 1e18; const n = 30 / A.v.s;
    for (const o of this.B) for (const c of o.c) { const t = Math.hypot(p[0] - c[0], p[1] - c[1]); if (t < Math.max(n, o === this.cur ? 0 : o.rx * .6) && t < best) { best = t; b = o; } }
    if (!b && this.B.length > 1 && this.see(...p)) for (const o of this.B) { const t = Math.min(...BONES.map(([i, j]) => segDist(p[0], p[1], o.p[i], o.p[j]))) / o.L; if (t < best) { best = t; b = o; } }
    if (!b && this.cur?.man) { b = this.cur; b.c = [p]; b.plate = 0; }
    if (!b) return false; if (b !== this.cur) { this.cur = b; A.P.k = b.k; A.P.area = b.area; panel(); draw(); return true; }
    const i = b.c.reduce((m, c, j) => Math.hypot(p[0] - c[0], p[1] - c[1]) < Math.hypot(p[0] - b.c[m][0], p[1] - b.c[m][1]) ? j : m, 0); if (Math.hypot(p[0] - b.c[i][0], p[1] - b.c[i][1]) > n) return true;
    this.drag = { i, o: [b.c[i][0] - p[0], b.c[i][1] - p[1]] }; draw(); return true;
  },
  move(p) { if (this.drag) { this.cur.c[this.drag.i] = [p[0] + this.drag.o[0], p[1] + this.drag.o[1]]; this.drag.go = 1; draw(); } },
  up() { if (this.drag?.go) this.cur.plate = 0; this.drag = null; draw(); },
  back() { if (!this.cur?.k) return false; this.cur.k = A.P.k = 0; panel(); draw(); return true; },
  // Prepara o recorte só desta pessoa e o fundo sem ela.
  async plate(b) {
    const n = this.B.indexOf(b), w = this.auto.width, h = this.auto.height, all = el(w, h), g = all.getContext('2d', { willReadFrequently: true }); g.drawImage(this.auto, 0, 0);
    const im = g.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { d[i + 3] = d[i]; d[i] = d[i + 1] = d[i + 2] = 255; } g.putImageData(im, 0, 0);
    const me = el(w, h), m = me.getContext('2d'); m.drawImage(all, 0, 0);
    if (this.B.length > 1) { // separa de quem está encostado: cada ponto fica com o corpo mais próximo
      const s = 256 / Math.max(w, h), t = el(w * s, h * s), x = t.getContext('2d'), I = x.createImageData(t.width, t.height), q = this.B.map(o => BONES.map(([i, j]) => [o.p[i], o.p[j]]));
      for (let y = 0, i = 3; y < t.height; y++) for (let X = 0; X < t.width; X++, i += 4) { const px = (X + .5) / t.width * A.W, py = (y + .5) / t.height * A.H; let o = 0, z = 1e18; q.forEach((B, k) => { for (const [a, c] of B) { const e = segDist(px, py, a, c) / this.B[k].L; if (e < z) { z = e; o = k; } } }); I.data[i] = o === n ? 255 : 0; }
      x.putImageData(I, 0, 0); m.globalCompositeOperation = 'destination-in'; m.imageSmoothingQuality = 'high'; m.drawImage(t, 0, 0, w, h);
    }
    const draw2 = (c, fn, op = 'source-over') => { const x = c.getContext('2d'); x.save(); x.globalCompositeOperation = op; x.setTransform(c.width / A.W, 0, 0, c.height / A.H, 0, 0); x.lineCap = x.lineJoin = 'round'; x.fillStyle = x.strokeStyle = '#fff'; fn(x); x.restore(); };
    // Braço solto ao lado do corpo fica parado; braço apoiado no corpo acompanha.
    const loose = [], side = q => (q[0] - b.c[0][0]) * b.u[0] + (q[1] - b.c[0][1]) * b.u[1], arm = el(w, h);
    if (b.p) {
      const P = b.p, path = (x, q) => { x.beginPath(); q.forEach((k, i) => i ? x.lineTo(P[k][0], P[k][1]) : x.moveTo(P[k][0], P[k][1])); };
      if (id !== 'bust') for (const q of ARMS) { const e = side(P[q[1]]), r = side(P[q[2]]); if (e * r > 0 && Math.abs(e) > b.hw * 1.05 && Math.abs(r) > b.hw * 1.1) { const [, m, k] = q; loose.push({ q, z: Math.sign(e), s: [[P[q[0]], P[m]], [P[m], [P[k][0] + (P[k][0] - P[m][0]) * .4, P[k][1] + (P[k][1] - P[m][1]) * .4]]] }); } }
      draw2(all, x => { path(x, [11, 12, 24, 23]); if (P[23][2] > .4 && P[24][2] > .4) x.fill(); x.lineWidth = b.L * .1; for (const q of ARMS) if (P[q[2]][2] > .5) { path(x, q); x.stroke(); } });
      draw2(me, x => { path(x, [11, 12, 24, 23]); if (P[23][2] > .4 && P[24][2] > .4) x.fill(); x.lineWidth = b.L * .1; for (const q of ARMS) if (P[q[2]][2] > .5 && !loose.some(l => l.q === q)) { path(x, q); x.stroke(); } });
      if (loose.length) { // cada ponto fica com o que estiver mais perto: a borda do braço ou a do tronco
        const x = arm.getContext('2d'), I = x.createImageData(w, h), kx = A.W / w, ky = A.H / h, ra = b.L * .09;
        for (let y = 0, i = 3; y < h; y++) for (let X = 0; X < w; X++, i += 4) {
          const px = (X + .5) * kx, py = (y + .5) * ky, dx = px - b.c[0][0], dy = py - b.c[0][1], s = dx * b.u[0] + dy * b.u[1], t = (dx * b.d[0] + dy * b.d[1]) / (b.L * .7); if (t < -1) continue;
          for (const l of loose) { if (s * l.z < 0) continue; const q = Math.min(...l.s.map(g => segDist(px, py, g[0], g[1]))); if (q > ra * 2.2) continue; const edge = t < 0 ? b.hw + (Math.max(b.sw * .5, b.hw) - b.hw) * -t : b.hw; I.data[i] = Math.max(0, Math.min(1, (Math.abs(s) - edge - q + ra) / kx / 2 + .5)) * 255; }
        }
        x.putImageData(I, 0, 0); m.globalCompositeOperation = 'destination-out'; m.drawImage(arm, 0, 0); g.drawImage(arm, 0, 0);
      }
    }
    // Só a faixa perto do contorno pode ficar à mostra: é ela que o fundo novo precisa cobrir.
    const grow = (c, r) => { const o = el(w, h), x = o.getContext('2d'); x.drawImage(c, 0, 0); for (let i = 0; i < 12; i++) x.drawImage(c, Math.cos(i * Math.PI / 6) * r, Math.sin(i * Math.PI / 6) * r); return o; };
    const r0 = Math.max(2, Math.max(w, h) * .006), ring = grow(me, r0), q = ring.getContext('2d', { willReadFrequently: true }); q.globalCompositeOperation = 'destination-out'; q.drawImage(arm, 0, 0);
    const md = me.getContext('2d').getImageData(0, 0, w, h).data, D = new Float32Array(w * h), deep = (id !== 'bust' ? b.rx / 1.7 * .4 : b.rx * .3) * w / A.W + 3, G = q.getImageData(0, 0, w, h);
    for (let i = 0; i < D.length; i++) D[i] = md[i * 4 + 3] > 127 ? 1e6 : 0;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { if (x) D[i] = Math.min(D[i], D[i - 1] + 1); if (y) D[i] = Math.min(D[i], D[i - w] + 1, x ? D[i - w - 1] + 1.41 : 1e6, x < w - 1 ? D[i - w + 1] + 1.41 : 1e6); }
    for (let y = h - 1, i = D.length - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--, i--) { if (x < w - 1) D[i] = Math.min(D[i], D[i + 1] + 1); if (y < h - 1) D[i] = Math.min(D[i], D[i + w] + 1, x < w - 1 ? D[i + w + 1] + 1.41 : 1e6, x ? D[i + w - 1] + 1.41 : 1e6); if (D[i] > deep) G.data[i * 4 + 3] = 0; }
    q.putImageData(G, 0, 0);
    const big = c => { const o = el(A.W, A.H); o.getContext('2d').drawImage(c, 0, 0, A.W, A.H); return o; }, ea = id !== 'bust' ? b.rx / 1.7 * 1.25 + b.L * .45 : b.rx * 1.5 + b.L * .35, eb = b.ry * 1.5 + b.L * (id !== 'bust' ? .1 : .35), ex = Math.abs(b.u[0]) * ea + Math.abs(b.d[0]) * eb, ey = Math.abs(b.u[1]) * ea + Math.abs(b.d[1]) * eb, xs = b.c.map(c => c[0]), ys = b.c.map(c => c[1]), bg = copy(A.base);
    const ok = b.c.some(c => this.see(...c)) && await inpaint(bg.getContext('2d'), big(ring), { box: [Math.min(...xs) - ex, Math.min(...ys) - ey, Math.max(...xs) + ex, Math.max(...ys) + ey], ban: big(grow(all, r0)), res: 340 });
    if (!ok) { b.plate = -1; toast('Não consegui separar o fundo aqui. Usei o modo simples.'); return; }
    const k = el(w, h), x = k.getContext('2d'); x.fillRect(0, 0, w, h); x.drawImage(me, 0, 0); this.tx['m' + n] = GL.tex(k, this.tx['m' + n]); this.tx['p' + n] = GL.tex(bg, this.tx['p' + n]); b.plate = 1;
  },
  overlay(g) {
    for (const b of this.B) { const on = b === this.cur; for (const c of b.c) { const x = A.v.x + c[0] * A.v.s, y = A.v.y + c[1] * A.v.s;
      if (on && (this.drag || !b.k)) { g.save(); g.translate(x, y); g.rotate(Math.atan2(b.u[1], b.u[0])); g.beginPath(); const q = b.area / 100 * A.v.s; g.ellipse(0, 0, b.rx * q * (id !== 'bust' ? .6 : 1), b.ry * q, 0, 0, 7); g.setLineDash([6, 5]); g.lineWidth = 1.5; g.strokeStyle = '#fffc'; g.stroke(); g.restore(); }
      g.beginPath(); g.arc(x, y, on ? 8 : 11, 0, 7); g.fillStyle = on ? '#ff6f61' : '#171415cc'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); } }
  },
  render(p) {
    const c = this.cur; if (c) { c.k = p.k; c.area = p.area; }
    if (p.keep && c?.k && !c.plate && !this.drag && !work) busy('Protegendo o fundo', () => this.plate(c)).catch(e => { console.warn(e); c.plate = -1; }).then(() => draw());
    let cur = this.tx.t; const E = this.B.filter(b => b.k), old = []; if (!E.length) return void plain();
    for (const b of E) {
      const n = this.B.indexOf(b), f = new Float32Array(N * N * 2), o = GL.fbo(A.W, A.H); swell(f, b, id);
      if (p.keep && b.plate === 1) {
        const w = el(N, N), x = w.getContext('2d'), I = x.createImageData(N, N), lim = Math.max(A.W, A.H) / 1500; for (let i = 0; i < N * N; i++) { I.data[i * 4] = Math.min(1, Math.hypot(f[i * 2], f[i * 2 + 1]) / lim) * 255; I.data[i * 4 + 3] = 255; } x.putImageData(I, 0, 0);
        const wt = GL.tex(w), a = GL.fbo(A.W, A.H), l = GL.fbo(A.W, A.H); GL.pass('cut', { t: this.tx.t, m: this.tx['m' + n] }, {}, a); GL.mesh(a, f, N, l); GL.pass('body', { t: cur, c: this.tx['p' + n], l, w: wt }, {}, o); GL.free(wt, a, l);
      } else GL.mesh(cur, f, N, o);
      old.push(o); cur = o;
    }
    GL.pass('copy', { t: cur }, {}, out()); show(); GL.free(...old);
  },
});

/* ---------- efeitos de luz ---------- */
const LIGHTS = ['Vazamento', 'Raios', 'Bokeh', 'Prisma', 'Brilhos', 'Pôr do sol', 'Neve', 'Confete', 'Neon', 'Janela'];
function light(i, W, H) {
  const c = el(W, H), g = c.getContext('2d'), M = Math.max(W, H); let s = 7 + i * 31; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
  const glow = (x, y, r, col, a = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r), [R1, G1, B1] = rgb(col).map(v => v * 255 | 0); q.addColorStop(0, `rgba(${R1},${G1},${B1},${a})`); q.addColorStop(1, `rgba(${R1},${G1},${B1},0)`); g.fillStyle = q; g.fillRect(0, 0, W, H); };
  if (i === 0) { glow(0, H * .3, M * .55, '#ff5a2a', .9); glow(W, H * .85, M * .45, '#ff9a3c', .7); glow(W * .1, H, M * .3, '#ff2a5a', .5); }
  if (i === 1) { glow(W * .95, 0, M * .7, '#ffd9a0', .8); for (let n = 0; n < 9; n++) { const a = 1.75 + n * .14 + R() * .05, w = .02 + R() * .035, q = g.createRadialGradient(W, 0, 0, W, 0, M * 1.2); q.addColorStop(0, 'rgba(255,225,170,.5)'); q.addColorStop(1, 'rgba(255,225,170,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(W, 0); g.lineTo(W + Math.cos(a - w) * M * 1.3, Math.sin(a - w) * M * 1.3); g.lineTo(W + Math.cos(a + w) * M * 1.3, Math.sin(a + w) * M * 1.3); g.fill(); } }
  if (i === 2) for (let n = 0; n < 34; n++) { const x = R() * W, y = R() ** 1.6 * H, r = M * (.012 + R() * .045); g.fillStyle = ['#ffb36b', '#ffd9a0', '#ff8f70', '#fff0d0'][n % 4]; g.globalAlpha = .1 + R() * .3; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha += .12; g.strokeStyle = g.fillStyle; g.lineWidth = r * .08; g.stroke(); }
  if (i === 3) { g.translate(W * .5, H * .5); g.rotate(-.6); ['#ff2a2a', '#ff9a2a', '#f4ff3a', '#3aff6a', '#3a9aff', '#9a3aff'].forEach((k, n) => { const y = (n - 3) * M * .035, q = g.createLinearGradient(0, y - M * .04, 0, y + M * .04); q.addColorStop(0, k + '00'); q.addColorStop(.5, k + '70'); q.addColorStop(1, k + '00'); g.fillStyle = q; g.fillRect(-M, y - M * .04, M * 2, M * .08); }); }
  if (i === 4) for (let n = 0; n < 26; n++) { const x = R() * W, y = R() * H, r = M * (.008 + R() * .03); g.fillStyle = '#fff6da'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = k % 2 ? r * .1 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); const q = g.createRadialGradient(x, y, 0, x, y, r * .7); q.addColorStop(0, 'rgba(255,230,180,.7)'); q.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  if (i === 5) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#8a2f5a'); q.addColorStop(.5, '#a8491f'); q.addColorStop(1, '#2a1005'); g.fillStyle = q; g.fillRect(0, 0, W, H); glow(W * .8, H * .25, M * .4, '#ffb050', .7); }
  if (i === 6) for (let n = 0; n < 170; n++) { const x = R() * W, y = R() * H, r = M * (.0015 + R() ** 4 * .013), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.5, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  if (i === 7) for (let n = 0; n < 90; n++) { g.save(); g.translate(R() * W, R() * H); g.rotate(R() * 6); g.fillStyle = COLORS[2 + n % 5]; g.fillRect(0, 0, M * .014, M * .006 + R() * M * .006); g.restore(); }
  if (i === 8) { glow(0, H * .5, M * .6, '#ff2a8a', .75); glow(W, H * .4, M * .6, '#2a7aff', .75); }
  if (i === 9) { g.fillStyle = 'rgba(255,214,150,.42)'; g.translate(W * .5, H * .4); g.transform(1, .25, -.35, 1, 0, 0); for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) g.fillRect((a - 1) * W * .4 + W * .02, (b - 1.5) * H * .27, W * .36, H * .24); }
  return c;
}

/* ---------- texto, figurinhas, desenho ---------- */
const FONTS = [['Figtree', 'Moderna'], ['Playfair Display', 'Elegante'], ['Pacifico', 'Manuscrita'], ['Bebas Neue', 'Cartaz'], ['Caveat', 'Caneta']];
const star = (n, k) => g => { for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, r = i % 2 ? k : 1; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };
const STK = { 'Coração': g => { g.moveTo(0, .85); g.bezierCurveTo(-1.5, -.1, -.85, -1.15, 0, -.45); g.bezierCurveTo(.85, -1.15, 1.5, -.1, 0, .85); }, 'Estrela': star(5, .45), 'Brilho': star(4, .22), 'Sol': star(12, .7), 'Flor': g => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.moveTo(Math.cos(a) * .55 + .42, Math.sin(a) * .55); g.arc(Math.cos(a) * .55, Math.sin(a) * .55, .42, 0, 7); } }, 'Raio': g => { [[.15, -1], [-.6, .15], [-.05, .15], [-.2, 1], [.6, -.25], [.05, -.25]].forEach(p => g.lineTo(...p)); g.closePath(); }, 'Lua': g => { g.arc(0, 0, .9, .6, 5.2); g.quadraticCurveTo(-.35, 0, Math.cos(.6) * .9, Math.sin(.6) * .9); }, 'Coroa': g => { [[-.95, .6], [-.95, -.5], [-.45, .05], [0, -.75], [.45, .05], [.95, -.5], [.95, .6]].forEach(p => g.lineTo(...p)); g.closePath(); }, 'Balão': g => { g.ellipse(0, -.15, 1, .7, 0, .9, 1.5 + 5.6); g.lineTo(.75, .95); g.closePath(); }, 'Seta': g => { [[-1, -.2], [.2, -.2], [.2, -.65], [1, 0], [.2, .65], [.2, .2], [-1, .2]].forEach(p => g.lineTo(...p)); g.closePath(); } };
function drawItem(g, it) {
  const z = it.z * Math.min(A.W, A.H) / 100; g.save(); g.translate(it.x * A.W, it.y * A.H); g.rotate(it.rot * Math.PI / 180); g.globalAlpha = it.alpha / 100;
  if (it.tat && (it.img || it.tat !== 'Frase')) { drawTat(g, it, z); return g.restore(); } if (it.tat) g.globalCompositeOperation = 'multiply';
  if (it.shape) { const r = z * .5; g.scale(r, r); g.fillStyle = it.color; g.beginPath(); STK[it.shape](g); if (it.style === 'line') { g.strokeStyle = it.color; g.lineWidth = .12; g.lineJoin = 'round'; g.stroke(); } else g.fill(); it.bw = it.bh = r; } else {
    const L = (it.txt || ' ').split('|'), px = z * .45; g.font = `700 ${px}px "${it.font}", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = Math.max(...L.map(s => g.measureText(s).width)), lh = px * 1.15; it.bw = w / 2 + px * .3; it.bh = L.length * lh / 2 + px * .12;
    if (it.style === 'box') { g.fillStyle = it.color; g.beginPath(); g.roundRect ? g.roundRect(-it.bw, -it.bh, it.bw * 2, it.bh * 2, px * .25) : g.rect(-it.bw, -it.bh, it.bw * 2, it.bh * 2); g.fill(); const c = rgb(it.color); g.fillStyle = c[0] * .3 + c[1] * .59 + c[2] * .11 > .55 ? '#171415' : '#ffffff'; } else g.fillStyle = it.color;
    if (it.style === 'shadow') { g.shadowColor = '#000a'; g.shadowBlur = px * .18; g.shadowOffsetY = px * .05; }
    L.forEach((s, i) => { const y = (i - (L.length - 1) / 2) * lh; if (it.style === 'line') { const c = rgb(it.color); g.lineJoin = 'round'; g.lineWidth = px * .14; g.strokeStyle = c[0] + c[1] + c[2] > 1.5 ? '#171415' : '#ffffff'; g.strokeText(s, 0, y); } g.fillText(s, 0, y); });
  } g.restore();
}
const items = {
  face: false, init() { this.list = []; this.sel = -1; this.add(); },
  add(o) { this.list.push({ x: .5, y: .5, rot: 0, alpha: 100, ...this.proto, ...o }); this.sel = this.list.length - 1; A.P = this.list[this.sel]; },
  render() { const g = plain(); for (const i of this.list) drawItem(g, i); },
  down(p) { for (let n = this.list.length - 1; n >= 0; n--) { const i = this.list[n], dx = p[0] - i.x * A.W, dy = p[1] - i.y * A.H, a = -i.rot * Math.PI / 180, m = 14 / A.v.s; if (Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) < i.bw + m && Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) < i.bh + m) { this.sel = n; A.P = i; this.g = [dx, dy]; panel(); return; } } return false; },
  move(p) { A.P.x = (p[0] - this.g[0]) / A.W; A.P.y = (p[1] - this.g[1]) / A.H; draw(); },
  overlay(g) { const i = this.list[this.sel]; if (!i) return; const s = A.v.s; g.save(); g.translate(A.v.x + i.x * A.W * s, A.v.y + i.y * A.H * s); g.rotate(i.rot * Math.PI / 180); g.setLineDash([6, 5]); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(-i.bw * s - 6, -i.bh * s - 6, i.bw * 2 * s + 12, i.bh * 2 * s + 12); g.restore(); },
  back() { if (!this.list.length) return false; this.list.splice(this.sel, 1); this.sel = this.list.length - 1; A.P = this.list[this.sel] || { ...this.proto, none: 1 }; panel(); draw(); return true; },
};
const itemUI = T => [{ t: 'slider', k: 'z', label: 'Tamanho', min: 6, max: 160 }, { t: 'slider', k: 'rot', label: 'Girar', min: -180, max: 180 }, { t: 'btns', opts: [['Adicionar outro', () => { T.add(); panel(); draw(); }], ['Apagar este', () => T.back()]] }];
const plain = () => { const g = A.vx; g.globalCompositeOperation = 'copy'; g.drawImage(A.base, 0, 0); g.globalCompositeOperation = 'source-over'; return g; };

/* ---------- cortar ---------- */
const RATIO = [['0', 'Livre'], ['1', '1:1'], ['.8', '4:5'], ['.5625', '9:16'], ['1.7778', '16:9'], ['.75', '3:4'], ['1.3333', '4:3']];
const crop = {
  id: 'crop', name: 'Cortar', icon: 'crop', tab: 0, geo: true, def: { ratio: '0', angle: 0 },
  init() { this.turn(0, 1); },
  turn(q, first, flip) { const b = first ? A.base : this.wk, c = q ? el(b.height, b.width) : el(b.width, b.height), g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.rotate(q * Math.PI / 2); if (flip) g.scale(-1, 1); g.drawImage(b, -b.width / 2, -b.height / 2); this.wk = c; sizeView(c.width, c.height); this.reset(); draw(); },
  reset() { const r = +A.P.ratio; let w = A.W, h = A.H; if (r) { if (w / h > r) w = h * r; else h = w / r; } this.r = [(A.W - w) / 2, (A.H - h) / 2, w, h]; },
  panel: () => [{ t: 'btns', opts: [['Girar', () => crop.turn(1)], ['Espelhar', () => crop.turn(0, 0, 1)]] }, { t: 'chips', k: 'ratio', opts: RATIO, on: () => crop.reset() }, { t: 'slider', k: 'angle', label: 'Endireitar', min: -30, max: 30 }],
  render() { const g = A.vx, a = A.P.angle * Math.PI / 180, W = A.W, H = A.H, s = Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)) * Math.max(W / H, H / W); g.save(); g.globalCompositeOperation = 'copy'; g.translate(W / 2, H / 2); g.rotate(a); g.scale(s, s); g.drawImage(this.wk, -W / 2, -H / 2); g.restore(); },
  down(p) { const [x, y, w, h] = this.r, m = 30 / A.v.s, L = Math.abs(p[0] - x) < m, R = Math.abs(p[0] - x - w) < m, T = Math.abs(p[1] - y) < m, B = Math.abs(p[1] - y - h) < m; this.h = [L ? -1 : R ? 1 : 0, T ? -1 : B ? 1 : 0]; this.o = [p, ...this.r]; },
  move(p) {
    let [q, x, y, w, h] = this.o; const dx = p[0] - q[0], dy = p[1] - q[1], [a, b] = this.h, r = +A.P.ratio, mn = 40; if (!a && !b) { x = Math.min(A.W - w, Math.max(0, x + dx)); y = Math.min(A.H - h, Math.max(0, y + dy)); this.r = [x, y, w, h]; return; }
    let x1 = x + w, y1 = y + h; if (a < 0) x = Math.min(x1 - mn, Math.max(0, x + dx)); if (a > 0) x1 = Math.max(x + mn, Math.min(A.W, x1 + dx)); if (b < 0) y = Math.min(y1 - mn, Math.max(0, y + dy)); if (b > 0) y1 = Math.max(y + mn, Math.min(A.H, y1 + dy));
    if (r) { let nw = x1 - x, nh = y1 - y; if (!a) nw = nh * r; else nh = nw / r; const mw = a < 0 ? x1 : A.W - x, mh = b < 0 ? y1 : A.H - y, k = Math.min(1, mw / nw, mh / nh); nw *= k; nh *= k; if (a < 0) x = x1 - nw; else x1 = x + nw; if (b < 0) y = y1 - nh; else y1 = y + nh; } this.r = [x, y, x1 - x, y1 - y];
  },
  overlay(g, cw, ch) { const s = A.v.s, [a, b, c, d] = this.r, x = A.v.x + a * s, y = A.v.y + b * s, w = c * s, h = d * s; g.fillStyle = '#0009'; g.beginPath(); g.rect(0, 0, cw, ch); g.rect(x, y, w, h); g.fill('evenodd'); g.strokeStyle = '#fff8'; g.lineWidth = 1; for (let i = 1; i < 3; i++) { g.strokeRect(x + w * i / 3, y, 0, h); g.strokeRect(x, y + h * i / 3, w, 0); } g.strokeStyle = '#fff'; g.strokeRect(x, y, w, h); g.lineWidth = 4; g.beginPath(); for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const X = x + w * u, Y = y + h * v, i = u ? -20 : 20, j = v ? -20 : 20; g.moveTo(X + i, Y); g.lineTo(X, Y); g.lineTo(X, Y + j); } g.stroke(); },
  apply() { const [x, y, w, h] = this.r.map(Math.round), c = el(w, h); c.getContext('2d').drawImage(A.view, x, y, w, h, 0, 0, w, h); return c; },
};

/* ---------- lista ---------- */
const heal = (p, r) => { // copia textura do vizinho mais parecido e acerta a cor pela borda
  const g = A.bx, R = Math.max(3, Math.round(r)), n = R * 2 + 1, X = Math.round(p[0]) - R, Y = Math.round(p[1]) - R, D = g.getImageData(X, Y, n, n), d = D.data; let best = null, bs = 1e18; const ring = []; for (let a = 0; a < 32; a++) { const t = a * Math.PI / 16; ring.push(((R + Math.round(Math.sin(t) * R * .94)) * n + R + Math.round(Math.cos(t) * R * .94)) * 4); }
  for (const k of [2, 2.7, 3.5]) for (let a = 0; a < 14; a++) { const t = a * Math.PI / 7 + k, x = Math.round(X + Math.cos(t) * R * k), y = Math.round(Y + Math.sin(t) * R * k); if (x < 0 || y < 0 || x + n > A.W || y + n > A.H) continue; const s = g.getImageData(x, y, n, n).data, m = [0, 0, 0]; let e = 0, v = 0; for (const i of ring) for (let c = 0; c < 3; c++) m[c] += (d[i + c] - s[i + c]) / 32; for (const i of ring) for (let c = 0; c < 3; c++) e += (d[i + c] - s[i + c] - m[c]) ** 2 + Math.abs(m[c]) * 6; const q = ((R * n) + R) * 4; for (let j = 0; j < s.length; j += 44) v += Math.abs(s[j] - s[q]); e += v / s.length * 44 * 40; if (e < bs) { bs = e; best = { s, m }; } }
  if (!best) return false; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = Math.hypot(x - R, y - R) / R; if (q >= 1) continue; const a = q < .6 ? 1 : 1 - ((q - .6) / .4) ** 2 * (3 - 2 * (q - .6) / .4), i = (y * n + x) * 4; if (!d[i + 3]) continue; for (let c = 0; c < 3; c++) d[i + c] += (best.s[i + c] + best.m[c] - d[i + c]) * a; } g.putImageData(D, X, Y); return true;
};
const strokes = { init() { this.paint = []; }, down(p) { this.paint.push({ p: [p], r: brushR(), c: A.P.color, m: A.P.kind }); draw(); }, move(p) { this.paint.at(-1).p.push(p); draw(); }, back() { if (!this.paint.length) return false; this.paint.pop(); draw(); return true; } };
const lineOf = (g, s) => { g.lineWidth = s.r; g.lineCap = g.lineJoin = 'round'; g.beginPath(); s.p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); if (s.p.length < 2) g.lineTo(s.p[0][0] + .1, s.p[0][1]); g.stroke(); };
const faceSliders = (id, name, icon, ks) => ({
  id, name, icon, tab: 1, face: true, def: { mode: 'auto', size: 35, param: ks[0][0], ...Object.fromEntries(ks.map((k, i) => [k[0], i ? 0 : 45])) }, brush: p => p.mode !== 'auto',
  init() { this.paint = []; this.remake(); }, remake() { skinTex.call(null, this.tx); skinMask(this.tx, this.paint); draw(); }, refaces() { this.remake(); },
  down(p) { if (A.P.mode === 'auto') return false; this.paint.push({ add: A.P.mode === 'add', r: brushR(), p: [p] }); this.upd(); }, move(p) { this.paint.at(-1).p.push(p); this.upd(); }, upd() { skinMask(this.tx, this.paint); draw(); }, back() { if (!this.paint.length) return false; this.paint.pop(); this.upd(); return true; },
  panel: p => id === 'skin' ? [MODE, ...brushy(p), { t: 'params', list: ks }] : [{ t: 'params', list: ks }],
  render() { GL.pass('skin', this.tx, pc(A.P), out()); show(); },
});
const TABS = ['Editar', 'Embelezar', 'Filtros', 'Luz'];
const TOOLS = [
  { id: 'smart', name: 'Inteligente', icon: 'spark', tab: 1, face: true, def: { look: 0, k: 75 }, init() { this.av = autoVals(); this.refaces(); }, refaces() { skinTex(this.tx); skinMask(this.tx); mkMask(this.tx); adjTex(this.tx); draw(); }, panel: () => [{ t: 'chips', k: 'look', opts: SMART.map((s, i) => [i, s[0]]) }, { t: 'slider', k: 'k', label: 'Intensidade', min: 0, max: 100 }],
    render() { const [, s, a0, m] = SMART[A.P.look], a = a0 || this.av, k = A.P.k / 100, sc = o => Object.fromEntries(Object.entries(o).map(([x, v]) => [x, typeof v === 'number' ? v * k : v])); const f = GL.fbo(A.W, A.H), h = GL.fbo(A.W, A.H); GL.pass('skin', this.tx, pc(sc(s)), f); GL.pass('makeup', { ...this.tx, t: f }, mkU({ ...MK0, ...sc(m) }), h); adjust({ t: h, B: this.tx.B }, a, k); show(); GL.free(f, h); } },
  faceSliders('skin', 'Pele', 'smooth', SKIN),
  { id: 'heal', name: 'Manchas', icon: 'heal', tab: 1, live: true, brush: () => true, def: { size: 14 }, panel: () => [{ t: 'note', s: 'Toque em cima de espinhas e manchas. Aproxime com dois dedos.' }, SIZE], render: plain, down(p) { snap(); if (!heal(p, brushR())) toast('Muito perto da borda da foto'); draw(); } },
  faceSliders('teeth', 'Dentes', 'tooth', [['teeth', 'Clarear dentes', 'tooth', 0]]),
  faceSliders('eyes', 'Olhos', 'eye', [['eyes', 'Realçar olhos', 'eye', 0], ['dark', 'Olheiras', 'bag', 0]]),
  { id: 'viral', name: 'Make viral', icon: 'heartface', tab: 1, face: true, geo: true, def: { look: 0, k: 75, sk: 80, sh: 30 }, init() { this.refaces(); }, refaces() { skinTex(this.tx); skinMask(this.tx); mkMask(this.tx); adjTex(this.tx); draw(); },
    panel: () => [{ t: 'chips', k: 'look', opts: VIRAL.map((v, i) => [i, v[0]]) }, { t: 'slider', k: 'k', label: 'Maquiagem', min: 0, max: 100 }, { t: 'slider', k: 'sk', label: 'Pele', min: 0, max: 100 }, { t: 'slider', k: 'sh', label: 'Formato', min: 0, max: 100 }],
    render(p) { const [, s, m, a, h] = VIRAL[p.look], F = [0, 0, 0].map(() => GL.fbo(A.W, A.H)); GL.pass('skin', this.tx, pc(scale(s, p.sk / 100)), F[0]); GL.pass('makeup', { ...this.tx, t: F[0] }, mkU({ ...MK0, ...scale(m, p.k / 100) }), F[1]); adjust({ t: F[1], B: this.tx.B }, a, p.k / 100, F[2]); const f = new Float32Array(N * N * 2); for (const o of Face.shapeOps(A.faces, pc(scale(h, p.sh / 100)))) bend(f, o); GL.mesh(F[2], f, N, out()); show(); GL.free(...F); } },
  { id: 'arms', name: 'Braços', icon: 'arm', tab: 1, geo: true, brush: p => p.mode === 'draw', def: { mode: 'pick', k: 40, width: 50, size: 40 },
    async init() { this.L = []; try { this.L = await busy('Procurando os braços', () => Face.arms(A.base)); } catch (e) { console.warn(e); } const one = new Set(this.L.map(l => l.who)).size === 1; for (const l of this.L) l.on = one; if (!this.L.length) { A.P.mode = 'draw'; toast('Não achei os braços. Passe o dedo por cima de cada um.'); } else if (!one) toast('Toque nas linhas dos braços que quer afinar'); },
    panel: p => [{ t: 'chips', k: 'mode', opts: [['pick', 'Escolher braço'], ['draw', 'Marcar com o dedo']] }, { t: 'slider', k: 'k', label: 'Afinar', min: 0, max: 100 }, p.mode === 'draw' ? SIZE : { t: 'slider', k: 'width', label: 'Área', min: 20, max: 100 }],
    down(p) { if (A.P.mode === 'draw') { this.L.push({ p: [p], r: brushR(), on: true, man: true }); return; } let b = null, bd = 26 / A.v.s; for (const l of this.L) for (let i = 1; i < l.p.length; i++) { const [a, c] = [l.p[i - 1], l.p[i]], u = c[0] - a[0], v = c[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u + (p[1] - a[1]) * v) / (u * u + v * v || 1))), d = Math.hypot(p[0] - a[0] - u * t, p[1] - a[1] - v * t); if (d < bd) { bd = d; b = l; } } if (!b) return false; b.on = !b.on; draw(); },
    move(p) { if (A.P.mode !== 'draw') return; const l = this.L.at(-1), q = l.p.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > l.r * .3) { l.p.push(p); draw(); } },
    back() { const i = this.L.findLastIndex ? this.L.findLastIndex(l => l.man) : this.L.map(l => !!l.man).lastIndexOf(true); if (i < 0) return false; this.L.splice(i, 1); draw(); return true; },
    overlay(g) { g.lineCap = g.lineJoin = 'round'; for (const l of this.L) { const q = l.p.map(p => [A.v.x + p[0] * A.v.s, A.v.y + p[1] * A.v.s]); for (const [w, c] of [[5, '#0008'], [2.5, l.on ? '#ff6f61' : '#fff']]) { g.beginPath(); q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } for (const p of [q[0], q.at(-1)]) { g.beginPath(); g.arc(p[0], p[1], 5, 0, 7); g.fillStyle = l.on ? '#ff6f61' : '#fff'; g.fill(); } } },
    render(p) { const f = new Float32Array(N * N * 2); for (const l of this.L) if (l.on) pinch(f, l.man ? l : { p: l.p, r: l.r * p.width / 50 }, p.k / 100 * .6); GL.mesh(this.tx.t, f, N, out()); show(); } },
  bodyTool('belly', 'Barriga', 'belly'),
  bodyTool('bust', 'Busto', 'bust'),
  { id: 'makeup', name: 'Maquiagem', icon: 'lipstick', tab: 1, face: true, def: { ...MK0, ...LOOKS[2][1], look: 2, part: 'look' }, init() { mkMask(this.tx); }, refaces() { mkMask(this.tx); draw(); },
    panel(p) { const m = MK[p.part]; return [{ t: 'chips', k: 'part', opts: [['look', 'Looks'], ...Object.entries(MK).map(([k, v]) => [k, v[0]])] }, ...(m ? [...(m[1] ? [{ t: 'sw', k: m[2], opts: m[1], on: () => { if (!p[p.part]) p[p.part] = 50; } }] : []), { t: 'slider', k: p.part, label: 'Intensidade', min: 0, max: 100 }, ...(p.part === 'lip' ? [{ t: 'slider', k: 'gloss', label: 'Gloss', min: 0, max: 100 }] : [])] : [{ t: 'chips', k: 'look', opts: LOOKS.map((l, i) => [i, l[0]]), on: () => Object.assign(p, MK0, { gloss: 15 }, LOOKS[p.look][1]) }])]; },
    render() { GL.pass('makeup', this.tx, mkU(A.P), out()); show(); } },
  { id: 'shape', name: 'Rosto', icon: 'face', tab: 1, face: true, geo: true, def: { param: 'slim', ...Object.fromEntries(SHAPE.map(s => [s[0], 0])) }, refaces: () => draw(), panel: () => [{ t: 'params', list: SHAPE }],
    render() { const f = new Float32Array(N * N * 2), v = pc(A.P); for (const o of Face.shapeOps(A.faces, v)) bend(f, o); GL.mesh(this.tx.t, f, N, out()); show(); } },
  { id: 'liquify', name: 'Remodelar', icon: 'push', tab: 1, geo: true, brush: () => true, def: { mode: 'push', size: 55, force: 50 }, init() { this.f = new Float32Array(N * N * 2); this.h = []; }, panel: () => [{ t: 'chips', k: 'mode', opts: [['push', 'Empurrar'], ['grow', 'Aumentar'], ['shrink', 'Diminuir'], ['back', 'Restaurar']] }, SIZE, { t: 'slider', k: 'force', label: 'Força', min: 5, max: 100 }],
    down(p) { this.h.push(this.f.slice()); if (this.h.length > 15) this.h.shift(); this.l = p; if (A.P.mode !== 'push') this.go(p); }, move(p) { this.go(p); this.l = p; }, go(p) { const k = A.P.force / 100, r = brushR() * 1.4, m = A.P.mode; bend(this.f, m === 'push' ? { c: this.l, r, d: [(p[0] - this.l[0]) * (.3 + k * .7), (p[1] - this.l[1]) * (.3 + k * .7)], live: 1 } : m === 'back' ? { c: p, r, back: 1 } : { c: p, r, z: (m === 'grow' ? 1 : -1) * k * .07, live: 1 }); draw(); },
    back() { if (!this.h.length) return false; this.f = this.h.pop(); draw(); return true; }, render() { GL.mesh(this.tx.t, this.f, N, out()); show(); } },
  { id: 'hair', name: 'Cabelo', icon: 'hair', tab: 1, brush: p => p.mode !== 'auto', def: { mode: 'auto', size: 40, color: '#8a4a2c', k: 65, shine: 20 }, async init() { await segMask(this, 'hair'); }, remake() { remask(this); draw(); }, panel: p => [MODE, ...brushy(p), ...(p.mode === 'auto' ? [{ t: 'sw', k: 'color', opts: ['#1d1716', '#4a2c20', '#8a4a2c', '#b98a55', '#dcc08c', '#9c2a22', '#b8452f', '#d9698f', '#6d4a9c', '#2f6fa8', '#9a9a9f'] }, { t: 'slider', k: 'k', label: 'Intensidade', min: 0, max: 100 }, { t: 'slider', k: 'shine', label: 'Brilho', min: 0, max: 100 }] : [])],
    render() { GL.pass('hair', this.tx, { col: rgb(A.P.color), k: A.P.k / 100, shine: A.P.shine / 100 }, out()); show(); }, ...maskBrush },
  { id: 'tall', name: 'Alongar', icon: 'tall', tab: 1, geo: true, def: { a: 50, b: 90, k: 6 }, panel: () => [{ t: 'note', s: 'Estica só a faixa entre as linhas. Deixe os rostos fora dela.' }, { t: 'slider', k: 'a', label: 'Início', min: 0, max: 100 }, { t: 'slider', k: 'b', label: 'Fim', min: 0, max: 100 }, { t: 'slider', k: 'k', label: 'Esticar', min: -20, max: 30 }],
    render() { const a = Math.min(A.P.a, A.P.b) / 100, b = Math.max(A.P.a, A.P.b, a * 100 + 1) / 100, H = A.base.height, W = A.base.width, e = (b - a) * A.P.k / 100, h = Math.round(H * (1 + e)); if (h !== A.H) sizeView(W, h, 1); const g = A.vx; g.clearRect(0, 0, W, h); const y1 = Math.round(a * H), y2 = Math.round(b * H), t = h - (H - y2); g.globalCompositeOperation = 'source-over'; if (y1) g.drawImage(A.base, 0, 0, W, y1, 0, 0, W, y1); g.drawImage(A.base, 0, y1, W, y2 - y1, 0, y1, W, t - y1); if (y2 < H) g.drawImage(A.base, 0, y2, W, H - y2, 0, t, W, H - y2); this.L = [y1, t]; }, overlay(g) { g.strokeStyle = '#ff6f61'; g.lineWidth = 2; g.setLineDash([8, 6]); for (const y of this.L || []) { g.beginPath(); g.moveTo(A.v.x, A.v.y + y * A.v.s); g.lineTo(A.v.x + A.W * A.v.s, A.v.y + y * A.v.s); g.stroke(); } } },

  crop,
  { id: 'adjust', name: 'Ajustar', icon: 'sliders', tab: 0, def: { param: 'exposure', ...Object.fromEntries(ADJ.map(a => [a[0], 0])) }, panel: () => [{ t: 'btns', opts: [['Automático', () => { auto(); panel(); draw(); }]] }, { t: 'params', list: ADJ }], render() { if (needs(A.P)) adjTex(this.tx); adjust(this.tx, A.P, 1); show(); } },
  { id: 'erase', name: 'Borracha', icon: 'eraser', tab: 0, live: true, brush: () => true, def: { size: 30 }, init() { this.s = null; }, panel: () => [{ t: 'note', s: 'Pinte o que quer tirar da foto e solte o dedo.' }, SIZE], render: plain, down(p) { this.s = { p: [p], r: brushR() * 1.6 }; }, move(p) { this.s.p.push(p); }, overlay(g) { if (!this.s) return; g.save(); g.translate(A.v.x, A.v.y); g.scale(A.v.s, A.v.s); g.strokeStyle = '#ff6f6199'; lineOf(g, this.s); g.restore(); },
    async up() { const s = this.s; if (!s) return; const m = el(A.W, A.H), g = m.getContext('2d'); g.shadowBlur = s.r * .12; g.shadowColor = g.strokeStyle = '#000'; lineOf(g, s); await busy('Apagando', async () => { snap(); await inpaint(A.bx, m); }).catch(e => { console.warn(e); toast('Não deu certo. Tente uma área menor.'); }); this.s = null; draw(); } },
  { id: 'bg', name: 'Fundo', icon: 'person', tab: 0, brush: p => p.mode !== 'auto', def: { mode: 'auto', size: 40, kind: 'blur', k: 45, color: '#f4a6c0', grad: 0 }, async init() { this.key = this.img = null; await segMask(this, 'person'); }, remake() { remask(this); this.key = null; draw(); },
    panel: p => [MODE, ...brushy(p), ...(p.mode === 'auto' ? [{ t: 'chips', k: 'kind', opts: [['blur', 'Desfocar'], ['color', 'Cor'], ['grad', 'Degradê'], ['photo', 'Outra foto'], ['none', 'Transparente']], on: () => { if (p.kind === 'photo') document.getElementById('bgfile').click(); } }, ...(p.kind === 'blur' ? [{ t: 'slider', k: 'k', label: 'Desfoque', min: 0, max: 100 }] : p.kind === 'color' ? [{ t: 'sw', k: 'color', opts: COLORS }] : p.kind === 'grad' ? [{ t: 'sw', k: 'grad', opts: GRADS.map((g, i) => [i, `linear-gradient(${g})`]) }] : [])] : [])],
    render() { const P = A.P, k = [P.kind, P.k, P.color, P.grad, this.img?.width].join(); if (k !== this.key) { GL.free(this.tx.g); this.key = k; if (P.kind === 'blur') { const h = GL.fbo(A.W, A.H); GL.pass('hold', this.tx, {}, h); const r = Math.max(1, P.k / 100 * Math.max(A.W, A.H) * .045), f = GL.blur(h, r); this.tx.g = GL.blur(f, r * .6); GL.free(h, f); } else { const c = el(A.W, A.H), g = c.getContext('2d'); if (P.kind === 'photo' && this.img) { const i = this.img, s = Math.max(A.W / i.width, A.H / i.height); g.drawImage(i, (A.W - i.width * s) / 2, (A.H - i.height * s) / 2, i.width * s, i.height * s); } else { let f = P.color; if (P.kind === 'grad') { f = g.createLinearGradient(0, 0, 0, A.H); GRADS[P.grad].forEach((x, i) => f.addColorStop(i, x)); } g.fillStyle = f; g.fillRect(0, 0, A.W, A.H); } this.tx.g = GL.tex(c); } } GL.pass('bg', this.tx, { mode: P.kind === 'blur' ? 0 : P.kind === 'none' ? 2 : 1 }, out()); show(); }, ...maskBrush },
  { id: 'text', name: 'Texto', icon: 'text', tab: 0, ...items, proto: { txt: 'Seu texto', font: 'Figtree', color: '#ffffff', style: 'shadow', z: 26 }, panel(p) { return [{ t: 'text', k: 'txt', label: 'Texto (use | para quebrar linha)' }, { t: 'chips', k: 'font', opts: FONTS, on: () => document.fonts.load(`700 40px "${A.P.font}"`).then(draw, () => {}) }, { t: 'chips', k: 'style', opts: [['shadow', 'Sombra'], ['line', 'Contorno'], ['box', 'Etiqueta'], ['flat', 'Simples']] }, { t: 'sw', k: 'color', opts: COLORS }, ...itemUI(this)]; } },
  { id: 'stick', name: 'Figurinhas', icon: 'star', tab: 0, ...items, proto: { shape: 'Coração', color: '#ff6f61', style: 'fill', z: 30 }, panel(p) { return [{ t: 'chips', k: 'shape', opts: Object.keys(STK).map(k => [k, k]) }, { t: 'sw', k: 'color', opts: COLORS }, { t: 'chips', k: 'style', opts: [['fill', 'Cheia'], ['line', 'Contorno']] }, ...itemUI(this)]; } },
  { id: 'draw', name: 'Desenhar', icon: 'pen', tab: 0, ...strokes, brush: () => true, def: { kind: 'pen', color: '#ff6f61', size: 14 }, panel: () => [{ t: 'chips', k: 'kind', opts: [['pen', 'Caneta'], ['mark', 'Marca-texto'], ['neon', 'Neon']] }, { t: 'sw', k: 'color', opts: COLORS }, SIZE], render() { const g = plain(); for (const s of this.paint) { g.save(); g.strokeStyle = s.c; if (s.m === 'mark') { g.globalAlpha = .45; g.globalCompositeOperation = 'multiply'; } if (s.m === 'neon') { g.shadowColor = s.c; g.shadowBlur = s.r * 1.6; lineOf(g, s); g.strokeStyle = '#fff'; g.shadowBlur = 0; lineOf(g, { ...s, r: s.r * .4 }); } else lineOf(g, s); g.restore(); } } },
  { id: 'mosaic', name: 'Mosaico', icon: 'grid', tab: 0, ...strokes, brush: () => true, def: { kind: 'px', size: 40 }, init() { this.paint = []; const s = 30 / Math.max(A.W, A.H), a = el(Math.max(2, A.W * s * 1.6), Math.max(2, A.H * s * 1.6)); a.getContext('2d').drawImage(A.base, 0, 0, a.width, a.height); this.px = a; }, panel: () => [{ t: 'note', s: 'Pinte para esconder rostos, placas e documentos.' }, { t: 'chips', k: 'kind', opts: [['px', 'Quadradinhos'], ['bl', 'Borrão']] }, SIZE], render() { const g = plain(); for (const k of ['px', 'bl']) { const L = this.paint.filter(s => s.m === k); if (!L.length) continue; const c = el(A.W, A.H), x = c.getContext('2d'); for (const s of L) lineOf(x, { ...s, r: s.r * 1.6 }); x.globalCompositeOperation = 'source-in'; x.imageSmoothingEnabled = k === 'bl'; x.drawImage(this.px, 0, 0, A.W, A.H); g.drawImage(c, 0, 0); } } },
  { id: 'frame', name: 'Moldura', icon: 'frame', tab: 0, geo: true, def: { kind: 'even', color: '#ffffff', k: 25 }, panel: () => [{ t: 'chips', k: 'kind', opts: [['even', 'Lisa'], ['pola', 'Polaroid'], ['sq', 'Quadrada'], ['story', 'Story 9:16']] }, { t: 'sw', k: 'color', opts: COLORS }, { t: 'slider', k: 'k', label: 'Largura', min: 0, max: 100 }], render() { const w = A.base.width, h = A.base.height, b = A.P.k / 100 * Math.min(w, h) * .3, t = A.P.kind; let W = w + b * 2, H = h + b * 2; if (t === 'pola') H += b * 2.2; if (t === 'sq') W = H = Math.max(W, H); if (t === 'story') { if (W / H > 9 / 16) H = W * 16 / 9; else W = H * 9 / 16; } W = Math.round(W); H = Math.round(H); if (W !== A.W || H !== A.H) sizeView(W, H, 1); const g = A.vx; g.globalCompositeOperation = 'source-over'; g.fillStyle = A.P.color; g.fillRect(0, 0, W, H); g.drawImage(A.base, (W - w) / 2, t === 'pola' ? b : (H - h) / 2); } },
];
const FILTER = { id: 'filter', name: 'Filtros', tab: 2, def: { f: 0, k: 80 }, panel: p => [{ t: 'thumbs', k: 'f', opts: FILTERS.map(f => f[0]), make: i => FILTER.thumb(i) }, ...(p.f ? [{ t: 'slider', k: 'k', label: 'Intensidade', min: 0, max: 100 }] : [])], thumb(i) { const s = Math.max(140 / A.base.width, 168 / A.base.height), o = { w: Math.round(A.base.width * s), h: Math.round(A.base.height * s) }; adjust(adjTex(this.tx), FILTERS[i][1], .9, o); const c = el(o.w, o.h); c.getContext('2d').drawImage(GL.cv, 0, 0); return c; }, render() { adjust(adjTex(this.tx), FILTERS[A.P.f][1], A.P.k / 100); show(); } };
const LIGHT = { id: 'light', name: 'Efeitos de luz', tab: 3, def: { f: -1, k: 75 }, init() { this.c = null; }, panel: p => [{ t: 'thumbs', k: 'f', opts: ['Nenhum', ...LIGHTS], off: -1, make: i => LIGHT.over(el(140, 168), i - 1) }, ...(p.f >= 0 ? [{ t: 'slider', k: 'k', label: 'Intensidade', min: 0, max: 100 }] : [])], over(c, i) { const g = c.getContext('2d'), s = Math.max(c.width / A.base.width, c.height / A.base.height), w = A.base.width * s, h = A.base.height * s; g.drawImage(A.base, (c.width - w) / 2, (c.height - h) / 2, w, h); if (i >= 0) { g.globalCompositeOperation = 'screen'; g.drawImage(light(i, c.width, c.height), 0, 0); } return c; }, render() { const g = plain(); if (A.P.f < 0) return; if (this.c?.f !== A.P.f) { const s = Math.min(1, 1400 / Math.max(A.W, A.H)); this.c = light(A.P.f, A.W * s, A.H * s); this.c.f = A.P.f; } g.globalCompositeOperation = 'screen'; g.globalAlpha = A.P.k / 100; g.drawImage(this.c, 0, 0, A.W, A.H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } };
const auto = () => Object.assign(A.P, autoVals());
function autoVals() { const c = el(64, 64), x = c.getContext('2d'); x.drawImage(A.base, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data, l = []; let r = 0, b = 0; for (let i = 0; i < d.length; i += 4) { l.push(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11); r += d[i]; b += d[i + 2]; } l.sort((a, b) => a - b); const med = l[2048] / 255, lo = l[80] / 255, hi = l[4015] / 255, q = v => Math.round(Math.max(-40, Math.min(40, v))); return ({ bright: Math.max(-5, q((.47 - med) * 90)), contrast: q((.86 - (hi - lo)) * 70), shadow: q((.12 - lo) * 90 + 6), vib: 14, clarity: 10, temp: q((b - r) / 4096 * .18) }); }
