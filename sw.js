// Service worker mínimo: permite instalar a app no ecrã inicial.
// Não guarda dados em cache: a app precisa de internet para funcionar.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
