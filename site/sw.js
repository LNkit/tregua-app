// Desliga o service worker antigo, de quando o app ficava na raiz do endereço (versões até tregua-6).
// Sem isto, quem tinha o app instalado continuaria preso na versão antiga guardada no celular.
// Este arquivo substitui aquele: ele apaga o cache antigo e se desinstala. Na próxima abertura,
// a pessoa vê a landing, com o botão "Abrir o Trégua" para o app novo, em app/.
// Os registros não se perdem, porque ficam no mesmo endereço (mesma origem).
// A landing não registra este arquivo: ele só chega a quem já tinha o service worker antigo.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (/^tregua-[1-6]$/.test(k)) await caches.delete(k);
  await self.registration.unregister();
})()));
