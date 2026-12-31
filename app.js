// Tela do editor: abrir, zoom, histórico, painel de controles e salvar.
const $ = i => document.getElementById(i), MAX = Math.min(2560, GL ? GL.max : 2560);
const A = { view: $('view'), vx: $('view').getContext('2d'), base: null, bx: null, W: 0, H: 0, v: { s: 1, x: 0, y: 0 }, faces: [], seen: false, tool: null, P: {}, tab: 1, un: [], re: [], orig: null };
const I = { all: 'M8 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M16 4a4 4 0 0 1 0 8M2 20c0-8 12-8 12 0M17 14c3 0 5 2 5 6', automake: 'M10 21V11l3-5 3 5v10zM10 14h6M5 3v5M2.500 5.500h5M20 3v3M18.500 4.500h3', traits: 'M3 8q4-4 7 0M14 8q3-4 7 0M4 12h5M15 12h5M12 11v4M8 19q4-3 8 0-4 3-8 0', arm2: 'M4 20c0-6 1-12 4-16l4 1-1 5c5-2 10 0 10 5s-5 6-9 6-6-1-8-1M11 10c-1 2-1 3 0 4', tattoo: 'm14 3 7 7-3 1-6 6-5 1 1-5 6-6zM7 18l-3 3M12 21h9', hd: 'M3 5h18v14H3zM7 9v6M11 9v6M7 12h4M14 9v6h1.500a3 3 0 0 0 0-6z', hips: 'M8 3c0 5-4 7-4 12 0 2 1 4 2 6M16 3c0 5 4 7 4 12 0 2-1 4-2 6M12 15v6M4 13q8 5 16 0', belly: 'M8 3c-1 5-4 6-4 10s3 6 4 8M16 3c1 5 4 6 4 10s-3 6-4 8M12 13v.1', bust: 'M8 3v3c0 3-2 4-3 5v10h14V11c-1-1-3-2-3-5V3M8 6c1 4 7 4 8 0', arm: 'M5 3v9c0 4 3 6 7 6h8M11 3v7c0 2 1 3 3 3h6', heartface: 'M12 20C3 14 2 9 4 6c2-3 6-3 8 0 2-3 6-3 8 0 2 3 1 8-8 14M9 10v.1M15 10v.1M9 13q3 2.500 6 0', back: 'm15 5-7 7 7 7', undo: 'M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3', redo: 'm16 5 4 4-4 4m4-4H10a5 5 0 0 0 0 10h3', cmp: 'M12 3v18M9 6H4v12h5M15 6h5v12h-5', no: 'm6 6 12 12M18 6 6 18', yes: 'm4 13 5 5L20 7', spark: 'M11 4c1 5 2 6 7 7-5 1-6 2-7 7-1-5-2-6-7-7 5-1 6-2 7-7M19 3v4M17 5h4', smooth: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 14q4 4 8 0M7 9h.1M17 9h.1', heal: 'm4 14 10-10 6 6-10 10zM9 9l6 6M12 10.500v.1M12 13.500v.1', tooth: 'M12 6c-3-3-8-2-7 4 1 3 2 4 2 8 0 4 3 3 3-1 0-3 4-3 4 0 0 4 3 5 3 1 0-4 1-5 2-8 1-6-4-7-7-4', eye: 'M2 12q10-13 20 0-10 13-20 0M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6', lipstick: 'M8 12V6l5-3v9M7 12h7v9H7zM18 8v13', face: 'M12 3c-5 0-7 4-7 8 0 6 4 10 7 10s7-4 7-10c0-4-2-8-7-8M2 12h3M19 12h3', push: 'M4 12h11M11 8l4 4-4 4M19 4q-3 8 0 16', hair: 'M6 21V10c0-9 12-9 12 0v11M9 21v-8c4 0 6-2 6-4M15 21v-7', tall: 'M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4', crop: 'M6 2v16h16M2 6h16v16', sliders: 'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4', eraser: 'm3 15 10-10 7 7-8 8H8zM8 10l7 7M12 20h9', person: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 21c0-9 16-9 16 0', text: 'M5 7V5h14v2M12 5v14M9 19h6', star: 'm12 3 2.700 6 6.300.700-4.700 4.300 1.300 6.500L12 17l-5.600 3.500L7.700 14 3 9.700 9.300 9z', pen: 'm4 20 1-5L16 4l4 4L9 19zM13 7l4 4', grid: 'M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16', frame: 'M3 3h18v18H3zM7 7h10v10H7z', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M19 5l-1 1M6 18l-1 1', bright: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 8v8M8 12h8', contrast: 'M12 3a9 9 0 1 0 0 18zM12 3a9 9 0 0 1 0 18M14 8h4M14 12h6M14 16h4', high: 'M4 18 12 6l8 12zM12 2v1', moon: 'M19 15A8 8 0 1 1 10 4a7 7 0 0 0 9 11', drop: 'M12 3c5 6 7 8 7 11a7 7 0 0 1-14 0c0-3 2-5 7-11', wave: 'M2 12q5-10 10 0t10 0', temp: 'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0M12 10v7', tint: 'M9 5a5 5 0 1 0 0 10A5 5 0 0 0 9 5M15 9a5 5 0 1 0 0 10 5 5 0 0 0 0-10', tri: 'M12 4 3 20h18zM12 4v16', dia: 'm12 3 9 9-9 9-9-9zM12 3v18', vig: 'M3 4h18v16H3zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10', grain: 'M6 6h.1M12 5h.1M18 7h.1M5 12h.1M11 11h.1M16 13h.1M7 18h.1M13 18h.1M19 18h.1', fade: 'M4 5h16M4 10h12M4 15h8M4 20h4', even: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 12h8', lines: 'M4 8q4-3 8 0t8 0M4 13q4-3 8 0t8 0M4 18q4-3 8 0t8 0', bag: 'M3 10q9-9 18 0M3 10q9 8 18 0M6 17q6 4 12 0', jaw: 'M5 5v7c0 5 4 9 7 9s7-4 7-9V5M9 14q3 2 6 0', chin: 'M5 8c0 7 4 11 7 11s7-4 7-11M12 13v9M10 20l2 2 2-2', fore: 'M5 15V11c0-9 14-9 14 0v4M8 9h8M8 12h8', gap: 'M6 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M18 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M10 12h4', brow: 'M3 11q8-8 18-2M5 17q7-6 14 0', nose: 'M13 4c0 6-5 9-5 13 0 3 8 3 8 0', lip: 'M3 12q5-6 9-3 4-3 9 3-9 12-18 0M3 12q9 3 18 0', smile: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M7 13q5 7 10 0zM8 9h.1M16 9h.1' };
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n] || I.spark}"/></svg>`;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
for (const k of ['all', 'back', 'undo', 'redo', 'cmp', 'no', 'yes']) $(k).innerHTML = ic(k);

let tt; function toast(s) { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 3200); }
let work = 0; async function busy(s, f) { work++; $('busy').hidden = false; $('busy').lastChild.textContent = s; await new Promise(r => setTimeout(r, 40)); try { return await f(); } finally { if (!--work) $('busy').hidden = true; } }
const copy = c => { const n = el(c.width, c.height); n.getContext('2d').drawImage(c, 0, 0); return n; };
function setBase(c) { A.base = c; A.bx = c.getContext('2d', { willReadFrequently: false }); }

/* zoom e desenho */
function sizeView(w, h, keep) { A.view.width = A.W = w; A.view.height = A.H = h; fit(keep); }
function fit() { const s = $('stage'), w = s.clientWidth, h = s.clientHeight, m = 12; if (!w || !A.W) return; A.v.s = Math.min((w - m * 2) / A.W, (h - m * 2) / A.H); A.v.x = (w - A.W * A.v.s) / 2; A.v.y = (h - A.H * A.v.s) / 2; A.fit = A.v.s; place(); }
function place() { const { s, x, y } = A.v; A.view.style.transform = `translate(${x}px,${y}px) scale(${s})`; over(); }
function clampView() { const w = $('stage').clientWidth, h = $('stage').clientHeight, v = A.v, ax = (z, p, d) => z <= d ? (d - z) / 2 : Math.min(40, Math.max(d - z - 40, p)); if (v.s <= A.fit) return fit(); v.x = ax(A.W * v.s, v.x, w); v.y = ax(A.H * v.s, v.y, h); }
let cursor = null; const isOn = (T, f) => T.solo ? T.all || T.cur === f : f.on;
function over() {
  const o = $('ov'), d = devicePixelRatio || 1, w = $('stage').clientWidth, h = $('stage').clientHeight; if (o.width !== Math.round(w * d) || o.height !== Math.round(h * d)) { o.width = w * d; o.height = h * d; }
  const g = o.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); const T = A.tool; if (!T || A.cmp) { $('all').hidden = true; return; } T.ready && T.overlay && (g.save(), T.overlay(g, w, h), g.restore());
  if (T.face && A.faces.length > 1 && !T.brush?.(A.P) && !A.quiet) for (const f of A.faces) { const x = A.v.x + f.cx * A.v.s, y = A.v.y + f.cy * A.v.s, r = Math.max(15, f.w * .62 * A.v.s), q = r * .45, on = isOn(T, f); g.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(x + a * r, y + b * (r - q)); g.quadraticCurveTo(x + a * r, y + b * r, x + a * (r - q), y + b * r); } g.lineCap = 'round'; for (const [w, c] of [[5, '#0006'], [2.5, on ? '#ff6f61' : '#fff']]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(); } }
  const many = T.face && T.ready && A.faces.length > 1; $('all').hidden = !many; if (many) { const on = A.faces.every(f => isOn(T, f)); $('all').classList.toggle('on', on); $('all').setAttribute('aria-pressed', on); }
  if (cursor) { g.beginPath(); g.arc(cursor[0], cursor[1], (A.P.size || 30) * .9 * (T.id === 'erase' ? .8 : T.id === 'draw' ? .5 : T.id === 'liquify' ? 1.4 : 1), 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); }
}
let raf = 0; function draw() { if (!raf) raf = requestAnimationFrame(now); }
function now() { cancelAnimationFrame(raf); raf = 0; if (!A.base) return; const T = A.tool; try { if (T && T.ready) T.render(A.P); else plain(); } catch (e) { console.error(e); toast('Algo falhou neste efeito.'); } over(); }
function show() { A.vx.globalCompositeOperation = 'copy'; A.vx.drawImage(GL.cv, 0, 0); A.vx.globalCompositeOperation = 'source-over'; }

/* histórico */
const LIM = 8;
function snap() { A.un.push({ c: copy(A.base), geo: false, f: A.faces, s: A.seen }); while (A.un.length > LIM) A.un.shift(); A.re = []; hist(); }
function commit(c, geo) { A.un.push({ c: A.base, f: A.faces, s: A.seen }); while (A.un.length > LIM) A.un.shift(); A.re = []; setBase(c); if (geo) { A.faces = []; A.seen = false; } hist(); keep(); }
function step(a, b) { const T = A.tool; if (T && !T.live) { if (a === A.un && T.back) T.back(); return; } if (!a.length || work) return; b.push({ c: A.base, f: A.faces, s: A.seen }); const x = a.pop(); setBase(x.c); A.faces = x.f; A.seen = x.s; if (A.W !== x.c.width || A.H !== x.c.height) sizeView(x.c.width, x.c.height); hist(); keep(); if (isTab()) openTab(A.tab); draw(); }
function hist() { const t = A.tool && !A.tool.live && !isTab(); $('undo').disabled = t ? !A.tool.back : !A.un.length; $('redo').disabled = t || !A.re.length; $('save').hidden = !!A.tool && !isTab(); }
const isTab = () => A.tool === FILTER || A.tool === LIGHT;

/* guarda a última edição no aparelho */
const idb = (m, f) => new Promise((ok, no) => { const r = indexedDB.open('retoca', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onerror = no; r.onsuccess = () => { const q = f(r.result.transaction('k', m).objectStore('k')); q.onsuccess = () => ok(q.result); q.onerror = no; }; });
let kt; function keep() { clearTimeout(kt); kt = setTimeout(() => A.base.toBlob(b => { try { b && idb('readwrite', s => s.put(b, 'last')).catch(() => {}); } catch {} }, 'image/png'), 1200); }
try { idb('readonly', s => s.get('last')).then(b => { if (b) { $('resume').hidden = false; $('resume').onclick = () => load(b); } }).catch(() => {}); } catch {}

/* abrir */
async function pic(blob, max) { const u = URL.createObjectURL(blob); try { const i = new Image(); i.src = u; await i.decode(); const s = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), c = el(i.naturalWidth * s, i.naturalHeight * s), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return c; } finally { URL.revokeObjectURL(u); } }
async function load(blob) {
  $('home').hidden = true; $('ed').hidden = false;
  try { const c = await busy('Abrindo', () => pic(blob, MAX)); A.tool && leave(); setBase(c); A.orig = copy(c); A.un = []; A.re = []; A.faces = []; A.seen = false; A.tab = 1; sizeView(c.width, c.height); openTab(1); keep(); } catch (e) { console.warn(e); $('home').hidden = false; $('ed').hidden = true; homeMsg('Não consegui abrir este arquivo. Tente uma foto JPG ou PNG.'); }
}
const homeMsg = s => document.querySelector('#home p').textContent = s;
$('file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) GL ? load(f) : homeMsg('Este navegador não tem WebGL, que o editor precisa. Tente o Chrome ou o Safari atualizado.'); };
$('bgfile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; const T = A.tool; if (f && T?.id === 'bg') { try { T.img = await pic(f, MAX); T.key = null; draw(); } catch { toast('Não consegui abrir esta foto'); } } if (f && T?.id === 'tattoo') { try { const c = await pic(f, 900); if (A.P.none) T.add(); A.P.img = c; A.P.tat = 'Sua imagem'; panel(); draw(); } catch { toast('Não consegui abrir esta imagem'); } } };
$('back').onclick = () => { if (work) return; if (A.tool && !isTab()) return cancel(); $('ed').hidden = true; $('home').hidden = false; $('resume').hidden = !A.base; $('resume').onclick = () => { $('home').hidden = true; $('ed').hidden = false; fit(); }; };

/* ferramentas */
async function faces() { if (A.seen) return true; try { A.faces = await busy('Procurando rostos', () => Face.detect(A.base)); A.seen = true; return true; } catch (e) { console.warn('rosto', e); toast('A detecção de rosto não carregou. Verifique a internet e tente de novo.'); return false; } }
async function enter(T) {
  if (work) return; if (A.tool) leave(); A.tool = T; T.ready = false; A.P = { ...T.def }; T.tx = { t: GL.tex(A.base) }; T.was = T.live ? { c: copy(A.base), un: A.un.slice() } : null; $('ttl').textContent = T.name;
  const tab = isTab(); $('tools').hidden = true; $('tabs').hidden = !tab; $('ok').hidden = tab && !T.dirty; $('panel').hidden = false; $('panel').innerHTML = ''; hist();
  if (T.face) { const ok = await faces(); if (ok && !A.faces.length) toast(T.id === 'skin' ? 'Nenhum rosto encontrado. Use o Pincel + para marcar a pele.' : 'Nenhum rosto encontrado nesta foto.'); else if (A.faces.length > 1) toast('Toque nos rostos para escolher quem editar'); }
  if (A.tool !== T) return; try { await T.init?.(); } catch (e) { console.error(e); toast('Esta ferramenta não abriu. Tente de novo.'); return cancel(); }
  if (A.tool !== T) return; T.ready = true; panel(); fit(); now();
}
function leave() { const T = A.tool; if (!T) return; cancelAnimationFrame(raf); raf = 0; for (const k in T.tx) GL.free(T.tx[k]); T.tx = {}; T.ready = false; T.mk = T.tint = T.auto = T.was = null; A.tool = null; cursor = null; }
function closeTool() { leave(); if (A.W !== A.base.width || A.H !== A.base.height) sizeView(A.base.width, A.base.height); openTab(A.tab); }
function cancel() { if (work) return; const w = A.tool?.was; if (w) { setBase(w.c); A.un = w.un; A.re = []; } closeTool(); }
function apply() { const T = A.tool; if (!T || work || !T.ready) return; if (!T.live) { now(); commit(T.apply ? T.apply() : copy(A.view), T.geo); } else keep(); closeTool(); }
$('no').onclick = cancel; $('yes').onclick = apply;
function openTab(i) {
  if (work) return; leave(); A.tab = i; $('tabs').hidden = false; $('ok').hidden = true; $('tabs').innerHTML = TABS.map((t, n) => `<button data-i="${n}" class="${n === i ? 'on' : ''}">${t}</button>`).join('');
  if (i > 1) return enter(i === 2 ? FILTER : LIGHT);
  $('panel').hidden = true; $('tools').hidden = false; $('tools').innerHTML = (i === 1 ? ORDER.map(id => TOOLS.find(t => t.id === id)) : TOOLS.filter(t => t.tab === i)).map(t => !t ? '<hr>' : `<button data-id="${t.id}">${ic(t.icon)}${t.name}</button>`).join(''); $('tools').scrollLeft = 0; hist(); fit(); draw();
}
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) openTab(+b.dataset.i); };
$('tools').onclick = e => { const b = e.target.closest('button'); if (b) enter(TOOLS.find(t => t.id === b.dataset.id)); };

/* painel */
const rng = (k, label, min, max) => { const v = A.P[k], p = x => (x - min) / (max - min) * 100, z = p(Math.max(min, 0)); return `<label class="sl"><span>${label}</span><input type="range" id="r-${k}" data-k="${k}" min="${min}" max="${max}" value="${v}" style="--a:${Math.min(z, p(v))}%;--b:${Math.max(z, p(v))}%"><output>${v}</output></label>`; };
let rows = [];
function panel() {
  const T = A.tool; if (!T) return; const box = $('panel'), sc = [...box.querySelectorAll('.row')].map(r => r.scrollLeft), sig = () => rows.map(r => r.t + r.k + (r.v ?? '')).join(), n0 = sig(); rows = T.panel(A.P);
  if (A.P.none) rows = rows.filter(r => r.t === 'btns');
  const same = n0 === sig(), old = same ? [...box.querySelectorAll('.th canvas')] : [];
  box.innerHTML = rows.map((r, i) => {
    if (r.t === 'note') return `<p class="note">${r.s}</p>`;
    if (r.t === 'slider') return rng(r.k, r.label, r.min, r.max);
    if (r.t === 'text') return `<input type="text" id="f-${r.k}" data-k="${r.k}" aria-label="${r.label}" placeholder="${r.label}" value="${esc(A.P[r.k])}">`;
    if (r.t === 'btns') return `<div class="row">${r.opts.map((o, j) => `<button class="chip" data-r="${i}" data-j="${j}">${o[0]}</button>`).join('')}</div>`;
    if (r.t === 'chips') return `<div class="row">${r.opts.map((o, j) => `<button class="chip ${o[0] === A.P[r.k] ? 'on' : ''}" aria-pressed="${o[0] === A.P[r.k]}" data-r="${i}" data-j="${j}">${o[1]}</button>`).join('')}</div>`;
    if (r.t === 'sw') return `<div class="row">${r.opts.map((o, j) => { const [v, c] = Array.isArray(o) ? o : [o, o]; return `<button class="sw ${v === A.P[r.k] ? 'on' : ''}" aria-label="Cor ${j + 1}" aria-pressed="${v === A.P[r.k]}" style="background:${c}" data-r="${i}" data-j="${j}"></button>`; }).join('')}</div>`;
    if (r.t === 'thumbs') return `<div class="row">${r.opts.map((o, j) => `<button class="th ${j + (r.off || 0) === A.P[r.k] ? 'on' : ''}" data-r="${i}" data-j="${j}"><canvas width="1" height="1"></canvas>${o}</button>`).join('')}</div>`;
    const L = r.list.find(l => l[0] === A.P.param) || r.list[0]; return rng(L[0], L[1], L[3] ?? -100, 100) + (r.list.length > 1 ? `<div class="row pm">${r.list.map((l, j) => `<button class="${l === L ? 'on' : ''}" data-r="${i}" data-j="${j}">${ic(l[2])}${l[1]}<small data-v="${l[0]}">${A.P[l[0]] || ''}</small></button>`).join('')}</div>` : '');
  }).join('');
  rows.forEach(r => { if (r.t === 'thumbs') box.querySelectorAll('.th canvas').forEach((c, i) => c.replaceWith(old[i] || r.make(i))); });
  if (same) box.querySelectorAll('.row').forEach((r, i) => r.scrollLeft = sc[i] || 0);
}
$('panel').addEventListener('input', e => { const t = e.target, k = t.dataset.k; if (!k) return; if (t.type === 'range') { const v = A.P[k] = +t.value, min = +t.min, max = +t.max, p = x => (x - min) / (max - min) * 100, z = p(Math.max(min, 0)); t.style.setProperty('--a', Math.min(z, p(v)) + '%'); t.style.setProperty('--b', Math.max(z, p(v)) + '%'); t.nextElementSibling.textContent = v; const s = $('panel').querySelector(`[data-v="${k}"]`); if (s) s.textContent = v || ''; } else A.P[k] = t.value; A.quiet = t.type === 'range'; draw(); });
$('panel').addEventListener('change', () => { A.quiet = false; over(); });
$('all').addEventListener('pointerdown', e => e.stopPropagation());
$('all').onclick = () => { const T = A.tool; if (!T?.ready || work) return; if (T.solo) T.pickAll(); else { for (const f of A.faces) f.on = true; T.refaces?.(); } over(); };
$('panel').onclick = e => {
  const b = e.target.closest('[data-r]'); if (!b || work) return; const r = rows[b.dataset.r], j = +b.dataset.j; if (r.t === 'btns') return r.opts[j][1]();
  if (r.t === 'params') A.P.param = r.list[j][0]; else if (r.t === 'thumbs') { A.P[r.k] = j + (r.off || 0); if (isTab()) { const on = j > 0; $('ok').hidden = !on; $('tabs').hidden = on; $('save').hidden = on; } } else { const o = r.opts[j]; A.P[r.k] = Array.isArray(o) ? o[0] : o; }
  r.on?.(); panel(); if (r.t === 'thumbs') fit(); draw();
};

/* toque: um dedo usa a ferramenta, dois dedos dão zoom */
const pts = new Map(); let g0 = null, stroke = 0;
const loc = e => { const b = $('stage').getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, img = p => [(p[0] - A.v.x) / A.v.s, (p[1] - A.v.y) / A.v.s];
function begin(p) { const T = A.tool; stroke = 1; if (!T?.ready || work) return; if (T.down && T.down(img(p)) !== false) { stroke = 2; if (T.brush?.(A.P)) cursor = p; hist(); } }
$('stage').addEventListener('pointerdown', e => { if (work || !A.base) return; try { $('stage').setPointerCapture(e.pointerId); } catch {} pts.set(e.pointerId, loc(e)); if (pts.size === 1) { stroke = 0; g0 = { p: loc(e), v: { ...A.v } }; } else if (pts.size === 2) { finish(); stroke = 3; const [a, b] = [...pts.values()]; g0 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v: { ...A.v } }; } });
$('stage').addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return; const p = loc(e); pts.set(e.pointerId, p);
  if (pts.size === 2 && g0?.d) { const [a, b] = [...pts.values()], k = Math.hypot(a[0] - b[0], a[1] - b[1]) / g0.d, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = Math.max(A.fit * .6, Math.min(8, g0.v.s * k)), f = s / g0.v.s; A.v = { s, x: m[0] - (g0.m[0] - g0.v.x) * f, y: m[1] - (g0.m[1] - g0.v.y) * f }; place(); return; }
  if (!g0?.p) return; if (!stroke) { if (Math.hypot(p[0] - g0.p[0], p[1] - g0.p[1]) < 5) return; begin(g0.p); }
  if (stroke === 2) { if (A.tool.move && A.tool.id !== 'heal') A.tool.move(img(p)); if (cursor) cursor = p; over(); } else if (stroke === 1 && A.v.s > A.fit) { A.v.x = g0.v.x + p[0] - g0.p[0]; A.v.y = g0.v.y + p[1] - g0.p[1]; place(); }
});
function finish() { if (stroke === 2) A.tool?.up?.(); cursor = null; over(); }
function end(e) {
  if (!pts.delete(e.pointerId)) return;
  if (stroke === 0 && g0?.p && e.type === 'pointerup') { const T = A.tool, p = g0.p; let hit = null; if (T?.face && T.ready && A.faces.length > 1 && !T.brush?.(A.P)) hit = A.faces.find(f => Math.hypot(p[0] - A.v.x - f.cx * A.v.s, p[1] - A.v.y - f.cy * A.v.s) < Math.max(20, f.w * .65 * A.v.s)); if (hit) { if (T.solo) T.pickFace(hit); else { hit.on = !hit.on; T.refaces?.(); } over(); } else begin(p); }
  if (stroke === 3) { if (!pts.size) { clampView(); place(); g0 = null; } return; } finish(); if (!pts.size) g0 = null;
}
$('stage').addEventListener('pointerup', end); $('stage').addEventListener('pointercancel', end);
$('stage').addEventListener('wheel', e => { e.preventDefault(); if (!A.base) return; const p = loc(e), s = Math.max(A.fit, Math.min(8, A.v.s * Math.exp(-e.deltaY * .0015))), f = s / A.v.s; A.v = { s, x: p[0] - (p[0] - A.v.x) * f, y: p[1] - (p[1] - A.v.y) * f }; clampView(); place(); }, { passive: false });
const cmp = on => { if (!A.base || !A.orig || work) return; A.cmp = on; if (!on) return draw(); const T = A.tool, s = T && !isTab() && !T.live ? A.base : A.orig, k = Math.min(A.W / s.width, A.H / s.height), g = A.vx; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, A.W, A.H); g.drawImage(s, (A.W - s.width * k) / 2, (A.H - s.height * k) / 2, s.width * k, s.height * k); over(); };
$('cmp').onpointerdown = e => { $('cmp').setPointerCapture(e.pointerId); cmp(true); }; $('cmp').onpointerup = $('cmp').onpointercancel = () => cmp(false); $('cmp').oncontextmenu = e => e.preventDefault();
$('cmp').onkeydown = e => { if (/^( |Enter)$/.test(e.key) && !e.repeat) cmp(true); }; $('cmp').onkeyup = () => cmp(false);
$('undo').onclick = () => { step(A.un, A.re); hist(); }; $('redo').onclick = () => step(A.re, A.un);
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.target.type !== 'text') { e.preventDefault(); (e.shiftKey ? $('redo') : $('undo')).click(); } });
const ro = new ResizeObserver(() => A.base && fit()); ro.observe($('stage'));

/* salvar */
const hosted = !!window.claude?.use; let dl = null; if (hosted) window.claude.use('downloads').then(d => dl = d, () => {});
$('save').onclick = () => { const s = $('sheet'); s.hidden = false; s.innerHTML = `<div role="dialog" aria-label="Salvar foto"><h2>Salvar foto</h2><p>${A.base.width} × ${A.base.height} pixels, sem marca d’água.</p><button class="cta" data-f="jpeg">Salvar em JPG</button><button class="alt" data-f="png">Salvar em PNG</button>${!hosted && navigator.canShare ? '<button class="alt" data-f="share">Compartilhar</button>' : ''}<button data-f="x">Continuar editando</button></div>`; s.querySelector('.cta').focus(); };
$('sheet').onclick = async e => {
  const s = $('sheet'); if (e.target === s) return s.hidden = true; const f = e.target.closest('[data-f]')?.dataset.f; if (!f) return; if (f === 'x') return s.hidden = true;
  const ty = f === 'png' ? 'png' : 'jpeg'; let c = A.base; if (ty === 'jpeg') { c = el(c.width, c.height); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(A.base, 0, 0); }
  const b = await new Promise(r => c.toBlob(r, 'image/' + ty, .95)); if (!b) return toast('Não consegui gerar o arquivo'); const d = new Date(), z = n => String(n).padStart(2, '0'), name = `retoca-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.${ty === 'png' ? 'png' : 'jpg'}`;
  if (f === 'share') { const F = new File([b], name, { type: b.type }); try { await navigator.share({ files: [F] }); s.hidden = true; } catch {} return; }
  if (!hosted) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); s.hidden = true; return toast('Foto salva'); }
  if (dl) try { await dl.save({ filename: name, data: b }); s.hidden = true; return toast('Foto enviada para seus downloads'); } catch (x) { console.warn(x); }
  s.innerHTML = '<div role="dialog" aria-label="Salvar foto"><h2>Toque e segure na foto para salvar</h2><img alt="Foto editada"><button data-f="x">Voltar</button></div>'; s.querySelector('img').src = URL.createObjectURL(b);
};
if (!hosted && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
