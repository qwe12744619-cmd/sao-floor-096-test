// Serves the game from one packed file, so that this test repository stays small. MIT.
const PACK = 'upload-b0a135a305778694.gz', CACHE = 'floor-096-' + PACK, ROOT = new URL('./', self.location).href;
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', ogg: 'audio/ogg', glb: 'model/gltf-binary' };
async function unpack() {
  const packed = await fetch(ROOT + PACK, { cache: 'no-cache' });
  if (!packed.ok) throw new Error('pack ' + packed.status);
  const all = await new Response(packed.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const size = new DataView(all).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(all, 4, size))), cache = await caches.open(CACHE);
  for (const [name, at, length] of list) await cache.put(ROOT + name, new Response(all.slice(4 + size + at, 4 + size + at + length), { headers: { 'content-type': TYPES[name.split('.').pop()] ?? 'application/octet-stream' } }));
}
self.addEventListener('install', e => e.waitUntil(unpack().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('floor-096-') && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), name = u.href.startsWith(ROOT) ? u.pathname.slice(new URL(ROOT).pathname.length) : '';
  if (!/^(demos|shared)\//.test(name)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(ROOT + name + (name.endsWith('/') ? 'index.html' : ''))).then(r => r ?? new Response('not in the pack', { status: 404 })));
});
