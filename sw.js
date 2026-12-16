/* Service worker di aloneorso.github.io: rende il sito installabile e lo fa funzionare offline.
   Pagine e dati del sito: prima la rete (così gli aggiornamenti arrivano subito), se manca la rete la copia salvata.
   Font e librerie esterne (Google Fonts, cdnjs): prima la copia salvata, perché non cambiano.
   Tutto il resto (contatore accessi, Google Moduli, link esterni) passa diretto e non viene salvato.
   Il Ricettario si salva così com'è, cifrato: offline serve comunque la password.
   I dati in localStorage (diario del licoli, "Ricorda su questo dispositivo") non vengono toccati. */
const VERSIONE = "aloneorso-v10";
const PAGINE = [
  "/", "/ricettario/", "/mioricettario/", "/tabelle/", "/laboratorio/", "/glossario/", "/pizzamaker/", "/pizzamaker/gioco.js",
  "/tabelle/alimenti.json", "/manifest.webmanifest", "/unita.js",
  "/lingua/en/comune.js", "/lingua/en/home.js", "/lingua/en/mioricettario.js", "/lingua/en/pizzamaker.js",
  "/lingua/en/laboratorio.js", "/lingua/en/glossario.js", "/lingua/en/tabelle.js", "/lingua/en/alimenti.js",
  "/icone/icona.svg", "/icone/icona-192.png", "/icone/icona-512.png", "/icone/icona-maskable-192.png", "/icone/icona-maskable-512.png", "/icone/favicon-32.png", "/icone/apple-touch-icon.png"
];
const ESTERNI = [
  "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"
];
const DA_SALVARE = ["fonts.googleapis.com", "fonts.gstatic.com", "cdnjs.cloudflare.com"];
const ATTESA_RETE = 4000; // ms: con rete lenta si mostra la copia salvata

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSIONE);
    // Una risorsa che non si scarica non deve bloccare l'installazione.
    await Promise.allSettled([
      ...PAGINE.map(u => c.add(new Request(u, {cache: "reload"}))),
      ...ESTERNI.map(u => c.add(new Request(u, {mode: "cors"})))
    ]);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSIONE) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function primaLaRete(req, e) {
  const c = await caches.open(VERSIONE);
  const rete = fetch(req).then(r => {
    if (r.ok) c.put(req, r.clone());
    return r;
  });
  e.waitUntil(rete.catch(() => {}));
  const salvata = c.match(req, {ignoreSearch: true});
  try {
    return await Promise.race([
      rete,
      new Promise((_, no) => setTimeout(() => salvata.then(s => s ? no(0) : 0), ATTESA_RETE))
    ]);
  } catch {
    const s = await salvata;
    if (s) return s;
    if (req.mode === "navigate") return offline();
    return Response.error();
  }
}

async function primaLaCopia(req) {
  const c = await caches.open(VERSIONE);
  const s = await c.match(req);
  if (s) return s;
  const r = await fetch(req);
  if (r.ok || r.type === "opaque") c.put(req, r.clone());
  return r;
}

function offline() {
  return new Response(
    '<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Offline · alone.orso</title><style>body{margin:0;min-height:100svh;display:grid;place-items:center;background:#0b0f14;color:#f1f4f7;font:17px/1.5 system-ui,sans-serif;text-align:center;padding:16px}a{color:#39ff88}</style></head>' +
    '<body><div><h1>Sei offline</h1><p>Questa pagina non è ancora stata salvata sul dispositivo.</p><p><a href="/">Torna alla Home</a></p></div></body></html>',
    {headers: {"Content-Type": "text/html; charset=utf-8"}}
  );
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin) e.respondWith(primaLaRete(req, e));
  else if (DA_SALVARE.includes(u.hostname)) e.respondWith(primaLaCopia(req));
});
