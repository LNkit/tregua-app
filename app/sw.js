// Aumente a versão a cada mudança publicada.
const V = 'tregua-8';
const ARQ = ['./','index.html','app.css','manifest.webmanifest','js/app.js','js/motor.js','js/catalogo.js','js/dados.js','js/relatorio.js','js/cabeca.js','js/perguntas.js','js/cripto.js','js/apoio.js','icones/nome.svg','icones/simbolo.svg','icones/icone-192.png','icones/icone-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(ARQ.map(u => new Request(u, { cache:'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(caches.match(e.request, { ignoreSearch:true }).then(r => r || fetch(e.request))); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type:'window' }).then(c => c[0] ? c[0].focus() : clients.openWindow('./'))); });
