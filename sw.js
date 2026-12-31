// Guarda o app no aparelho para abrir sem internet depois da primeira visita.
// Ao trocar qualquer arquivo de vendor/ ou models/, aumente o número da versão.
const V = 'retoca-v1';
const CORE = ['./', 'style.css', 'gl.js', 'inpaint.js', 'face.js', 'tools.js', 'beauty.js', 'app.js', 'manifest.webmanifest', 'icone.svg', 'icone.png', 'capa.jpg'];
const BIG = ['vendor/vision_bundle.mjs', 'vendor/vision_wasm_internal.js', 'vendor/vision_wasm_internal.wasm', 'models/face_landmarker.task', 'models/hair_segmenter.tflite', 'models/selfie_segmenter.tflite', 'models/pose_landmarker_lite.task'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(V);
  await c.addAll(CORE);
  await Promise.allSettled(BIG.map(f => c.add(f))); // um arquivo grande que falhe não impede a instalação
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('retoca-') && k !== V) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), own = u.origin === location.origin;
  if (r.method !== 'GET' || !(own || /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))) return;
  const fixed = !own || /\/(vendor|models)\//.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(V), hit = await c.match(r, { ignoreSearch: own });
    if (fixed && hit) return hit; // arquivos grandes e fontes: usa o que já está guardado
    try {
      const n = await fetch(r);
      if (n.ok || n.type === 'opaque') e.waitUntil(c.put(r, n.clone()).catch(() => {}));
      return n;
    } catch (x) {
      const h = hit || (r.mode === 'navigate' && await c.match('./'));
      if (h) return h;
      throw x;
    }
  })());
});
