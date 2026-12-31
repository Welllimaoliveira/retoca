// Detecção de rosto, pessoa e cabelo (MediaPipe) no próprio aparelho, e as máscaras feitas a partir dos pontos do rosto.
const Face = (() => {
  let lib, landmarker, poser; const segs = {}, at = p => new URL(p, document.baseURI).href;
  async function boot() {
    if (!lib) lib = import(at('vendor/vision_bundle.mjs')).catch(e => { lib = null; throw e; });
    const V = await lib;
    return [V, { wasmLoaderPath: at('vendor/vision_wasm_internal.js'), wasmBinaryPath: at('vendor/vision_wasm_internal.wasm') }];
  }
  const model = async p => { const r = await fetch(at(p)); if (!r.ok) throw Error(p + ' ' + r.status); return new Uint8Array(await r.arrayBuffer()); };
  async function detect(cv) {
    if (!landmarker) { const [V, fs] = await boot(); landmarker = await V.FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetBuffer: await model('models/face_landmarker.task'), delegate: 'CPU' }, numFaces: 10, runningMode: 'IMAGE' }); }
    const W = cv.width, H = cv.height, out = [], t = document.createElement('canvas'), x = t.getContext('2d');
    const run = (X, Y, w, h) => {
      const s = Math.min(1, 1024 / Math.max(w, h)); t.width = Math.round(w * s); t.height = Math.round(h * s); x.drawImage(cv, X, Y, w, h, 0, 0, t.width, t.height);
      for (const f of landmarker.detect(t).faceLandmarks) {
        const p = f.map(q => [X + q.x * w, Y + q.y * h]), xs = p.map(q => q[0]), ys = p.map(q => q[1]);
        const a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), m = w * .01;
        if ((a < X + m && X > 0) || (b > X + w - m && X + w < W) || (c < Y + m && Y > 0) || (d > Y + h - m && Y + h < H)) continue;
        const F = { p, w: Math.max(b - a, (d - c) * .7), cx: (a + b) / 2, cy: (c + d) / 2, on: true };
        if (!out.some(o => Math.hypot(o.cx - F.cx, o.cy - F.cy) < Math.max(o.w, F.w) * .55)) out.push(F);
      }
    };
    run(0, 0, W, H);
    // Em fotos de grupo os rostos são pequenos: procura de novo em recortes ampliados.
    if (!out.some(f => f.w > W * .3)) {
      const S = Math.min(W, H) * .55, nx = Math.ceil((W - S) / (S * .6)) + 1, ny = Math.ceil((H - S) / (S * .6)) + 1;
      for (let j = 0; j < ny; j++) { for (let i = 0; i < nx; i++) run(nx > 1 ? (W - S) * i / (nx - 1) : 0, ny > 1 ? (H - S) * j / (ny - 1) : 0, S, S); await new Promise(r => setTimeout(r)); }
    }
    return out;
  }
  async function pose(cv) {
    if (!poser) { const [V, fs] = await boot(); poser = await V.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetBuffer: await model('models/pose_landmarker_lite.task'), delegate: 'CPU' }, numPoses: 6, runningMode: 'IMAGE' }); }
    const s = Math.min(1, 1024 / Math.max(cv.width, cv.height)), t = document.createElement('canvas'); t.width = Math.round(cv.width * s); t.height = Math.round(cv.height * s); t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height);
    const r = poser.detect(t), L = r.landmarks.map(p => p.map(o => ({ x: o.x, y: o.y, visibility: o.visibility }))); r.close?.(); return L;
  }
  // Braços de cada pessoa: ombro, cotovelo e pulso.
  async function arms(cv) {
    const out = [];
    (await pose(cv)).forEach((p, who) => { for (const ix of [[11, 13, 15], [12, 14, 16]]) { const q = ix.map(i => p[i]); if (q[0].visibility < .5 || q[1].visibility < .5) continue; const l = q.filter((o, i) => i < 2 || o.visibility > .4).map(o => [o.x * cv.width, o.y * cv.height]), len = Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]); if (len > cv.width * .02) out.push({ who, p: l, r: len * .27 }); } });
    return out;
  }
  // Corpo de cada pessoa: pontos em pixels (x, y, visibilidade), só de quem tem os ombros à vista.
  const bodies = async cv => (await pose(cv)).filter(p => p[11].visibility > .5 && p[12].visibility > .5).map(p => p.map(o => [o.x * cv.width, o.y * cv.height, o.visibility]));
  // Devolve um canvas cinza (pessoa ou cabelo em branco).
  async function segment(cv, kind) {
    if (!segs[kind]) { const [V, fs] = await boot(); segs[kind] = await V.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetBuffer: await model(`models/${kind === 'hair' ? 'hair' : 'selfie'}_segmenter.tflite`), delegate: 'CPU' }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false }); }
    const s = Math.min(1, 768 / Math.max(cv.width, cv.height)), t = document.createElement('canvas'); t.width = Math.round(cv.width * s); t.height = Math.round(cv.height * s);
    const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(cv, 0, 0, t.width, t.height);
    const r = segs[kind].segment(t), m = r.confidenceMasks[r.confidenceMasks.length - 1], a = m.getAsFloat32Array(), o = document.createElement('canvas'); o.width = m.width; o.height = m.height;
    const im = new ImageData(m.width, m.height); for (let i = 0; i < a.length; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = a[i] * 255; im.data[i * 4 + 3] = 255; }
    o.getContext('2d').putImageData(im, 0, 0); r.close(); return o;
  }
  const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
  const LIPS = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146], MOUTH = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
  const EYE = [[33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7], [263, 466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249]];
  const BROW = [[70, 63, 105, 66, 107, 55, 65, 52, 53, 46], [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]];
  const BAG = [[31, 228, 229, 230, 231, 232, 233, 244], [261, 448, 449, 450, 451, 452, 453, 464]], LID = [[113, 225, 224, 223, 222, 221], [342, 445, 444, 443, 442, 441]];
  const IRIS = [468, 473];
  function painter(W, H) {
    const k = Math.min(1, 1600 / Math.max(W, H)), c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k);
    const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.lineJoin = x.lineCap = 'round'; const OFF = 9000;
    // A sombra deslocada dá a borda suave em qualquer navegador (o Safari antigo não tem ctx.filter).
    const soft = (col, f, draw, op = 'lighter', a = 1) => { x.save(); x.globalCompositeOperation = op; x.globalAlpha = a; x.shadowColor = x.fillStyle = x.strokeStyle = col; x.shadowBlur = f * k * 2; x.shadowOffsetX = OFF; x.translate(-OFF, 0); x.scale(k, k); x.beginPath(); draw(x); x.restore(); };
    const path = (pts, g, close = true) => { pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); close && g.closePath(); };
    return {
      c, x, k, soft,
      poly: (pts, col, f, op, a) => soft(col, f, g => { path(pts, g); g.fill(); }, op, a),
      line: (pts, col, f, w, a) => soft(col, f, g => { path(pts, g, false); g.lineWidth = w; g.stroke(); }, 'lighter', a),
      oval: (q, rx, ry, rot, col, f, a) => soft(col, f, g => { g.ellipse(q[0], q[1], rx, ry, rot, 0, 7); g.fill(); }, 'lighter', a),
    };
  }
  const geo = f => { const p = f.p, a = p[234], b = p[454], w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = Math.hypot(p[152][0] - p[10][0], p[152][1] - p[10][1]), dn = [(p[152][0] - p[10][0]) / h, (p[152][1] - p[10][1]) / h]; return { p, w: Math.max(w, h * .55), h, dn, ac: [dn[1], -dn[0]], rot: Math.atan2(-dn[0], dn[1]) }; };
  const pick = (p, ix) => ix.map(i => p[i]), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], add = (q, u, s) => [q[0] + u[0] * s, q[1] + u[1] * s];
  function skinMasks(faces, W, H) {
    const A = painter(W, H), B = painter(W, H), fs = faces.filter(f => f.on).map(geo);
    for (const { p, w } of fs) {
      A.poly(pick(p, OVAL), '#f00', w * .035);
      for (const e of [...EYE, ...BROW]) A.poly(pick(p, e), '#000', w * .014, 'source-over');
      A.poly(pick(p, LIPS), '#000', w * .014, 'source-over');
    }
    for (const { p, w } of fs) {
      A.poly(pick(p, MOUTH), '#0f0', w * .006); for (const e of EYE) A.poly(pick(p, e), '#00f', w * .007);
      BAG.forEach((b, i) => { const lo = EYE[i].slice(8).concat(EYE[i][0]).reverse(); B.poly([...pick(p, lo).map(q => q), ...pick(p, b).reverse()], '#f00', w * .02); });
      for (const l of [[129, 203, 206, 216], [358, 423, 426, 436]]) B.line(pick(p, l), '#0f0', w * .02, w * .035);
      B.poly(pick(p, [54, 10, 284, 334, 9, 105]), '#0f0', w * .03, 'lighter', .7); BAG.forEach(b => B.line(pick(p, b.slice(1, 7)), '#0f0', w * .015, w * .03));
    }
    return [A.c, B.c];
  }
  function makeupMasks(faces, W, H) {
    const A = painter(W, H), B = painter(W, H), C = painter(W, H), E = painter(W, H), fs = faces.filter(f => f.on).map(geo);
    for (const { p, w } of fs) { A.poly(pick(p, LIPS), '#f00', w * .008); A.poly(pick(p, MOUTH), '#000', w * .004, 'source-over'); }
    let sd = 11; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (const { p, w, ac, dn, rot } of fs) {
      [[50, 205, 1], [280, 425, -1]].forEach(([a, b, s]) => A.oval(mix(p[a], p[b], .3), w * .13, w * .085, rot + s * -.5, '#0f0', w * .06));
      EYE.forEach((e, i) => {
        const up = pick(p, e.slice(0, 9)), ey = Math.hypot(up[0][0] - up[8][0], up[0][1] - up[8][1]), s = i ? 1 : -1, lid = pick(p, LID[i]);
        A.poly([...up, ...lid.slice().reverse()], '#00f', w * .016);
        const wing = add(add(up[0], ac, s * ey * .22), dn, -ey * .13); B.line([wing, ...up], '#f00', w * .003, ey * .055); B.line([wing, up[0], up[1]], '#f00', w * .002, ey * .05);
        const L = pick(p, LID[i]), at = (a, t) => { const n = t * (a.length - 1), j = Math.min(a.length - 2, n | 0); return mix(a[j], a[j + 1], n - j); };
        E.soft('#f00', w * .0012, g => { for (let n = 0; n < 24; n++) { const t = n / 23 * .92, b = at(up, t), o = s * (.85 - t * 1.1), z = ey * (.27 - t * .15) * (n % 3 ? .8 : 1.1), tip = add(add(b, ac, o * z), dn, -z), c = add(add(b, ac, o * z * .75), dn, -z * .3); g.moveTo(...b); g.quadraticCurveTo(...c, ...tip); } g.lineWidth = ey * .022; g.stroke(); });
        C.soft('#00f', w * .0012, g => { for (let n = 0; n < 60; n++) { const t = rnd(), k = mix(at(up, t), at(L, t), rnd() * .8), z = w * (.0012 + rnd() * .0022); g.moveTo(k[0] + z, k[1]); g.arc(k[0], k[1], z, 0, 7); } g.fill(); });
        const q = p[IRIS[i]], r = Math.hypot(p[IRIS[i] + 1][0] - q[0], p[IRIS[i] + 1][1] - q[1]);
        C.x.save(); C.x.scale(C.k, C.k); C.x.beginPath(); e.forEach((j, n) => n ? C.x.lineTo(...p[j]) : C.x.moveTo(...p[j])); C.x.clip(); C.x.globalCompositeOperation = 'lighter'; C.x.fillStyle = '#0f0'; C.x.beginPath(); C.x.arc(q[0], q[1], r * .96, 0, 7); C.x.arc(q[0], q[1], r * .38, 0, 7, true); C.x.fill(); C.x.restore();
      });
      E.poly(pick(p, LIPS), '#000', 0, 'source-over'); E.line([...pick(p, LIPS), p[61]], '#00f', w * .005, w * .012);
      E.soft('#0f0', w * .002, g => { for (let n = 0; n < 95; n++) { const t = rnd() * 2 - 1, y = (rnd() + rnd() - 1) * w * .13, q = add(add(p[195], ac, t * w * .33), dn, y + w * .05 * Math.abs(t)), z = w * (.0022 + rnd() ** 2 * .0042); g.moveTo(q[0] + z, q[1]); g.arc(q[0], q[1], z, 0, 7); } g.fill(); });
      BROW.forEach(b => C.poly(pick(p, b), '#f00', w * .01));
      for (const l of [[234, 93, 132, 58], [454, 323, 361, 288]]) { B.line(pick(p, l).map(q => mix(q, p[1], .09)), '#0f0', w * .04, w * .07, .8); B.line([mix(p[l[1]], p[1], .12), mix(p[l[1]], p[l[0] === 234 ? 61 : 291], .55)], '#0f0', w * .035, w * .045, .8); }
      for (const s of [-1, 1]) B.line([add(p[6], ac, s * w * .055), add(p[195], ac, s * w * .065)], '#0f0', w * .014, w * .016, .7);
      B.line(pick(p, [168, 197, 5]), '#00f', w * .012, w * .022); B.oval(mix(p[117], p[50], .4), w * .075, w * .03, rot - .5, '#00f', w * .025); B.oval(mix(p[346], p[280], .4), w * .075, w * .03, rot + .5, '#00f', w * .025); B.oval(add(p[0], dn, -w * .02), w * .03, w * .01, rot, '#00f', w * .01);
    }
    return [A.c, B.c, C.c, E.c];
  }
  // Controles de formato viram empurrões e ampliações locais na malha.
  function shapeOps(faces, v) {
    const ops = [], push = (c, r, dx, dy) => ops.push({ c, r, d: [dx, dy] }), zoom = (c, r, k) => ops.push({ c, r, z: k });
    for (const f of faces) if (f.on) {
      const { p, w, ac, dn } = geo(f), P = (i, r, a, d) => push(p[i], w * r, (ac[0] * a + dn[0] * d) * w, (ac[1] * a + dn[1] * d) * w);
      if (v.slim) { const k = v.slim * .05; P(93, .34, k, 0); P(323, .34, -k, 0); P(58, .36, k, -k * .2); P(288, .36, -k, -k * .2); }
      if (v.jaw) { const k = v.jaw * .05; P(172, .28, k, -k * .2); P(397, .28, -k, -k * .2); P(149, .22, k * .6, 0); P(378, .22, -k * .6, 0); }
      if (v.chin) P(152, .3, 0, v.chin * .06);
      if (v.forehead) P(10, .42, 0, -v.forehead * .06);
      EYE.forEach((e, i) => { const a = p[e[0]], b = p[e[8]], c = mix(a, b, .5), s = i ? 1 : -1, l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (v.eyes) zoom(c, l * 1.15, v.eyes * .16); if (v.eyegap) push(c, l * 1.2, ac[0] * s * v.eyegap * w * .025, ac[1] * s * v.eyegap * w * .025); if (v.brow) push(p[BROW[i][2]], w * .2, -dn[0] * v.brow * w * .035, -dn[1] * v.brow * w * .035); });
      if (v.nose) { const k = v.nose * .026; P(129, .13, k, 0); P(358, .13, -k, 0); P(198, .11, k * .5, 0); P(420, .11, -k * .5, 0); }
      if (v.nosetip) P(4, .17, 0, -v.nosetip * .03);
      if (v.lips) zoom(mix(p[13], p[14], .5), w * .3, v.lips * .15);
      if (v.smile) { const k = v.smile * .028; P(61, .14, -k * .5, -k); P(291, .14, k * .5, -k); }
    }
    return ops;
  }
  // Peças comuns para traços, expressão e correção: empurrar um ponto, ampliar e esticar numa direção.
  function kit(f) {
    const g = geo(f), { p, w, ac, dn } = g, ops = [];
    return { ...g, ops, push: (i, r, a, d) => ops.push({ c: p[i], r: w * r, d: [(ac[0] * a + dn[0] * d) * w, (ac[1] * a + dn[1] * d) * w] }), zoom: (c, r, z) => ops.push({ c, r: w * r, z }), pull: (c, r, z, u) => ops.push({ c, r: w * r, z, u }) };
  }
  const eyeOf = (p, i) => { const e = EYE[i], a = p[e[0]], b = p[e[8]], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return { c: mix(a, b, .5), l, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out: e[0], s: i ? 1 : -1 }; };
  // Modelos prontos de lábios, sobrancelhas, nariz e olhos.
  function traitOps(f, part, n, k) {
    const { p, w, ac, dn, ops, push, zoom, pull } = kit(f), m = mix(p[13], p[14], .5);
    if (part === 'lip') {
      if (n === 1) { push(37, .075, 0, -.02 * k); push(267, .075, 0, -.02 * k); push(0, .04, 0, .012 * k); pull(m, .28, .08 * k, dn); }
      if (n === 2) { pull(m, .3, .24 * k, dn); zoom(m, .3, .05 * k); }
      if (n === 3) { pull(m, .32, .36 * k, dn); zoom(m, .32, .09 * k); push(17, .12, 0, .008 * k); }
      if (n === 4) { pull(m, .28, -.16 * k, dn); pull(m, .3, -.07 * k, ac); }
    }
    if (part === 'brow') BROW.forEach((b, i) => {
      const up = b.slice(0, 5), lo = b.slice(5).reverse();
      if (n === 1 || n === 4) [1, 2, 3].forEach(j => pull(mix(p[up[j]], p[lo[j]], .5), .1, (n === 1 ? .3 : -.22) * k, dn));
      if (n === 2) { push(b[2], .2, 0, -.034 * k); push(b[1], .15, 0, -.012 * k); push(b[4], .1, 0, .008 * k); }
      if (n === 3) { push(b[2], .19, 0, .022 * k); push(b[0], .14, 0, -.02 * k); push(b[4], .12, 0, -.008 * k); }
    });
    if (part === 'nose') {
      const thin = q => { push(129, .13, q, 0); push(358, .13, -q, 0); push(198, .11, q * .55, 0); push(420, .11, -q * .55, 0); };
      if (n === 1) thin(.03 * k);
      if (n === 2) { thin(.022 * k); zoom(p[4], .17, -.14 * k); push(4, .15, 0, -.01 * k); }
      if (n === 3) { push(4, .15, 0, -.034 * k); push(2, .1, 0, -.018 * k); thin(.01 * k); }
      if (n === 4) { const a = p[168], b = p[2], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (const i of [197, 195, 5, 4]) { const q = p[i], o = (q[0] - a[0]) * u[1] - (q[1] - a[1]) * u[0]; ops.push({ c: q, r: w * .12, d: [-u[1] * o * .55 * k, u[0] * o * .55 * k] }); } push(193, .09, .014 * k, 0); push(417, .09, -.014 * k, 0); push(198, .1, .013 * k, 0); push(420, .1, -.013 * k, 0); }
    }
    if (part === 'eye') [0, 1].forEach(i => {
      const { c, l, u, out, s } = eyeOf(p, i), r = l / w * 1.15;
      if (n === 1) zoom(c, r, .2 * k);
      if (n === 2) { pull(c, r, .14 * k, u); pull(c, r * .85, -.05 * k, dn); push(out, r * .7, 0, -.012 * k); }
      if (n === 3) { pull(c, r, .3 * k, dn); pull(c, r, .04 * k, u); }
      if (n === 4) { push(out, r * .85, s * .012 * k, -.032 * k); push(BROW[i][0], .15, 0, -.026 * k); pull(c, r, .07 * k, u); }
    });
    return ops;
  }
  function moodOps(f, n, k) {
    const { p, dn, ops, push, zoom, pull } = kit(f), m = mix(p[13], p[14], .5);
    const smile = (a, b = a) => { push(61, .15, -.016 * a * k, -.032 * a * k); push(291, .15, .016 * b * k, -.032 * b * k); push(50, .2, 0, -.012 * a * k); push(280, .2, 0, -.012 * b * k); };
    const brows = (o, i, a = 1, b = 1) => BROW.forEach((q, j) => { const z = (j ? b : a) * k; push(q[2], .24, 0, -o * z); push(q[4], .14, 0, -Math.max(0, i - o * .5) * z); }), eyes = z => [0, 1].forEach(i => { const e = eyeOf(p, i); pull(e.c, e.l * 1.15 / geo(f).w, z * k, dn); });
    if (n === 1) smile(.6);
    if (n === 2) { smile(1.1); eyes(-.07); }
    if (n === 3) { smile(1.35); brows(.016, .012); eyes(.06); }
    if (n === 4) { eyes(.3); brows(.036, .03); pull(m, .28, .2 * k, dn); pull(m, .28, -.06 * k, [dn[1], -dn[0]]); }
    if (n === 5) { smile(.5); brows(.004, .024); [0, 1].forEach(i => { const e = eyeOf(p, i); zoom(e.c, e.l * 1.15 / geo(f).w, .12 * k); }); }
    if (n === 6) { smile(.15, 1.15); brows(.026, .012, 0, 1); eyes(-.06); }
    if (n === 7) { smile(-.55); brows(-.012, -.014); eyes(-.05); }
    return ops;
  }
  const PAIRS = { eyes: [[33, 263], [133, 362], [159, 386], [145, 374]], brow: [[70, 300], [105, 334], [107, 336]], nose: [[129, 358], [98, 327]], mouth: [[61, 291], [39, 269], [181, 405]], oval: [[234, 454], [58, 288], [172, 397], [150, 379]] };
  const sides = f => { const g = geo(f), o = g.p[168], P = i => { const x = g.p[i][0] - o[0], y = g.p[i][1] - o[1]; return [x * g.ac[0] + y * g.ac[1], x * g.dn[0] + y * g.dn[1]]; }; return { g, P, a: Math.abs(P(234)[0]) || 1, b: Math.abs(P(454)[0]) || 1 }; };
  const turned = f => { const { a, b } = sides(f); return Math.max(a, b) / Math.min(a, b) > 1.9; };
  // Aproxima cada par de pontos da média dos dois lados, já descontando o rosto um pouco virado.
  function evenOps(f, v) {
    if (turned(f)) return []; const { g, P } = sides(f), pts = [], all = Object.values(PAIRS).flat(), q = all.reduce((s, [l, r]) => [s[0] + Math.abs(P(l)[0]), s[1] + Math.abs(P(r)[0])], [0, 0]), kl = q[0] * 2 / (q[0] + q[1]) || 1, kr = 2 - kl;
    for (const [k, L] of Object.entries(PAIRS)) for (const [l, r] of L) {
      const a = P(l), b = P(r), x = (-a[0] / kl + b[0] / kr) / 2, y = (a[1] + b[1]) / 2, lim = g.w * .04, c = z => Math.max(-lim, Math.min(lim, z)) * v[k];
      for (const [i, dx, dy] of [[l, c(-x * kl - a[0]), c(y - a[1])], [r, c(x * kr - b[0]), c(y - b[1])]]) pts.push([g.p[i], [g.ac[0] * dx + g.dn[0] * dy, g.ac[1] * dx + g.dn[1] * dy]]);
    }
    return pts.some(p => Math.hypot(...p[1]) > .2) ? [{ pts, r: g.w * .07 }] : [];
  }
  return { detect, arms, bodies, segment, skinMasks, makeupMasks, shapeOps, traitOps, moodOps, evenOps, turned };
})();
