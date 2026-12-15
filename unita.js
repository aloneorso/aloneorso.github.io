/* Unità di misura e formato delle date per tutto il sito alone.orso.
   Un pulsante "⚙ °C" nella barra delle pagine apre le impostazioni:
   - sistema di misura metrico decimale (g, kg, ml, l, °C: predefinito) o imperiale (oz, lb, fl oz, tazze, °F):
     i pesi si convertono nelle pagine con le dosi (Laboratorio, Pizza maker, ricettari), non nelle Tabelle (valori per 100 g);
   - temperature in gradi Celsius (°C, predefinito) o Fahrenheit (°F);
   - date come gg/mm/aaaa (predefinito), mm/gg/aaaa o aaaa-mm-gg.
   Sotto il logo alone.orso mostra l'ora (ore:minuti:secondi) e la data di adesso, nello stesso formato.
   Lingua del sito: italiano (predefinito) o inglese, con le bandierine nello stesso riquadro.
   La scelta resta sul dispositivo (localStorage "aloneorso-unita-v1").

   Traduzioni: le pagine restano scritte in italiano; per un'altra lingua questo script carica
   /lingua/<codice>/comune.js e /lingua/<codice>/<pagina>.js (dizionari "testo italiano" → traduzione,
   più regole per i testi con numeri) e traduce ciò che si vede, i testi aggiunti dopo dagli script,
   le scritte disegnate nei canvas e i messaggi alert/confirm. Per aggiungere una lingua: una voce in
   LINGUE e in UI qui sotto e la cartella lingua/<codice>/ con gli stessi file.
   Un elemento con data-no-lingua (o un iframe con data-no-lingua) non viene tradotto.

   Le pagine continuano a scrivere tutto in °C e in date italiane: questo script
   converte solo ciò che si vede (testi, anche quelli che i calcolatori riscrivono),
   i campi numerici in °C (si scrive in °F, la pagina riceve °C) e i campi data/ora,
   che il browser mostrerebbe nel formato della lingua del telefono.
   I file scaricati (Excel, .json) restano in °C e in date standard.
   Le altre pagine possono usare window.aoUnita (vedi in fondo). */
(() => {
  "use strict";
  // una volta per documento (il Ricettario riscrive la pagina con document.write dopo la password)
  // (dopo document.open l'elemento <html> è nuovo: così lo script riparte sulla pagina sbloccata)
  if (document.documentElement.hasAttribute("data-ao-unita")) return;
  document.documentElement.setAttribute("data-ao-unita", "");
  const CHIAVE = "aloneorso-unita-v1";
  const FORMATI = { gma: "gg/mm/aaaa", mga: "mm/gg/aaaa", agm: "aaaa-mm-gg" };
  // lingue del sito: per aggiungerne una, una voce qui, una in UI e la cartella lingua/<codice>/
  const LINGUE = { it: { nome: "Italiano", bandiera: "🇮🇹" }, en: { nome: "English", bandiera: "🇬🇧" } };
  let imp = { t: "C", d: "gma", l: false, lingua: "it", s: "m" };
  try { Object.assign(imp, JSON.parse(localStorage.getItem(CHIAVE) || "{}")); } catch {}
  if (imp.t !== "F") imp.t = "C";
  if (imp.s !== "i") imp.s = "m";
  if (!FORMATI[imp.d]) imp.d = "gma";
  imp.l = imp.l === true;
  if (!LINGUE[imp.lingua]) imp.lingua = "it";
  const salva = () => { try { localStorage.setItem(CHIAVE, JSON.stringify(imp)); } catch {} };

  /* ---------- lingua ---------- */
  // Testi dell'interfaccia di questo script (riquadro ⚙, orologio, luogo)
  const UI = {
    it: {
      sis: "Sistema di misura", met: "Metrico decimale", metS: "g, kg, ml, l, °C", ing: "Imperiale", ingS: "oz, lb, fl oz, tazze, °F",
      sisS: "Cambia pesi e volumi delle dosi (Laboratorio, Pizza maker, ricettari) e porta le temperature in °F; i gradi si possono poi cambiare qui sotto.",
      imp: "Impostazioni", chiudi: "Chiudi", lingua: "Lingua", temp: "Temperature", cel: "Gradi Celsius (°C)", fah: "Gradi Fahrenheit (°F)",
      date: "Date", gma: "giorno/mese/anno", mga: "mese/giorno/anno", agm: "anno-mese-giorno", luogo: "Luogo",
      luogoL: "Mostra sotto l'orologio la città in cui sono",
      luogoS: "Usa la posizione del dispositivo, solo se la permetti. Per il nome della città si manda a OpenStreetMap (Nominatim) la posizione arrotondata a circa 1 km; il sito non la salva altrove.",
      nota: "La scelta resta su questo dispositivo. I file scaricati (Excel) restano in grammi e °C.",
      linguaS: "Le ricette e i testi che scrivi tu restano come li hai scritti.",
      btnAria: "Impostazioni: lingua, sistema di misura, gradi e formato delle date",
      mostra: "📍 mostra luogo", nonTrovato: "📍 luogo non trovato", nonPermessa: "📍 posizione non permessa", nonDisp: "📍 posizione non disponibile",
      fmt: { gma: "gg/mm/aaaa", mga: "mm/gg/aaaa", agm: "aaaa-mm-gg" }
    },
    en: {
      sis: "Measurement system", met: "Metric", metS: "g, kg, ml, l, °C", ing: "Imperial (US)", ingS: "oz, lb, fl oz, cups, °F",
      sisS: "Changes the weights and volumes of the doses (Laboratory, Pizza maker, recipe books) and switches temperatures to °F; you can still change the degrees below.",
      imp: "Settings", chiudi: "Close", lingua: "Language", temp: "Temperatures", cel: "Degrees Celsius (°C)", fah: "Degrees Fahrenheit (°F)",
      date: "Dates", gma: "day/month/year", mga: "month/day/year", agm: "year-month-day", luogo: "Location",
      luogoL: "Show the city I'm in under the clock",
      luogoS: "Uses your device's location, only if you allow it. To get the city name, the location rounded to about 1 km is sent to OpenStreetMap (Nominatim); the site doesn't store it anywhere else.",
      nota: "Your choice stays on this device. Downloaded files (Excel) stay in grams, °C and Italian.",
      linguaS: "Recipes and texts you write yourself stay as you wrote them.",
      btnAria: "Settings: language, measurement system, degrees and date format",
      mostra: "📍 show location", nonTrovato: "📍 location not found", nonPermessa: "📍 location not allowed", nonDisp: "📍 location unavailable",
      fmt: { gma: "dd/mm/yyyy", mga: "mm/dd/yyyy", agm: "yyyy-mm-dd" }
    }
  };
  const ui = k => (UI[imp.lingua] || UI.it)[k] ?? UI.it[k];
  // dizionari caricati: DIZ[codice] = { testi: Map, regole: [[RegExp, sostituzione]] }
  const DIZ = {};
  const chiave = s => s.replace(/\s+/g, " ").trim();
  const NUM_L = /\d+(?:[.,]\d+)*/g;
  window.aoLinguaAggiungi = (cod, d) => {
    const z = DIZ[cod] || (DIZ[cod] = { testi: new Map(), modelli: new Map(), regole: [] });
    for (const [k, v] of Object.entries(d.testi || {})) z.testi.set(chiave(k), v);
    // modelli: testi con numeri che cambiano, scritti con # al posto di ogni numero
    // ("# g di lievito per # ore" → "# g of yeast for # hours"; #2 = il secondo numero, per cambiare l'ordine)
    for (const [k, v] of Object.entries(d.modelli || {})) z.modelli.set(chiave(k), v);
    if (d.regole) z.regole.push(...d.regole);
  };
  const PAGINE_L = { "": ["home", "alimenti"], ricettario: [], mioricettario: "mioricettario", tabelle: ["tabelle", "alimenti"], laboratorio: "laboratorio", glossario: "glossario", pizzamaker: ["pizzamaker", "laboratorio"] };
  // nella versione offline in un file solo le pagine non hanno un indirizzo: la pagina la dice window.__aoPagina
  const nomePagina = () => typeof window.__aoPagina === "string" ? window.__aoPagina.replace(/^home$/, "") : (location.pathname.split("/")[1] || "").replace(/\.html$/, "").replace(/^index$/, "");
  const pagina = () => PAGINE_L[nomePagina()] || "home";
  // pagine con dosi da cucina: lì i pesi si convertono nel sistema imperiale (non nelle Tabelle, che sono per 100 g)
  const DOSI = new Set(["laboratorio", "pizzamaker", "mioricettario", "ricettario"]);
  // l'iframe nascosto del Pizza maker legge i testi del Laboratorio in italiano: lì non si traduce
  let fuoriLingua = false;
  try { fuoriLingua = !!window.frameElement?.hasAttribute("data-no-lingua"); } catch {}
  const lingua = () => fuoriLingua ? "it" : imp.lingua;
  const traduce = () => lingua() !== "it" && !!DIZ[lingua()];
  const mancanti = new Set(); // testi senza traduzione (per chi aggiorna i dizionari: aoUnita.mancanti)
  function traduci(s) {
    if (!traduce() || !/[A-Za-zÀ-ÿ]/.test(s)) return s;
    const z = DIZ[lingua()], k = chiave(s);
    if (!k) return s;
    let t = z.testi.get(k);
    if (t == null && z.modelli.size && /\d/.test(k)) {
      const n = []; const m = z.modelli.get(k.replace(NUM_L, x => (n.push(x), "#")));
      if (m != null) { let i = 0; t = m.replace(/#(\d)?/g, (x, j) => n[j ? j - 1 : i++] ?? ""); }
    }
    if (t == null) {
      for (const [re, r] of z.regole) { re.lastIndex = 0; if (re.test(k)) { re.lastIndex = 0; t = k.replace(re, r); break; } }
    }
    if (t == null) { if (/[a-zà-ù]{3}/i.test(k) && !valori(z).has(k)) mancanti.add(k); return s; }
    const a = s.match(/^\s*/)[0], b = s.match(/\s*$/)[0];
    return a + t + b;
  }
  // testi già tradotti (le pagine a volte rileggono una scritta già tradotta): non sono "mancanti"
  const valori = z => z.v && z.v.n === z.testi.size ? z.v : (z.v = Object.assign(new Set(z.testi.values()), { n: z.testi.size }));
  // numeri all'inglese: 0,15 → 0.15 (solo virgola tra due cifre, senza spazio)
  const numeriL = s => lingua() === "en" ? s.replace(/(\d),(\d)/g, "$1.$2") : s;
  const caricati = {};
  function caricaLingua(scelta) {
    // il nome della cartella si prende solo dall'elenco LINGUE, mai dal testo salvato o dalla pagina
    const cod = Object.keys(LINGUE).find(k => k === scelta);
    if (!cod || cod === "it" || fuoriLingua) return Promise.resolve();
    const file = ["comune"].concat(pagina()); // il Pizza maker usa anche le frasi del Laboratorio
    return Promise.all(file.map(f => caricati[cod + f] || (caricati[cod + f] = new Promise(ok => {
      // versione offline: i dizionari sono già dentro il file
      if (typeof window.__aoLingua === "function") { try { window.__aoLingua(cod, f); } catch {} return ok(); }
      const sc = document.createElement("script");
      sc.src = `/lingua/${cod}/${f}.js`; sc.onload = sc.onerror = () => ok();
      document.head.append(sc);
    }))));
  }
  const mostraPagina = () => document.documentElement.classList.remove("ao-tr");

  /* ---------- numeri e conversioni ---------- */
  const num = s => parseFloat(String(s).replace(/[−–]/, "-").replace(",", "."));
  const virgola = (v, dec) => {
    const r = Math.round(v * 10 ** dec) / 10 ** dec;
    return (Object.is(r, -0) ? 0 : r).toLocaleString("it-IT", { maximumFractionDigits: dec, useGrouping: false }).replace("-", "−");
  };
  const aF = c => c * 9 / 5 + 32, aC = f => (f - 32) * 5 / 9;
  // temperatura assoluta: °F interi (come si leggono su forni e termometri)
  const fTemp = c => virgola(aF(c), 0);
  // differenza di temperatura ("ogni 8 °C"): solo ×1,8, un decimale sotto i 10 °F
  const fDelta = c => { const d = c * 1.8; return virgola(d, Math.abs(d) < 10 ? 1 : 0); };

  const N = "[+\\-−]?\\d+(?:[.,]\\d+)?";
  // "21 °C", "18–20 °C", "tra 70 e 90 °C", "da 70 a 3 °C", "−196 °C", "+4 °C"
  const RE_T = new RegExp(`(?:(${N})(\\s*(?:[–\\-]|\\be\\b|\\ba\\b|\\bo\\b|\\band\\b|\\bto\\b|\\bor\\b)\\s*))?(${N})(\\s*)°\\s?C(?![a-zA-Z])`, "g");
  const RE_SOLO = /°\s?C(?![a-zA-Z])/g;
  const PRIMA_DELTA = /(ogni|di circa|di|calore dell'impasto,|every|by about|by|dough heat,)\s*$/i;
  const DOPO_DELTA = /^\s*(a mano|con l'impastatrice|by hand|with the mixer|with a mixer)/i;

  function testoInF(s) {
    if (!s.includes("°")) return s;
    s = s.replace(RE_T, (m, a, sep, b, sp, pos, tutto) => {
      const delta = PRIMA_DELTA.test(tutto.slice(Math.max(0, pos - 30), pos)) || DOPO_DELTA.test(tutto.slice(pos + m.length, pos + m.length + 25));
      const f = delta ? fDelta : fTemp;
      return (a != null ? f(num(a)) + sep : "") + f(num(b)) + sp + "°F";
    });
    return s.replace(RE_SOLO, "°F");
  }

  /* ---------- pesi e volumi (sistema imperiale) ---------- */
  const G_OZ = 28.349523125, ML_FLOZ = 29.5735295625, ML_CUP = 236.5882365;
  const imperiale = () => !fuoriLingua && imp.s === "i" && DOSI.has(nomePagina());
  // numeri delle pagine: "1.000" (migliaia all'italiana), "0,48", "0.48"
  const NM = "\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:[.,]\\d+)?";
  const numM = s => /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) ? parseFloat(s.replace(/\./g, "").replace(",", ".")) : num(s);
  const cifre = (v, dec) => { const s = virgola(v, dec); return lingua() === "en" ? s.replace(",", ".") : s; };
  // grammi: sotto 2 libbre in once (2 decimali sotto l'oncia, 3 sotto il decimo: le dosi di lievito), sopra in libbre
  const unitaPeso = g => g / G_OZ >= 32 ? "lb" : "oz";
  const inPeso = (g, u) => u === "lb" ? cifre(g / G_OZ / 16, 2) : cifre(g / G_OZ, g / G_OZ < .1 ? 3 : g / G_OZ < 1 ? 2 : 1);
  // tazze arrotondate al quarto: 1 ½, ¾
  const FR = ["", "¼", "½", "¾"];
  const tazze = ml => { const q = Math.round(ml / ML_CUP * 4); if (!q) return ""; const i = Math.floor(q / 4), f = FR[q % 4]; return (i ? i + (f ? " " + f : "") : f) + (q === 4 ? (lingua() === "en" ? " cup" : " tazza") : (lingua() === "en" ? " cups" : " tazze")); };
  const RE_M = new RegExp(`(?:(${NM})(\\s*(?:[–\\-]|\\be\\b|\\ba\\b|\\bo\\b|\\band\\b|\\bto\\b|\\bor\\b)\\s*))?(${NM})(\\s*)(kg|g|ml|l)(?![\\p{L}\\d/])`, "gu");
  const RE_UM = /\((?:g|kg|grammi|grams)(?: (?:o|or) ml)?\)/g;
  function testoImperiale(s) {
    if (!/\d\s*(?:k?g|m?l)\b|\(/.test(s)) return s;
    s = s.replace(RE_M, (m, a, sep, b, sp, u) => {
      const k = u === "kg" ? 1000 : u === "l" ? 1000 : 1, liq = u === "ml" || u === "l";
      const vb = numM(b) * k, va = a != null ? numM(a) * k : null;
      if (liq) {
        const fl = x => cifre(x / ML_FLOZ, x / ML_FLOZ < 10 ? 1 : 0);
        const tz = va == null && vb >= 60 ? ` (${tazze(vb)})` : "";
        return (va != null ? fl(va) + sep : "") + fl(vb) + sp + "fl oz" + tz;
      }
      const un = unitaPeso(Math.max(vb, va || 0));
      return (va != null ? inPeso(va, un) + sep : "") + inPeso(vb, un) + sp + un;
    });
    return s.replace(RE_UM, "(oz)");
  }

  /* ---------- date ---------- */
  const due = n => String(n).padStart(2, "0");
  function data(g, m, a) {
    g = due(g); m = due(m);
    return imp.d === "mga" ? `${m}/${g}/${a}` : imp.d === "agm" ? `${a}-${m}-${g}` : `${g}/${m}/${a}`;
  }
  // date numeriche scritte dalle pagine in italiano (giorno/mese/anno)
  const RE_D = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g;
  const testoDate = s => s.replace(RE_D, (m, g, me, a) => (+g > 31 || +me > 12) ? m : data(g, me, a));
  const converti = s => {
    if (traduce()) s = numeriL(traduci(s));
    if (imp.t === "F") s = testoInF(s);
    if (imperiale()) s = testoImperiale(s);
    if (imp.d !== "gma") s = testoDate(s);
    return s;
  };

  /* ---------- testi della pagina ---------- */
  const orig = new WeakMap(); // nodo -> {s: testo originale, o: testo mostrato}
  const SALTA = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE", "SVG"]);
  const saltaEl = el => { for (; el; el = el.parentElement) { if (SALTA.has(el.tagName) || el.isContentEditable || el.hasAttribute("data-no-unita") || el.hasAttribute("data-no-lingua")) return true; } return false; };
  function nodo(t) {
    const r = orig.get(t);
    let s = t.nodeValue;
    if (r && s === r.o) s = r.s;           // già convertito da noi: riparti dall'originale
    const o = converti(s);
    if (o !== s || r) { orig.set(t, { s, o }); if (t.nodeValue !== o) t.nodeValue = o; }
  }
  function albero(root) {
    if (root.nodeType === 3) { if (!saltaEl(root.parentElement)) nodo(root); return; }
    if (root.nodeType !== 1 || saltaEl(root)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (/[°\/]/.test(n.nodeValue) || (imperiale() && /\d|\(/.test(n.nodeValue)) || orig.has(n) || (traduce() && /[A-Za-zÀ-ÿ]|\d,\d/.test(n.nodeValue))) && !saltaEl(n.parentElement) ? 1 : 3
    });
    const l = []; for (let n; (n = w.nextNode());) l.push(n);
    l.forEach(nodo);
    attributi(root);
    root.querySelectorAll?.("input[type=number],input[readonly],input[type=date],input[type=datetime-local]").forEach(campo);
  }

  /* ---------- attributi (placeholder, title, aria-label, alt, etichette dei gruppi) ---------- */
  const ATTR = ["placeholder", "title", "aria-label", "alt", "label"];
  const SEL_ATTR = ATTR.map(a => `[${a}]`).join(",") + ",input[type=button],input[type=submit]";
  const origA = new WeakMap(); // elemento -> { attributo: [originale, mostrato] }
  function attr1(el, a) {
    const v = el.getAttribute(a); if (v == null) return;
    const m = origA.get(el); let s = v;
    if (m && m[a] && v === m[a][1]) s = m[a][0];
    const t = traduce() ? numeriL(traduci(s)) : s;
    if (t !== s || (m && m[a])) { const n = m || {}; n[a] = [s, t]; origA.set(el, n); if (v !== t) el.setAttribute(a, t); }
  }
  function attributi(root) {
    if (root.nodeType !== 1 || saltaEl(root)) return;
    const l = root.matches(SEL_ATTR) ? [root] : [];
    root.querySelectorAll(SEL_ATTR).forEach(e => l.push(e));
    for (const el of l) {
      if (saltaEl(el)) continue;
      for (const a of ATTR) if (a !== "label" || el.tagName === "OPTGROUP") attr1(el, a);
      if (el.tagName === "INPUT" && (el.type === "button" || el.type === "submit")) attr1(el, "value");
    }
  }
  // titolo della scheda del browser
  let titoloIt = null, titoloMostrato = null;
  function titolo() {
    if (document.title !== titoloMostrato) titoloIt = document.title;
    titoloMostrato = traduce() ? numeriL(traduci(titoloIt)) : titoloIt;
    if (document.title !== titoloMostrato) document.title = titoloMostrato;
  }
  // scritte nei canvas (il cubo del gusto, il licoli al microscopio) e messaggi del browser
  window.aoTraduciTesto = t => traduce() && typeof t === "string" ? numeriL(traduci(t)) : t;
  (() => {
    if (window.aoTraduciCanvas) return; // una volta sola per finestra (vale l'ultima aoTraduciTesto)
    window.aoTraduciCanvas = true;
    const P = window.CanvasRenderingContext2D?.prototype;
    if (P) for (const f of ["fillText", "strokeText", "measureText"]) {
      const o = P[f];
      P[f] = function (t, ...a) { return o.call(this, window.aoTraduciTesto(t), ...a); };
    }
    for (const f of ["alert", "confirm", "prompt"]) {
      const o = window[f];
      if (typeof o === "function") window[f] = function (t, ...a) { return o.call(window, window.aoTraduciTesto(t), ...a); };
    }
  })();

  /* ---------- campi numerici in °C o in grammi ---------- */
  // Un campo numerico con etichetta in °C: in °F se ne mostra una copia in °F
  // e la pagina continua a ricevere °C nel campo vero (nascosto).
  // Allo stesso modo un campo in grammi ("Farina (g)", "Acqua (g o ml)") nel sistema imperiale si mostra in once.
  const copie = new Map();
  // testo originale (italiano) dell'etichetta del campo, senza le voci delle tendine
  function testoEtichetta(inp) {
    const l = inp.closest("label") || (inp.id && document.querySelector(`label[for="${CSS.escape(inp.id)}"]`));
    if (!l) return "";
    const w = document.createTreeWalker(l, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest("select,output,button") ? 3 : 1 });
    const t = []; for (let n; (n = w.nextNode());) t.push(orig.get(n)?.s ?? n.nodeValue);
    return t.join(" ");
  }
  const CONV = {
    C: { a: c => Math.round(aF(c) * 10) / 10, da: f => Math.round(aC(f) * 10) / 10, on: () => imp.t === "F" },
    g: { a: g => { const o = g / G_OZ, k = o < .1 ? 1000 : 100; return Math.round(o * k) / k; }, da: o => Math.round(o * G_OZ * 10) / 10, on: () => imperiale() }
  };
  function unitaCampo(inp) {
    const t = testoEtichetta(inp);
    if (/°\s?C(?![a-zA-Z])/.test(t)) return inp.readOnly ? null : "C";
    if (DOSI.has(nomePagina()) && /\((?:g|kg)(?: o ml)?\)/.test(t)) return "g";
    return null;
  }
  function campo(inp) {
    if (inp.type === "date" || inp.type === "datetime-local") return campoData(inp);
    if (!(inp.type === "number" || inp.readOnly) || inp.dataset.aoCopia || copie.has(inp)) return;
    const u = unitaCampo(inp); if (!u) return;
    const K = CONV[u];
    const c = inp.cloneNode(false);
    c.removeAttribute("id"); c.removeAttribute("name");
    c.dataset.aoCopia = "1";
    if (c.type === "number") c.step = "any";
    ["min", "max"].forEach(k => { if (inp.getAttribute(k) !== null) c.setAttribute(k, Math.round(K.a(+inp.getAttribute(k)))); });
    const ph = p => p ? p.replace(new RegExp(NM), x => String(K.a(numM(x)))) : p;
    let ultimo = null, ultimoPh = null;
    const daVero = () => {
      if (inp.placeholder !== ultimoPh) { ultimoPh = inp.placeholder; const p = ph(inp.placeholder); if (p) c.placeholder = p; else c.removeAttribute("placeholder"); }
      if (inp.value === ultimo) return; ultimo = inp.value;
      if (document.activeElement === c) return;
      c.value = inp.value === "" || isNaN(numM(inp.value)) ? inp.value : String(K.a(numM(inp.value)));
    };
    c.addEventListener("input", () => {
      inp.value = c.value === "" ? "" : String(K.da(num(c.value)));
      ultimo = inp.value;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    });
    c.addEventListener("change", () => inp.dispatchEvent(new Event("change", { bubbles: true })));
    inp.after(c);
    copie.set(inp, { c, daVero, K });
    applicaCampo(inp);
  }
  function applicaCampo(inp) {
    const k = copie.get(inp); if (!k) return;
    const f = k.K.on();
    inp.hidden = f; k.c.hidden = !f;
    if (f) k.daVero();
  }

  /* ---------- campi data e ora ---------- */
  // Il browser mostra i campi data nel formato della lingua del telefono (spesso mm/gg/aaaa):
  // sopra il campo si scrive la data nel formato scelto; toccandolo si apre il selettore di sempre.
  const campiData = new Map();
  const WK = CSS.supports?.("selector(::-webkit-datetime-edit)");
  function campoData(inp) {
    if (campiData.has(inp)) return;
    const sopra = document.createElement("span");
    sopra.className = "ao-dtv"; sopra.setAttribute("aria-hidden", "true");
    const cs = getComputedStyle(inp);
    sopra.style.font = cs.font;
    sopra.style.paddingLeft = `calc(${cs.paddingLeft} + ${cs.borderLeftWidth} + 1px)`;
    const box = document.createElement("span");
    box.className = "ao-dt" + (cs.display === "block" ? " ao-blk" : "");
    box.style.marginTop = cs.marginTop; inp.style.marginTop = "0";
    inp.before(box); box.append(inp, sopra);
    inp.classList.add(WK ? "ao-dti" : "ao-dti-ff");
    const k = { sopra, v: null, tocca: null };
    inp.addEventListener("focus", () => box.classList.add("ao-su"));
    inp.addEventListener("blur", () => box.classList.remove("ao-su"));
    campiData.set(inp, k);
    scriviData(inp, true);
  }
  function scriviData(inp, forza) {
    const k = campiData.get(inp); if (!k) return;
    if (!forza && k.v === inp.value + imp.d) return;
    k.v = inp.value + imp.d;
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?/.exec(inp.value);
    const ora = inp.type === "datetime-local";
    k.sopra.classList.toggle("ao-vuoto", !m);
    k.sopra.textContent = m ? data(m[3], m[2], m[1]) + (ora && m[4] ? ", " + m[4] : "")
      : FORMATI[imp.d] + (ora ? ", hh:mm" : "");
  }
  setInterval(() => {
    campiData.forEach((k, inp) => inp.isConnected ? scriviData(inp) : campiData.delete(inp));
    copie.forEach((k, inp) => inp.isConnected ? k.daVero() : (k.c.remove(), copie.delete(inp)));
  }, 400);

  /* ---------- pannello delle impostazioni ---------- */
  const CSS_AO = `
.ao-btn{all:unset;box-sizing:border-box;cursor:pointer;color:#f1f4f7;font:600 15px Barlow,system-ui,sans-serif;min-height:44px;padding:0 12px;display:inline-flex;align-items:center;gap:6px;margin-left:auto;border-bottom:3px solid transparent}
.ao-btn:hover{color:#39ff88}.ao-btn:focus-visible{outline:3px solid #39ff88;outline-offset:-3px}
.ao-btn.ao-float{position:fixed;right:10px;bottom:10px;z-index:99998;margin:0;background:#0b0f14;border-radius:999px;min-height:40px;border:0}
.ao-pan{position:fixed;z-index:99999;left:10px;top:56px;width:min(320px,calc(100vw - 20px));box-sizing:border-box;padding:16px;border-radius:12px;background:#0b0f14;color:#f1f4f7;border:1px solid #2b333d;box-shadow:0 10px 30px #0008;font:15px/1.4 Barlow,system-ui,sans-serif}
.ao-pan[hidden]{display:none}
.ao-pan h2{margin:0 0 10px;font-size:18px}
.ao-pan fieldset{border:0;margin:0 0 12px;padding:0}
.ao-pan legend{font-weight:600;padding:0;margin-bottom:6px}
.ao-pan .ao-flag{font-size:20px;line-height:1}
.ao-pan label{display:flex;align-items:center;gap:8px;min-height:36px;cursor:pointer}
.ao-pan input{accent-color:#39ff88;width:18px;height:18px;margin:0}
.ao-pan small{display:block;opacity:.7;font-size:13px}
.ao-pan .ao-x{all:unset;cursor:pointer;position:absolute;top:8px;right:10px;font-size:22px;line-height:1;padding:4px 8px}
.ao-pan .ao-x:focus-visible{outline:2px solid #39ff88}
.ao-dt{position:relative;display:inline-block}.ao-dt.ao-blk{display:block}
.ao-dtv{position:absolute;inset:0;display:flex;align-items:center;pointer-events:none;white-space:nowrap;overflow:hidden;color:inherit}
.ao-dtv.ao-vuoto{opacity:.55}
.ao-dt.ao-su .ao-dtv{display:none}
.ao-dt:not(.ao-su) .ao-dti::-webkit-datetime-edit{opacity:0}
.ao-dt:not(.ao-su) .ao-dti::-webkit-date-and-time-value{opacity:0}
.ao-dt:not(.ao-su) .ao-dti-ff{color:transparent}
.ao-logo{display:flex;flex-direction:column;align-items:stretch;gap:6px;flex:none}
.ao-ora{text-align:center;color:#f1f4f7;font:600 14px/1.2 ui-monospace,"JetBrains Mono",Menlo,Consolas,monospace;font-variant-numeric:tabular-nums;letter-spacing:.02em;white-space:nowrap}
.ao-ora b{color:#39ff88;font-weight:600}
.ao-dove{text-align:center;color:#f1f4f7;font:500 13px/1.2 Barlow,system-ui,sans-serif;opacity:.9;min-height:1.2em;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ao-dovebtn{all:unset;cursor:pointer;color:#f1f4f7;opacity:.75;font:inherit;text-decoration:underline;text-underline-offset:2px}
.ao-dovebtn:hover{opacity:1;color:#39ff88}.ao-dovebtn:focus-visible{outline:2px solid #39ff88;outline-offset:2px}
@media print{.ao-btn,.ao-pan{display:none!important}}`;

  let btn, pan;
  function etichetta() {
    btn.textContent = `⚙ ${LINGUE[imp.lingua].bandiera} °${imp.t}${imp.s === "i" ? " oz" : ""}`;
    btn.title = `${ui("imp")}: ${LINGUE[imp.lingua].nome}, ${ui(imp.s === "i" ? "ing" : "met")}, °${imp.t}, ${ui("fmt")[imp.d]}`;
    btn.setAttribute("aria-label", ui("btnAria"));
  }
  // contenuto del riquadro, nella lingua scelta (si riscrive quando la lingua cambia)
  function riquadro() {
    const sc = pan && !pan.hidden;
    pan.setAttribute("aria-label", ui("imp"));
    pan.innerHTML = `<button type="button" class="ao-x" aria-label="${ui("chiudi")}">×</button><h2>${ui("imp")}</h2>
<fieldset class="ao-lin"><legend>${ui("lingua")}</legend>
${Object.entries(LINGUE).map(([k, v]) => `<label lang="${k}"><input type="radio" name="ao-g" value="${k}"> <span class="ao-flag" aria-hidden="true">${v.bandiera}</span> ${v.nome}</label>`).join("\n")}
<small>${ui("linguaS")}</small></fieldset>
<fieldset><legend>${ui("sis")}</legend>
<label><input type="radio" name="ao-s" value="m"> ${ui("met")} <small>${ui("metS")}</small></label>
<label><input type="radio" name="ao-s" value="i"> ${ui("ing")} <small>${ui("ingS")}</small></label>
<small>${ui("sisS")}</small></fieldset>
<fieldset><legend>${ui("temp")}</legend>
<label><input type="radio" name="ao-t" value="C"> ${ui("cel")}</label>
<label><input type="radio" name="ao-t" value="F"> ${ui("fah")}</label></fieldset>
<fieldset><legend>${ui("date")}</legend>
<label><input type="radio" name="ao-d" value="gma"> ${ui("gma")} <small>31/12/2026</small></label>
<label><input type="radio" name="ao-d" value="mga"> ${ui("mga")} <small>12/31/2026</small></label>
<label><input type="radio" name="ao-d" value="agm"> ${ui("agm")} <small>2026-12-31</small></label></fieldset>
<fieldset><legend>${ui("luogo")}</legend>
<label><input type="checkbox" name="ao-l"> ${ui("luogoL")}</label>
<small>${ui("luogoS")}</small></fieldset>
<small>${ui("nota")}</small>`;
    pan.querySelector(`[name=ao-g][value=${imp.lingua}]`).checked = true;
    pan.querySelector(`[name=ao-s][value=${imp.s}]`).checked = true;
    pan.querySelector(`[name=ao-t][value=${imp.t}]`).checked = true;
    pan.querySelector(`[name=ao-d][value=${imp.d}]`).checked = true;
    pan.querySelector("[name=ao-l]").checked = imp.l;
    if (!("geolocation" in navigator)) pan.querySelector("[name=ao-l]").closest("fieldset").hidden = true;
    pan.querySelector(".ao-x").addEventListener("click", () => { apriPan(false); btn.focus(); });
    if (sc) pan.querySelector("[name=ao-g]:checked").focus({ preventScroll: true });
  }
  let apriPan = () => {};
  function interfaccia() {
    if (btn && btn.isConnected) return;
    if (!document.getElementById("ao-unita-css")) {
      const st = document.createElement("style"); st.id = "ao-unita-css"; st.textContent = CSS_AO;
      document.head.append(st);
    }
    btn = document.createElement("button");
    btn.type = "button"; btn.className = "ao-btn"; btn.setAttribute("data-no-unita", "");
    btn.setAttribute("aria-haspopup", "dialog"); btn.setAttribute("aria-expanded", "false");
    const nav = document.querySelector(".nav .in, nav .in, .nav");
    if (nav) nav.append(btn); else { btn.classList.add("ao-float"); document.body.append(btn); }
    etichetta();
    pan = document.createElement("div");
    pan.className = "ao-pan"; pan.hidden = true; pan.setAttribute("role", "dialog");
    pan.setAttribute("data-no-unita", "");
    document.body.append(pan);
    riquadro();
    pan.addEventListener("change", e => {
      if (e.target.name === "ao-g") {
        if (!LINGUE[e.target.value]) return;
        imp.lingua = e.target.value; salva();
        document.documentElement.lang = lingua();
        riquadro(); etichetta(); mostraLuogo(ultimoLuogo);
        caricaLingua(imp.lingua).then(aggiorna);
        return;
      }
      // il sistema imperiale porta con sé i °F, quello metrico i °C (i gradi restano poi cambiabili)
      if (e.target.name === "ao-s") { imp.s = e.target.value === "i" ? "i" : "m"; imp.t = imp.s === "i" ? "F" : "C"; pan.querySelector(`[name=ao-t][value=${imp.t}]`).checked = true; }
      if (e.target.name === "ao-t") imp.t = e.target.value;
      if (e.target.name === "ao-d") imp.d = e.target.value;
      if (e.target.name === "ao-l") { imp.l = e.target.checked; if (imp.l) luogo(true); else spegniLuogo(); }
      salva();
      aggiorna();
    });
    const apri = apriPan = v => {
      pan.hidden = !v; btn.setAttribute("aria-expanded", String(v));
      if (v) {
        // se sotto il pulsante non c'è posto, prima si fa scorrere un po' la pagina
        const r = btn.getBoundingClientRect(), manca = r.bottom + 6 + pan.offsetHeight + 10 - innerHeight;
        if (manca > 0 && !btn.classList.contains("ao-float")) scrollBy({ top: Math.min(manca, r.top - 10), behavior: "instant" });
        posiziona(); pan.querySelector("input:checked").focus({ preventScroll: true });
      }
    };
    // il riquadro si apre attaccato al pulsante: sotto, allineato al suo bordo sinistro
    // (sopra se sotto non c'è posto), sempre dentro lo schermo
    const posiziona = () => {
      const r = btn.getBoundingClientRect(), w = pan.offsetWidth, h = pan.offsetHeight;
      pan.style.left = Math.max(10, Math.min(r.left, innerWidth - w - 10)) + "px";
      pan.style.top = (r.bottom + 6 + h <= innerHeight - 10 || r.top - 6 - h < 10 ? Math.max(10, Math.min(r.bottom + 6, innerHeight - h - 10)) : r.top - 6 - h) + "px";
    };
    addEventListener("resize", () => { if (!pan.hidden) posiziona(); });
    addEventListener("scroll", () => { if (!pan.hidden) posiziona(); }, { passive: true });
    btn.addEventListener("click", () => apri(pan.hidden));
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !pan.hidden) { apri(false); btn.focus(); } });
    document.addEventListener("click", e => { if (!pan.hidden && !pan.contains(e.target) && e.target !== btn) apri(false); });
  }

  /* ---------- orologio sotto il logo ---------- */
  // ore:minuti:secondi e data di adesso, nel formato scelto, su ogni pagina che ha il logo
  let ora;
  function orologio() {
    if (ora && ora.isConnected) return;
    const logo = document.querySelector(".logo");
    if (!logo) return;
    const box = document.createElement("div");
    box.className = "ao-logo";
    logo.before(box); box.append(logo);
    ora = document.createElement("time");
    ora.className = "ao-ora"; ora.setAttribute("data-no-unita", "");
    box.append(ora);
    dove = document.createElement("div");
    dove.className = "ao-dove"; dove.setAttribute("data-no-unita", "");
    box.append(dove);
    segna(); luogo(false);
  }

  /* ---------- luogo (solo se chi visita lo chiede) ---------- */
  // Con il permesso si legge la posizione, la si arrotonda a 2 decimali (circa 1 km) e si chiede
  // il nome del posto a Nominatim di OpenStreetMap (gratuito, senza chiave). Il nome resta in
  // memoria sul dispositivo per 30 minuti, così le altre pagine non richiedono di nuovo.
  const CHIAVE_LUOGO = "aloneorso-luogo-v1";
  let dove, cercando = false, ultimoLuogo = "";
  function mostraLuogo(nome) {
    if (!dove) return;
    dove.replaceChildren();
    ultimoLuogo = nome;
    if (nome) { dove.textContent = "📍 " + nome; return; }
    if (imp.l || !("geolocation" in navigator)) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "ao-dovebtn"; b.textContent = ui("mostra");
    b.addEventListener("click", () => { imp.l = true; salva(); const c = pan?.querySelector("[name=ao-l]"); if (c) c.checked = true; luogo(true); });
    dove.append(b);
  }
  function spegniLuogo() { try { localStorage.removeItem(CHIAVE_LUOGO); } catch {} mostraLuogo(""); }
  function luogo(chiesto) {
    if (!dove) return;
    if (!imp.l) return mostraLuogo("");
    let c = null; try { c = JSON.parse(localStorage.getItem(CHIAVE_LUOGO) || "null"); } catch {}
    if (c && c.nome && Date.now() - c.t < 30 * 60e3) return mostraLuogo(c.nome);
    if (c && c.nome) mostraLuogo(c.nome); else dove.textContent = "📍 …";
    if (cercando || !("geolocation" in navigator)) return;
    cercando = true;
    navigator.geolocation.getCurrentPosition(async p => {
      const la = p.coords.latitude.toFixed(2), lo = p.coords.longitude.toFixed(2);
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=${lingua()}&lat=${la}&lon=${lo}`, { referrerPolicy: "origin" });
        const j = await r.json(), a = j.address || {};
        const nome = a.city || a.town || a.village || a.municipality || a.county || a.state || j.name || "";
        if (!nome) throw 0;
        try { localStorage.setItem(CHIAVE_LUOGO, JSON.stringify({ nome, t: Date.now() })); } catch {}
        if (imp.l) mostraLuogo(nome);
      } catch { if (imp.l) dove.textContent = c?.nome ? "📍 " + c.nome : ui("nonTrovato"); }
      cercando = false;
    }, err => {
      cercando = false;
      if (err.code === 1) { imp.l = false; salva(); const k = pan?.querySelector("[name=ao-l]"); if (k) k.checked = false; spegniLuogo(); if (chiesto) dove.textContent = ui("nonPermessa"); }
      else dove.textContent = c?.nome ? "📍 " + c.nome : ui("nonDisp");
    }, { maximumAge: 30 * 60e3, timeout: 15000, enableHighAccuracy: false });
  }
  function segna() {
    if (!ora) return;
    const d = new Date();
    ora.dateTime = d.toISOString();
    ora.innerHTML = `<b>${due(d.getHours())}:${due(d.getMinutes())}:${due(d.getSeconds())}</b> · ${data(d.getDate(), d.getMonth() + 1, d.getFullYear())}`;
  }
  (function batti() { segna(); setTimeout(batti, 1000 - Date.now() % 1000 + 5); })();

  function aggiorna() {
    etichetta(); segna();
    albero(document.body); titolo();
    copie.forEach((k, inp) => applicaCampo(inp));
    campiData.forEach((k, inp) => scriviData(inp, true));
    document.dispatchEvent(new CustomEvent("ao-unita", { detail: { ...imp } }));
  }

  /* ---------- testi che le pagine aggiungono dopo ---------- */
  let inCoda = new Set(), atteso = false;
  const mo = new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === "characterData") inCoda.add(m.target);
      else if (m.type === "attributes") { if (traduce() || origA.has(m.target)) inCoda.add(m.target); }
      else m.addedNodes.forEach(n => inCoda.add(n));
    }
    if (!atteso) { atteso = true; queueMicrotask(() => { atteso = false; const l = inCoda; inCoda = new Set(); l.forEach(n => n.isConnected && albero(n)); interfaccia(); orologio(); });
    if (traduce() || titoloMostrato !== null) titolo(); }
  });

  function avvia() {
    if (!document.body) return;
    document.documentElement.lang = lingua();
    interfaccia(); orologio();
    const via = () => {
      mancanti.clear(); // quelli segnati prima che arrivassero i dizionari non contano
      albero(document.body); titolo();
      mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR.concat("value") });
      mostraPagina();
      // le pagine che scrivono numeri da sole (tabella delle dosi in once) ricalcolano con le impostazioni pronte
      if (imp.s === "i" || lingua() !== "it") document.dispatchEvent(new CustomEvent("ao-unita", { detail: { ...imp } }));
    };
    if (lingua() === "it") via();
    else {
      // in attesa del dizionario la pagina resta nascosta (al massimo 2,5 secondi)
      setTimeout(mostraPagina, 2500);
      caricaLingua(lingua()).then(() => { etichetta(); via(); });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", avvia); else avvia();

  /* ---------- per le pagine ---------- */
  const K_OZ = g => { const o = g / G_OZ; return Math.round(o * (o < 1 ? 100 : 10)) / (o < 1 ? 100 : 10); };
  window.aoUnita = {
    get temperatura() { return imp.t; },         // "C" o "F"
    get misura() { return imperiale() ? "i" : "m"; }, // "m" metrico, "i" imperiale (solo sulle pagine con le dosi)
    get formatoData() { return FORMATI[imp.d]; }, // "gg/mm/aaaa", "mm/gg/aaaa", "aaaa-mm-gg"
    get lingua() { return lingua(); },            // "it", "en"
    t: s => converti(String(s)),                  // traduce (e converte) un testo scritto in italiano
    tr: s => traduci(String(s)),                 // solo la traduzione (per le regole dei dizionari)
    mancanti,
    gradi: c => imp.t === "F" ? fTemp(c) + " °F" : virgola(c, 1) + " °C",
    once: g => K_OZ(g),                          // grammi → numero in once (2 decimali sotto 1 oz, poi 1)
    data: d => { d = new Date(d); return data(d.getDate(), d.getMonth() + 1, d.getFullYear()); },
    converti
  };
})();
