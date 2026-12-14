/* Unità di misura e formato delle date per tutto il sito alone.orso.
   Un pulsante "⚙ °C" nella barra delle pagine apre le impostazioni:
   - temperature in gradi Celsius (°C, predefinito) o Fahrenheit (°F);
   - date come gg/mm/aaaa (predefinito), mm/gg/aaaa o aaaa-mm-gg.
   La scelta resta sul dispositivo (localStorage "aloneorso-unita-v1").

   Le pagine continuano a scrivere tutto in °C e in date italiane: questo script
   converte solo ciò che si vede (testi, anche quelli che i calcolatori riscrivono),
   i campi numerici in °C (si scrive in °F, la pagina riceve °C) e i campi data/ora,
   che il browser mostrerebbe nel formato della lingua del telefono.
   I file scaricati (Excel, .json) restano in °C e in date standard.
   Le altre pagine possono usare window.aoUnita (vedi in fondo). */
(() => {
  "use strict";
  // una volta per documento (il Ricettario riscrive la pagina con document.write dopo la password)
  if (document.aoUnita) return;
  document.aoUnita = true;
  const CHIAVE = "aloneorso-unita-v1";
  const FORMATI = { gma: "gg/mm/aaaa", mga: "mm/gg/aaaa", agm: "aaaa-mm-gg" };
  let imp = { t: "C", d: "gma" };
  try { Object.assign(imp, JSON.parse(localStorage.getItem(CHIAVE) || "{}")); } catch {}
  if (imp.t !== "F") imp.t = "C";
  if (!FORMATI[imp.d]) imp.d = "gma";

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
  const RE_T = new RegExp(`(?:(${N})(\\s*(?:[–\\-]|\\be\\b|\\ba\\b|\\bo\\b)\\s*))?(${N})(\\s*)°\\s?C(?![a-zA-Z])`, "g");
  const RE_SOLO = /°\s?C(?![a-zA-Z])/g;
  const PRIMA_DELTA = /(ogni|di circa|di|calore dell'impasto,)\s*$/i;
  const DOPO_DELTA = /^\s*(a mano|con l'impastatrice)/i;

  function testoInF(s) {
    if (!s.includes("°")) return s;
    s = s.replace(RE_T, (m, a, sep, b, sp, pos, tutto) => {
      const delta = PRIMA_DELTA.test(tutto.slice(Math.max(0, pos - 30), pos)) || DOPO_DELTA.test(tutto.slice(pos + m.length, pos + m.length + 25));
      const f = delta ? fDelta : fTemp;
      return (a != null ? f(num(a)) + sep : "") + f(num(b)) + sp + "°F";
    });
    return s.replace(RE_SOLO, "°F");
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
    if (imp.t === "F") s = testoInF(s);
    if (imp.d !== "gma") s = testoDate(s);
    return s;
  };

  /* ---------- testi della pagina ---------- */
  const orig = new WeakMap(); // nodo -> {s: testo originale, o: testo mostrato}
  const SALTA = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE", "SVG"]);
  const saltaEl = el => { for (; el; el = el.parentElement) { if (SALTA.has(el.tagName) || el.isContentEditable || el.hasAttribute("data-no-unita")) return true; } return false; };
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
      acceptNode: n => (/[°\/]/.test(n.nodeValue) || orig.has(n)) && !saltaEl(n.parentElement) ? 1 : 3
    });
    const l = []; for (let n; (n = w.nextNode());) l.push(n);
    l.forEach(nodo);
    root.querySelectorAll?.("input[type=number],input[type=date],input[type=datetime-local]").forEach(campo);
  }

  /* ---------- campi numerici in °C ---------- */
  // Un campo numerico con etichetta in °C: in °F se ne mostra una copia in °F
  // e la pagina continua a ricevere °C nel campo vero (nascosto).
  const copie = new Map();
  function inCelsius(inp) {
    const l = inp.closest("label") || (inp.id && document.querySelector(`label[for="${CSS.escape(inp.id)}"]`));
    const t = l ? [...l.childNodes].filter(n => n.nodeType === 3).map(n => orig.get(n)?.s ?? n.nodeValue).join(" ") : "";
    return /°\s?C(?![a-zA-Z])/.test(t);
  }
  function campo(inp) {
    if (inp.type === "date" || inp.type === "datetime-local") return campoData(inp);
    if (inp.type !== "number" || inp.dataset.aoCopia || copie.has(inp) || !inCelsius(inp)) return;
    const c = inp.cloneNode(false);
    c.removeAttribute("id"); c.removeAttribute("name");
    c.dataset.aoCopia = "1";
    c.step = "any";
    ["min", "max"].forEach(k => { if (inp.getAttribute(k) !== null) c.setAttribute(k, Math.round(aF(+inp.getAttribute(k)))); });
    if (inp.placeholder) c.placeholder = inp.placeholder.replace(new RegExp(N), x => fTemp(num(x)));
    let ultimo = null;
    const daVero = () => {
      if (inp.value === ultimo) return; ultimo = inp.value;
      if (document.activeElement === c) return;
      c.value = inp.value === "" ? "" : String(Math.round(aF(num(inp.value)) * 10) / 10);
    };
    c.addEventListener("input", () => {
      inp.value = c.value === "" ? "" : String(Math.round(aC(num(c.value)) * 10) / 10);
      ultimo = inp.value;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    });
    c.addEventListener("change", () => inp.dispatchEvent(new Event("change", { bubbles: true })));
    inp.after(c);
    copie.set(inp, { c, daVero });
    applicaCampo(inp);
  }
  function applicaCampo(inp) {
    const k = copie.get(inp); if (!k) return;
    const f = imp.t === "F";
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
.ao-pan{position:fixed;z-index:99999;right:max(10px,env(safe-area-inset-right));top:56px;width:min(320px,calc(100vw - 20px));box-sizing:border-box;padding:16px;border-radius:12px;background:#0b0f14;color:#f1f4f7;border:1px solid #2b333d;box-shadow:0 10px 30px #0008;font:15px/1.4 Barlow,system-ui,sans-serif}
.ao-pan[hidden]{display:none}
.ao-pan h2{margin:0 0 10px;font-size:18px}
.ao-pan fieldset{border:0;margin:0 0 12px;padding:0}
.ao-pan legend{font-weight:600;padding:0;margin-bottom:6px}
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
@media print{.ao-btn,.ao-pan{display:none!important}}`;

  let btn, pan;
  function etichetta() { btn.textContent = `⚙ °${imp.t}`; btn.title = `Impostazioni: °${imp.t}, ${FORMATI[imp.d]}`; }
  function interfaccia() {
    if (btn && btn.isConnected) return;
    if (!document.getElementById("ao-unita-css")) {
      const st = document.createElement("style"); st.id = "ao-unita-css"; st.textContent = CSS_AO;
      document.head.append(st);
    }
    btn = document.createElement("button");
    btn.type = "button"; btn.className = "ao-btn"; btn.setAttribute("data-no-unita", "");
    btn.setAttribute("aria-haspopup", "dialog"); btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", "Impostazioni: gradi e formato delle date");
    const nav = document.querySelector(".nav .in, nav .in, .nav");
    if (nav) nav.append(btn); else { btn.classList.add("ao-float"); document.body.append(btn); }
    etichetta();
    pan = document.createElement("div");
    pan.className = "ao-pan"; pan.hidden = true; pan.setAttribute("role", "dialog");
    pan.setAttribute("aria-label", "Impostazioni"); pan.setAttribute("data-no-unita", "");
    const esempio = data("31", "12", "2026");
    pan.innerHTML = `<button type="button" class="ao-x" aria-label="Chiudi">×</button><h2>Impostazioni</h2>
<fieldset><legend>Temperature</legend>
<label><input type="radio" name="ao-t" value="C"> Gradi Celsius (°C)</label>
<label><input type="radio" name="ao-t" value="F"> Gradi Fahrenheit (°F)</label></fieldset>
<fieldset><legend>Date</legend>
<label><input type="radio" name="ao-d" value="gma"> giorno/mese/anno <small>31/12/2026</small></label>
<label><input type="radio" name="ao-d" value="mga"> mese/giorno/anno <small>12/31/2026</small></label>
<label><input type="radio" name="ao-d" value="agm"> anno-mese-giorno <small>2026-12-31</small></label></fieldset>
<small>La scelta resta su questo dispositivo. I file scaricati (Excel) restano in °C.</small>`;
    document.body.append(pan);
    pan.querySelector(`[name=ao-t][value=${imp.t}]`).checked = true;
    pan.querySelector(`[name=ao-d][value=${imp.d}]`).checked = true;
    pan.addEventListener("change", e => {
      if (e.target.name === "ao-t") imp.t = e.target.value;
      if (e.target.name === "ao-d") imp.d = e.target.value;
      try { localStorage.setItem(CHIAVE, JSON.stringify(imp)); } catch {}
      aggiorna();
    });
    const apri = v => {
      pan.hidden = !v; btn.setAttribute("aria-expanded", String(v));
      if (v) { const r = btn.getBoundingClientRect(); pan.style.top = Math.min(r.bottom + 6, innerHeight - 340) + "px"; pan.querySelector("input:checked").focus(); }
    };
    btn.addEventListener("click", () => apri(pan.hidden));
    pan.querySelector(".ao-x").addEventListener("click", () => { apri(false); btn.focus(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !pan.hidden) { apri(false); btn.focus(); } });
    document.addEventListener("click", e => { if (!pan.hidden && !pan.contains(e.target) && e.target !== btn) apri(false); });
  }

  function aggiorna() {
    etichetta();
    albero(document.body);
    copie.forEach((k, inp) => applicaCampo(inp));
    campiData.forEach((k, inp) => scriviData(inp, true));
    document.dispatchEvent(new CustomEvent("ao-unita", { detail: { ...imp } }));
  }

  /* ---------- testi che le pagine aggiungono dopo ---------- */
  let inCoda = new Set(), atteso = false;
  const mo = new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === "characterData") inCoda.add(m.target);
      else m.addedNodes.forEach(n => inCoda.add(n));
    }
    if (!atteso) { atteso = true; queueMicrotask(() => { atteso = false; const l = inCoda; inCoda = new Set(); l.forEach(n => n.isConnected && albero(n)); interfaccia(); }); }
  });

  function avvia() {
    if (!document.body) return;
    interfaccia();
    albero(document.body);
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", avvia); else avvia();

  /* ---------- per le pagine ---------- */
  window.aoUnita = {
    get temperatura() { return imp.t; },         // "C" o "F"
    get formatoData() { return FORMATI[imp.d]; }, // "gg/mm/aaaa", "mm/gg/aaaa", "aaaa-mm-gg"
    gradi: c => imp.t === "F" ? fTemp(c) + " °F" : virgola(c, 1) + " °C",
    data: d => { d = new Date(d); return data(d.getDate(), d.getMonth() + 1, d.getFullYear()); },
    converti
  };
})();
