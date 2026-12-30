// Borracha mágica: preenche a área marcada com pedaços parecidos do resto da foto (PatchMatch), num Worker.
function inpaintWorker() {
  const R = 3;
  onmessage = ({ data: { rgba, mask, w, h } }) => {
    let lv = [{ w, h, m: mask, c: Float32Array.from({ length: w * h * 3 }, (_, i) => rgba[(i / 3 | 0) * 4 + i % 3]) }];
    while (Math.min(lv[0].w, lv[0].h) > 36) lv.unshift(half(lv[0]));
    let nnf = null, pw = 0, ph = 0;
    lv.forEach((L, li) => {
      const { w, h, c, m } = L, N = w * h, valid = [], tgt = [], ok = new Uint8Array(N);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let hit = 0, inside = x >= R && y >= R && x < w - R && y < h - R;
        for (let j = Math.max(0, y - R); j <= Math.min(h - 1, y + R) && !hit; j++) for (let i = Math.max(0, x - R); i <= Math.min(w - 1, x + R); i++) if (m[j * w + i]) { hit |= m[j * w + i]; if (hit & 1) break; }
        const p = y * w + x; if (hit & 1 && m[p] !== 2) tgt.push(p); else if (!hit && inside) { ok[p] = 1; valid.push(p); }
      }
      if (!valid.length) return;
      const rand = () => valid[Math.random() * valid.length | 0], f = new Int32Array(N).fill(-1), D = new Float32Array(N).fill(1e12);
      for (const p of tgt) {
        let q = -1;
        if (nnf) {
          const x = p % w, y = p / w | 0, a = Math.min(pw - 1, x >> 1), b = Math.min(ph - 1, y >> 1), s = nnf[b * pw + a];
          if (s >= 0) { const X = x + (s % pw - a) * 2, Y = y + ((s / pw | 0) - b) * 2; if (X >= 0 && Y >= 0 && X < w && Y < h && ok[Y * w + X]) q = Y * w + X; }
        }
        f[p] = q < 0 ? rand() : q;
      }
      if (nnf) { for (const p of tgt) if (m[p]) for (let k = 0; k < 3; k++) c[p * 3 + k] = c[f[p] * 3 + k]; }
      else diffuse(c, m, w, h);
      const dist = (p, q, best) => {
        const px = p % w, py = p / w | 0; let s = 0, n = 0;
        for (let j = -R; j <= R; j++) {
          if (py + j < 0 || py + j >= h) continue;
          for (let i = -R; i <= R; i++) {
            if (px + i < 0 || px + i >= w) continue;
            const a = p + j * w + i; if (m[a] === 2) continue; const b = q + j * w + i, W = m[a] ? 1 : 3, x = c[a * 3] - c[b * 3], y = c[a * 3 + 1] - c[b * 3 + 1], z = c[a * 3 + 2] - c[b * 3 + 2];
            s += W * (x * x + y * y + z * z); n += W;
          }
          if (s / 147 > best) return 1e12;
        }
        return s / n;
      };
      const its = li === lv.length - 1 ? 4 : 8;
      for (let it = 0; it < its; it++) {
        for (const p of tgt) D[p] = dist(p, f[p], 1e12);
        for (let sweep = 0; sweep < 2; sweep++) {
          const back = sweep & 1, s = back ? 1 : -1;
          for (let z = 0; z < tgt.length; z++) {
            const p = tgt[back ? tgt.length - 1 - z : z], x = p % w;
            const tryq = q => { if (q >= 0 && q < N && ok[q]) { const d = dist(p, q, D[p]); if (d < D[p]) { D[p] = d; f[p] = q; } } };
            if (x + s >= 0 && x + s < w && f[p + s] >= 0) tryq(f[p + s] - s);
            const v = p + s * w; if (v >= 0 && v < N && f[v] >= 0) tryq(f[v] - s * w);
            for (let r = Math.max(w, h); r > 1; r /= 2) {
              const X = f[p] % w + ((Math.random() * 2 - 1) * r | 0), Y = (f[p] / w | 0) + ((Math.random() * 2 - 1) * r | 0);
              if (X >= 0 && X < w && Y >= 0 && Y < h) tryq(Y * w + X);
            }
          }
        }
        const S = new Float32Array(N * 4);
        for (const p of tgt) {
          const px = p % w, py = p / w | 0, W = 1 / (30 + D[p]) ** 1.5;
          for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
            if (px + i < 0 || px + i >= w || py + j < 0 || py + j >= h) continue;
            const a = p + j * w + i; if (!m[a]) continue; const b = f[p] + j * w + i;
            S[a * 4] += c[b * 3] * W; S[a * 4 + 1] += c[b * 3 + 1] * W; S[a * 4 + 2] += c[b * 3 + 2] * W; S[a * 4 + 3] += W;
          }
        }
        for (const p of tgt) if (m[p] && S[p * 4 + 3]) for (let k = 0; k < 3; k++) c[p * 3 + k] = S[p * 4 + k] / S[p * 4 + 3];
      }
      nnf = f; pw = w; ph = h; L.D = D;
    });
    postMessage({ nnf, D: lv[lv.length - 1].D });
  };
  function half(L) {
    const w = L.w + 1 >> 1, h = L.h + 1 >> 1, c = new Float32Array(w * h * 3), m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = y * w + x; let n = 0;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const q = Math.min(L.h - 1, y * 2 + j) * L.w + Math.min(L.w - 1, x * 2 + i); if (L.m[q]) m[p] = m[p] === 1 ? 1 : L.m[q]; else { n++; for (let k = 0; k < 3; k++) c[p * 3 + k] += L.c[q * 3 + k]; } }
      if (n) for (let k = 0; k < 3; k++) c[p * 3 + k] /= n;
    }
    return { w, h, c, m };
  }
  function diffuse(c, m, w, h) {
    const left = m.slice(); let go = 1;
    while (go) {
      go = 0; const now = left.slice();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const p = y * w + x; if (!now[p]) continue; let n = 0, s = [0, 0, 0];
        for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h || now[Y * w + X]) continue; n++; for (let k = 0; k < 3; k++) s[k] += c[(Y * w + X) * 3 + k]; }
        if (n) { for (let k = 0; k < 3; k++) c[p * 3 + k] = s[k] / n; left[p] = 0; go = 1; }
      }
    }
  }
}
// ctx: tela da foto; mk: canvas do mesmo tamanho com a marcação no canal alfa.
// opt.box [x0, y0, x1, y1]: recorte fixo; opt.ban: canvas com o que não será preenchido, mas também não pode servir de fonte; opt.res: resolução da busca.
async function inpaint(ctx, mk, opt = {}) {
  const W = ctx.canvas.width, H = ctx.canvas.height, ms = Math.min(1, 512 / Math.max(W, H));
  const sm = document.createElement('canvas'); sm.width = Math.ceil(W * ms); sm.height = Math.ceil(H * ms);
  const sc = sm.getContext('2d', { willReadFrequently: true }); sc.drawImage(mk, 0, 0, sm.width, sm.height);
  const sd = sc.getImageData(0, 0, sm.width, sm.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < sm.height; y++) for (let x = 0; x < sm.width; x++) if (sd[(y * sm.width + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return false;
  const bw = (x1 - x0 + 1) / ms, bh = (y1 - y0 + 1) / ms, pad = Math.max(40, Math.max(bw, bh) * .9);
  const B = opt.box || [x0 / ms - pad, y0 / ms - pad, x1 / ms + pad, y1 / ms + pad], X = Math.max(0, Math.floor(B[0])), Y = Math.max(0, Math.floor(B[1]));
  const cw = Math.min(W, Math.ceil(B[2])) - X, ch = Math.min(H, Math.ceil(B[3])) - Y; if (cw < 8 || ch < 8) return false;
  const s = Math.min(1, (opt.res || 240) / Math.max(cw, ch)), w = Math.max(8, Math.round(cw * s)), h = Math.max(8, Math.round(ch * s));
  const grab = src => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, X, Y, cw, ch, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
  const rgba = grab(ctx.canvas), ma = grab(mk), mask = new Uint8Array(w * h);
  if (opt.ban) { const b = grab(opt.ban); for (let i = 0; i < w * h; i++) if (b[i * 4 + 3] > 8) mask[i] = 2; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ma[(y * w + x) * 4 + 3] > 8) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (x + i >= 0 && y + j >= 0 && x + i < w && y + j < h) mask[(y + j) * w + x + i] = 1;
  const url = URL.createObjectURL(new Blob([`(${inpaintWorker})()`], { type: 'text/javascript' })), wk = new Worker(url);
  const { nnf, D } = await new Promise((ok, no) => { wk.onmessage = e => ok(e.data); wk.onerror = no; wk.postMessage({ rgba, mask, w, h }); }).finally(() => { wk.terminate(); URL.revokeObjectURL(url); });
  if (!nnf || !D) return false;
  const im = ctx.getImageData(X, Y, cw, ch), d = im.data, src = d.slice(), fm = mk.getContext('2d').getImageData(X, Y, cw, ch).data, kx = cw / w, ky = ch / h;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const p = (y * cw + x) * 4, a = fm[p + 3] / 255; if (!a) continue;
    const lx = Math.min(w - 1, x / kx | 0), ly = Math.min(h - 1, y / ky | 0); let r = 0, g = 0, b = 0, n = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const u = lx + i, v = ly + j; if (u < 0 || v < 0 || u >= w || v >= h) continue; const t = v * w + u, q = nnf[t]; if (q < 0) continue;
      const sx = Math.round(x + (q % w - u) * kx), sy = Math.round(y + ((q / w | 0) - v) * ky); if (sx < 0 || sy < 0 || sx >= cw || sy >= ch) continue;
      const e = (sy * cw + sx) * 4, W = (i || j ? .35 : 1) / (20 + D[t]) ** 2; r += src[e] * W; g += src[e + 1] * W; b += src[e + 2] * W; n += W;
    }
    if (n) { d[p] = src[p] * (1 - a) + r / n * a; d[p + 1] = src[p + 1] * (1 - a) + g / n * a; d[p + 2] = src[p + 2] * (1 - a) + b / n * a; }
  }
  ctx.putImageData(im, X, Y); return true;
}
