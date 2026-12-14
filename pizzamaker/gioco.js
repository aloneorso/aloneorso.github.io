/* Mettiti alla prova come pizza maker: il minigioco.
   Non ha un modello suo: il giudice è il calcolatore di impasti del Laboratorio (#lbImp),
   caricato in un iframe nascosto. Il gioco gli passa lo scenario, lo fa ricalcolare e legge
   i suoi semafori (#lbIwarn) e le dosi che propone (i placeholder di "Le tue dosi").
   Controlli propri solo per ciò che il calcolatore non giudica: acqua troppo calda, sale fuori misura, cottura. */
(() => {
const $ = id => document.getElementById(id);
const nf = (v, d = 0) => Number(v).toLocaleString("it-IT", {maximumFractionDigits: d, minimumFractionDigits: 0});
const KEY = "pizzamaker-v1";
/* Punti: crescono col livello. pt = ogni errore sistemato; bonus = pizza perfetta (tutto verde),
   moltiplicato dalla serie di pizze perfette di fila (×1, ×2, poi ×3 al massimo);
   rosso = ogni nuovo rosso combinato toccando ciò che andava bene; aiuto = costo di un aiutino.
   Il punteggio di uno scenario non va mai sotto zero. */
const LV = [{n: "Apprendista", e: "🍅", err: 1, pt: 100, bonus: 50, rosso: 20, aiuto: 0},
  {n: "Pizzaiolo", e: "🧀", err: 2, pt: 150, bonus: 100, rosso: 40, aiuto: 60},
  {n: "Maestro", e: "🔥", err: 3, pt: 200, bonus: 150, rosso: 60, aiuto: 100}];
const SERIE_MAX = 3;
/* margine accettato rispetto alla dose giusta, in proporzione al valore stesso */
const TOL = {H: .02, S: .05};
const ROUNDS = 5;

/* Gli scenari giusti. Le dosi (farina, acqua, lievito) le calcola il Laboratorio all'avvio. */
const RIC = [
  {id: "tonda", nome: "Pizza tonda, una notte in frigo", n: 4, g: 250, far: "0f", H: 65, S: 2.8, O: 0, y: "fresco", mode: "frigo", f1: 2, f2: 24, f3: 4, T: 21, ck: "pzc", ckOk: ["pzc", "pze"]},
  {id: "giorno", nome: "Pizza tonda in giornata", n: 4, g: 250, far: "00", H: 62, S: 2.8, O: 0, y: "fresco", mode: "amb", a: 8, T: 21, ck: "pzc", ckOk: ["pzc", "pze"]},
  {id: "cantina", nome: "Pizza al fornetto, 18 ore in cantina", n: 4, g: 260, far: "0f", H: 63, S: 2.8, O: 0, y: "fresco", mode: "amb", a: 18, T: 18, ck: "pze", ckOk: ["pzc", "pze"]},
  {id: "teglia", nome: "Pizza in teglia romana, due notti in frigo", n: 1, g: 1000, far: "man", H: 78, S: 2.5, O: 3, y: "istantaneo", mode: "frigo", f1: 1, f2: 48, f3: 3, T: 21, ck: "teg", ckOk: ["teg"]},
  {id: "focaccia", nome: "Focaccia in teglia, una notte in frigo", n: 1, g: 800, far: "0f", H: 72, S: 2.2, O: 4, y: "fresco", mode: "frigo", f1: 1, f2: 18, f3: 3, T: 21, ck: "foc", ckOk: ["foc"]}
];
const YN = {fresco: "lievito di birra fresco", attivo: "lievito di birra secco attivo", istantaneo: "lievito di birra secco istantaneo"};

/* ---------- il motore: il calcolatore del Laboratorio ---------- */
let W = null, D = null, FN = {};
function motorePronto() {
  try {
    W = $("motore").contentWindow; D = W.document;
    if (!D.getElementById("lbIwarn") || !D.querySelector("#lbIfar select")) return false;
    /* il gioco non deve toccare il calcolatore salvato dall'utente */
    W.Storage.prototype.setItem = function () {};
    return true;
  } catch (e) { return false; }
}
const ev = (el, t) => el.dispatchEvent(new W.Event(t, {bubbles: true}));
const num = s => parseFloat(String(s).replace(/\./g, "").replace(",", ".")) || 0;
function giudica(st) {
  const g = id => D.getElementById(id);
  g("lbIp").value = "pizza"; ev(g("lbIp"), "change");           /* azzera il mix: una farina sola al 100% */
  const fs = D.querySelector("#lbIfar select[data-k=t]");
  fs.value = st.far; ev(fs, "change");
  const set = (id, v) => { g(id).value = v; };
  set("lbIn", st.n); set("lbIg", st.g);
  set("lbIh", Math.round(st.H)); set("lbIs", Math.round(Math.min(3.5, st.S) * 10) / 10); set("lbIo", st.O);
  set("lbIm", 0); set("lbIz", 0); set("lbImi", 0); set("lbIy", st.y);
  D.querySelector(`[name=lbIc][value=${st.mode}]`).checked = true;
  if (st.mode == "amb") set("lbIa", st.a); else { set("lbIf1", st.f1); set("lbIf2", st.f2); set("lbIf3", st.f3); set("lbIft", 4); }
  set("lbIl", ""); set("lbIt", Math.min(34, Math.max(10, st.T))); set("lbIk", "1");
  set("lbIwt", st.wt == "45" || st.wt == "80" ? "30" : st.wt);
  set("lbIck", st.ck.startsWith("x") ? st.ckBase : st.ck);
  g("lbIau").checked = false; g("lbIpg").checked = false; set("lbIpl2", "");
  set("lbIuf", st.uf ?? ""); set("lbIuw", st.uw ?? ""); set("lbIuy", st.uy ?? "");
  ev(g("lbIf"), "input");
  /* [colore, html della riga senza il testo per lettori di schermo, solo testo] */
  const righe = [...g("lbIwarn").children].map(li => { const c = li.cloneNode(true); c.querySelectorAll(".vh,.fix").forEach(x => x.remove()); /* i consigli del Laboratorio parlano dei suoi campi: qui si usano quelli del gioco */ return [li.className, c.innerHTML, c.textContent.trim()]; });
  return {righe, F: num(g("lbIuf").placeholder), Wg: num(g("lbIuw").placeholder), Yg: num(g("lbIuy").placeholder)};
}
const riga = (res, pre) => res.righe.filter(r => r[2].startsWith(pre));
const verde = (res, pre) => riga(res, pre).every(r => r[0] == "g");

/* ---------- gli errori ---------- */
const amb = R => R.mode == "amb", fr = R => R.mode == "frigo";
const esc = t => String(t).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
/* nomi di farine e cotture vengono dal DOM: si mettono nell'HTML solo dopo l'escape */
const farNome = k => esc(FN[k] || k);
const farW = k => ({"00d": 150, "00": 240, "0f": 300, "man": 380, "t1": 260, "t2": 240, "int": 200}[k] || 0);
const wtTxt = v => { if (v === "") return "consigliata"; const o = [...$("gWt").options].find(o => o.value == v); return esc((o ? o.text : v).replace(/ dal calcolatore/, "")); };
const ckTxt = v => { const o = [...$("gCk").options].find(o => o.value == v); return esc(o ? o.text : v); };
const ERR = {
  far: {campo: "Farina", v: [
    {s: 0, when: () => 1, set: st => st.far = "00d", w: "farina 00 debole, da dolci (W 150)",
      why: () => "Una farina debole (W sotto 180) ha poco glutine: non trattiene il gas, la pizza resta bassa e si strappa quando la stendi."},
    {s: 1, when: fr, set: st => st.far = "00", w: "farina 00 media (W 240) per una lunga notte in frigo",
      why: () => "Per il frigo e le lunghe lievitazioni serve una farina più forte, con W oltre 270: con W 240 la maglia di glutine cede prima della fine."}],
    ok: (st, res) => !riga(res, "Farina.").some(r => r[0] != "g"),
    dove: R => `scegli «${farNome(R.far)}» o una farina ancora più forte.`},
  idr: {campo: "Acqua (g)", v: [
    {s: 0, when: () => 1, set: (st, R) => st.H = R.H + 15, w: st => `troppa acqua: il ${nf(st.H)}%`,
      why: (R, st) => `Con il ${nf(st.H)}% di acqua questa farina non la assorbe tutta: l'impasto resta colloso, non si stende e in forno si allarga.`},
    {s: 0, when: () => 1, set: (st, R) => st.H = R.H - 14, w: st => `poca acqua: il ${nf(st.H)}%`,
      why: () => "Con così poca acqua l'impasto è duro e asciutto: si stende male e il cornicione viene secco, quasi un biscotto."},
    {s: 1, when: () => 1, set: (st, R) => st.H = R.H + 6, w: st => `un po' troppa acqua: il ${nf(st.H)}%`,
      why: (R, st) => `Il ${nf(st.H)}% è al limite per questa farina: l'impasto si lavora a fatica e tende ad appiccicarsi.`}],
    ok: (st, res) => st.H >= 50 && st.H <= 100 && !riga(res, "Acqua.").some(r => r[0] != "g" && !/quest'acqua/.test(r[1])),
    dove: R => `metti circa ${nf(R.Wg)} g di acqua (il ${nf(R.H)}% della farina).`},
  acq: {campo: "Acqua che usi", v: [
    {s: 0, when: () => 1, set: st => st.wt = "45", w: "acqua calda, a circa 45 °C",
      why: () => "Sopra i 40 °C il lievito soffre e verso i 50–55 °C muore: l'impasto parte già stanco e lievita poco e male."},
    {s: 0, when: () => 1, set: st => st.wt = "80", w: "acqua quasi bollente, a circa 80 °C",
      why: () => "L'acqua quasi bollente uccide il lievito e cuoce in parte l'amido: l'impasto non lievita più."}],
    ok: st => st.wt != "45" && st.wt != "80",
    dove: () => "scegli «alla temperatura consigliata dal calcolatore» oppure l'acqua del rubinetto."},
  lie: {campo: "Lievito e Lievito (g)", v: [
    {s: 0, when: () => 1, set: (st, R) => st.uy = r1(R.Yg * 5), w: st => `${nf(st.uy, 1)} g di lievito, cinque volte troppo`,
      why: () => "Con troppo lievito l'impasto corre: si sfianca prima di arrivare al forno, sa di lievito e di alcol e il cornicione crolla."},
    {s: 0, when: () => 1, set: (st, R) => st.uy = r1(Math.max(.1, R.Yg / 6)), w: st => `solo ${nf(st.uy, 1)} g di lievito`,
      why: () => "Con così poco lievito, in queste ore l'impasto non fa in tempo a lievitare: viene basso, gommoso e duro."},
    {s: 0, when: R => R.y == "fresco", set: st => st.y = "istantaneo", w: "secco istantaneo con i grammi del fresco",
      why: () => "Il secco istantaneo è circa tre volte più forte del fresco: con gli stessi grammi è come metterne il triplo."},
    {s: 0, when: R => R.y == "istantaneo", set: st => st.y = "fresco", w: "fresco con i grammi dell'istantaneo",
      why: () => "Il fresco è circa tre volte più debole del secco istantaneo: con gli stessi grammi è come metterne un terzo."},
    {s: 1, when: () => 1, set: (st, R) => st.uy = r1(R.Yg * 2.1), w: st => `${nf(st.uy, 1)} g di lievito, il doppio`,
      why: () => "Il doppio del lievito non fa disastri subito, ma l'impasto arriva al forno troppo lievitato e sa di lievito."}],
    ok: (st, res) => riga(res, "Il tuo lievito.").every(r => r[0] == "g") && riga(res, "Il tuo lievito.").length > 0,
    dove: R => `${YN[R.y]}, circa ${nf(R.Yg, 1)} g.`},
  frigo: {campo: "In frigo (ore)", v: [
    {s: 0, when: fr, set: st => st.f2 = 3, w: "solo 3 ore di frigo",
      why: () => "Tre ore di frigo non servono: il freddo blocca l'impasto ma non gli dà il tempo di maturare. O si fa tutto fuori, o si sta in frigo almeno 12 ore."},
    {s: 1, when: fr, set: st => st.f2 = 8, w: "solo 8 ore di frigo",
      why: () => "Otto ore di frigo sono poche: la maturazione è appena cominciata, la pizza viene meno digeribile e meno saporita."}],
    ok: (st, res) => verde(res, "Frigorifero."),
    dove: R => `riportalo a ${nf(R.f2)} ore.`},
  fuori: {campo: "Fuori prima di cuocere (ore)", v: [
    {s: 0, when: fr, set: st => st.f3 = 0, w: "dal frigo dritta in forno",
      why: () => "Appena uscita dal frigo la pasta è fredda: non si stende, si ritira e in forno cresce poco."},
    {s: 1, when: fr, set: st => st.f3 = 1.5, w: "solo un'ora e mezza fuori dal frigo",
      why: () => "Un'ora e mezza non basta perché la pasta torni a temperatura: si stende a fatica e il cornicione resta basso."}],
    ok: (st, res) => verde(res, "Fuori frigo."),
    dove: R => `lasciala fuori ${nf(R.f3, 1)} ore.`},
  caldo: {campo: "Temperatura della stanza", v: [
    {s: 0, when: amb, set: st => st.T = 33, w: "lievitazione a 33 °C",
      why: () => "A 33 °C l'impasto corre e si acidifica: con quel lievito e quelle ore arriva sfinito al forno."},
    {s: 1, when: amb, set: (st, R) => st.T = R.T + 6, w: st => `lievitazione a ${nf(st.T)} °C`,
      why: (R, st) => `Sei gradi in più contano: a ${nf(st.T)} °C il lievito lavora quasi il doppio e con queste dosi l'impasto arriva al forno troppo lievitato.`}],
    ok: (st, res, R) => Math.abs(st.T - R.T) <= 2 && !riga(res, "Temperatura.").length,
    dove: R => `torna a ${nf(R.T)} °C, o trova un posto più fresco.`},
  ore: {campo: "Ore a temperatura ambiente", v: [
    {s: 0, when: amb, set: (st, R) => st.a = Math.min(44, Math.round(R.a * 2.5)), w: st => `${nf(st.a)} ore di lievitazione`,
      why: (R, st) => `${nf(st.a)} ore sono troppe per questa farina: la maglia di glutine cede e l'impasto si sfianca, poi in forno si affloscia.`}],
    ok: (st, res, R) => st.a <= R.a * 1.3 && !riga(res, "Farina.").some(r => r[0] != "g"),
    dove: R => `torna a ${nf(R.a)} ore.`},
  sal: {campo: "Sale (g)", v: [
    {s: 0, when: () => 1, set: st => st.S = 0, w: "niente sale",
      why: () => "Senza sale l'impasto è insipido, appiccicoso e lievita troppo in fretta: il sale rinforza il glutine e tiene a bada il lievito."},
    {s: 0, when: () => 1, set: st => st.S = 5, w: "sale al 5%",
      why: () => "Il 5% di sale è immangiabile e frena molto il lievito: per la pizza si sta tra il 2,5 e il 3% della farina."},
    {s: 1, when: () => 1, set: st => st.S = 3.4, w: "sale al 3,4%",
      why: () => "Oltre il 3% il sale si sente troppo e comincia a frenare il lievito."}],
    ok: (st, res, R) => salLv(st, R) == "g",
    quasi: (st, res, R) => salLv(st, R) == "y",
    dove: R => `circa ${nf(R.Sg, 1)} g (il ${nf(R.S, 1)}% della farina).`},
  cott: {campo: "Come la cuoci", v: [
    {s: 0, when: () => 1, set: st => st.ck = "x180", w: "180 °C ventilato per 25 minuti",
      why: () => "A 180 °C l'impasto secca prima di cuocere: viene pallido, biscottato e duro. Pizza e focaccia vogliono il forno molto caldo."},
    {s: 0, when: () => 1, set: st => st.ck = "x150", w: "150 °C per 40 minuti",
      why: () => "A 150 °C non si forma la crosta e il cornicione non si gonfia: esce una galletta pallida."},
    {s: 0, when: () => 1, set: st => st.ck = "xmw", w: "nel microonde",
      why: () => "Il microonde scalda l'acqua ma non fa la crosta: la pasta viene gommosa e cruda dentro."},
    {s: 1, when: R => R.ck == "teg" || R.ck == "foc", set: st => st.ck = "pzc", w: "6–8 minuti come una pizza tonda",
      why: () => "Una teglia è alta e piena d'acqua: 6–8 minuti non bastano, il centro resta crudo e il fondo non si colora."},
    {s: 1, when: R => R.ck == "pzc" || R.ck == "pze", set: st => st.ck = "foc", w: "22 minuti a 230 °C come una focaccia",
      why: () => "La pizza tonda è sottile: 22 minuti a 230 °C la seccano. Vuole pochi minuti al massimo del forno."}],
    ok: (st, res, R) => R.ckOk.includes(st.ck),
    dove: R => `«${ckTxt(R.ck)}».`}
};
const r1 = x => Math.round(x * 10) / 10;
/* sale: verde vicino alla dose giusta, giallo se è solo un po' sciapo o un po' salato, rosso se è sbagliato */
const salLv = (st, R) => st.S >= R.S - .5 && st.S <= 3 ? "g" : st.S >= 1.2 && st.S <= 3.6 ? "y" : "r";
/* da quale campo dipende una riga del calcolatore: per dire all'utente dove intervenire */
const PRE = [
  ["Farina.", "«Farina» (più forte) oppure le ore di lievitazione", ["far", "ore", "frigo", "caldo"]],
  ["La tua acqua.", "«Acqua (g)»", ["idr"]],
  ["Acqua.", "«Acqua (g)» (o una farina più forte)", ["idr", "far"]],
  ["Il tuo lievito.", "«Lievito (g)» o il tipo di lievito; se hai cambiato ore o temperatura, rimettile come prima", ["lie", "caldo", "ore", "frigo", "fuori", "acq", "sal"]],
  ["Lievito.", "«Lievito (g)»", ["lie", "caldo", "ore"]],
  ["Frigorifero.", "«In frigo (ore)»", ["frigo"]],
  ["Fuori frigo.", "«Fuori prima di cuocere (ore)»", ["fuori"]],
  ["Temperatura.", "«Temperatura della stanza»", ["caldo"]],
  ["Sale.", "«Sale (g)»", ["sal"]],
  ["Zuccheri.", "", []], ["Malto.", "", []], ["P/L.", "", []], ["Pieghe.", "", []]
];
const preDi = r => PRE.find(p => r[2].startsWith(p[0]));

/* ---------- stato della partita ---------- */
let lv = 0, round = 0, punti = 0, ordine = [], R = null, rotto = null, errs = [], aiuti = 0, giocato = false, serie = 0;
let best = [0, 0, 0];
try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && Array.isArray(s.best)) best = s.best.map(x => +x || 0).concat([0, 0, 0]).slice(0, 3); } catch (e) {}
function salvaBest() { try { localStorage.setItem(KEY, JSON.stringify({best})); } catch (e) {} }
function mostraBest() { document.querySelectorAll("[data-best]").forEach(b => { const v = best[+b.dataset.best]; b.textContent = v ? `🏆 Record: ${nf(v)} punti` : ""; }); }
const mescola = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pesca = a => a[Math.floor(Math.random() * a.length)];

function base(R) {
  return {far: R.far, n: R.n, g: R.g, H: R.H, S: R.S, O: R.O, y: R.y, mode: R.mode, a: R.a, f1: R.f1, f2: R.f2, f3: R.f3, T: R.T, wt: "", ck: R.ck, ckBase: R.ck, uy: R.Yg};
}
function nuovoScenario() {
  R = ordine[round]; aiuti = 0; giocato = false;
  const n = LV[lv].err;
  const chiavi = mescola(Object.keys(ERR).filter(k => ERR[k].v.some(v => v.when(R) && (lv == 2 || !v.s))));
  /* ogni errore deve farsi vedere: se il calcolatore non lo segnala (o ne copre un altro), si pesca di nuovo */
  for (let prova = 0; prova < 40; prova++) {
    rotto = base(R); errs = [];
    for (const k of mescola(chiavi)) {
      if (errs.length >= n) break;
      const vs = ERR[k].v.filter(v => v.when(R) && (lv == 2 || !v.s));
      const sott = vs.filter(v => v.s), facili = vs.filter(v => !v.s);
      const v = lv == 2 && sott.length && (Math.random() < .5 || !facili.length) ? pesca(sott) : pesca(facili.length ? facili : vs);
      v.set(rotto, R);
      errs.push({k, v});
    }
    const st = {...rotto, uf: Math.round(R.F), uw: Math.round(rotto.H / 100 * R.F)}, res = giudica(st);
    if (errs.every(e => !ERR[e.k].ok(st, res, R))) break;
  }
  scrivi(rotto);
  $("tkH").textContent = `Scenario n. ${round + 1}: ${R.nome}`;
  $("tkS").textContent = R.n > 1 ? `${R.n} panetti da ${nf(R.g)} g` : `${nf(R.g)} g di impasto`;
  $("gMode").textContent = R.mode == "frigo" ? "Con una notte (o più) in frigorifero, a 4 °C." : "Tutto a temperatura ambiente.";
  $("gOreL").hidden = R.mode != "amb"; $("gFrL").hidden = R.mode != "frigo";
  $("gOl").hidden = !R.O;
  document.querySelectorAll("#tk label.f").forEach(l => l.classList.remove("sus", "chg"));
  if (lv == 0) segna(errs[0].k);
  $("ovW").hidden = false; $("ovR").hidden = true; $("ovR").innerHTML = "";
  $("bake").disabled = false; $("undo").disabled = false; $("hint").disabled = lv == 0;
  tabellone();
  $("game").scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start"});
}
function segna(k) {
  const m = {fuori: "fuori", frigo: "frigo"}[k] || k;
  document.querySelectorAll(`#tk label.f[data-k=${m}]`).forEach(l => l.classList.add("sus"));
}
function scrivi(st) {
  $("gFar").value = st.far;
  $("gFg").value = nf(R.F);
  $("gAcq").value = Math.round(st.H / 100 * R.F);
  $("gSal").value = Math.round(st.S / 100 * R.F * 2) / 2;
  $("gLt").value = st.y; $("gLg").value = st.uy;
  $("gOg").value = nf(Math.round(R.O / 100 * R.F));
  $("gWt").value = st.wt; $("gT").value = st.T;
  if (st.mode == "amb") $("gOre").value = st.a; else { $("gF1").value = st.f1; $("gF2").value = st.f2; $("gF3").value = st.f3; }
  $("gCk").value = st.ck;
  percentuali();
}
function leggi() {
  const v = id => parseFloat(String($(id).value).replace(",", ".")) || 0;
  const st = base(R);
  Object.assign(st, {far: $("gFar").value, H: v("gAcq") / R.F * 100, S: v("gSal") / R.F * 100, y: $("gLt").value, uy: v("gLg"),
    wt: $("gWt").value, T: v("gT"), ck: $("gCk").value, uf: Math.round(R.F), uw: v("gAcq")});
  if (R.mode == "amb") st.a = v("gOre"); else { st.f1 = v("gF1"); st.f2 = v("gF2"); st.f3 = v("gF3"); }
  /* tolleranza: un cuoco ragiona a fasce, non a numero secco. Se l'acqua sta entro il 2% del valore giusto
     e il sale entro il 5%, si giudica come se fossero esatti (es. 75% di acqua: va bene da 73,5 a 76,5). */
  st.Hu = st.H; st.Su = st.S; st.uwU = st.uw;   /* i valori veri del giocatore, per la tabella finale */
  if (Math.abs(st.H - R.H) <= R.H * TOL.H) { st.H = R.H; st.uw = Math.round(R.H / 100 * R.F); }
  if (Math.abs(st.S - R.S) <= R.S * TOL.S) st.S = R.S;
  return st;
}
function percentuali() {
  const a = parseFloat($("gAcq").value) || 0, s = parseFloat(String($("gSal").value).replace(",", ".")) || 0;
  $("gAp").textContent = R ? `${nf(a / R.F * 100)}% della farina` : "";
  $("gSp").textContent = R ? `${nf(s / R.F * 100, 1)}% della farina` : "";
}
function tabellone() {
  $("bR").textContent = `${Math.min(round + 1, ROUNDS)}/${ROUNDS}`;
  $("bP").textContent = nf(punti); $("bL").textContent = LV[lv].e; $("bS").textContent = serie ? `🔥×${Math.min(serie, SERIE_MAX)}` : "—";
  $("hint").textContent = lv ? `🔍 Aiutino (−${LV[lv].aiuto})` : "🔍 Aiutino";
}
function pop(t) {
  const d = document.createElement("div"); d.className = "pop"; d.textContent = t; d.setAttribute("aria-hidden", "true");
  document.body.appendChild(d); setTimeout(() => d.remove(), 1700);
}

/* ---------- inforna: il verdetto ---------- */
function inforna() {
  if (giocato) return;
  giocato = true; $("bake").disabled = true; $("undo").disabled = true; $("hint").disabled = true;
  const st = leggi();
  const res = giudica(st);
  const esiti = errs.map(e => { const ok = !!ERR[e.k].ok(st, res, R); return {...e, ok, quasi: !ok && !!(ERR[e.k].quasi && ERR[e.k].quasi(st, res, R))}; });
  const presi = esiti.filter(e => e.ok).length, quasi = esiti.filter(e => e.quasi).length, sl = salLv(st, R);
  const ins = new Set(errs.map(e => e.k));
  /* rossi nuovi: righe rosse che nessun errore dello scenario spiega */
  const nuoviRossi = res.righe.filter(r => r[0] == "r" && !(preDi(r) || ["", "", []])[2].some(k => ins.has(k))).length
    + (!ins.has("cott") && !R.ckOk.includes(st.ck) ? 1 : 0) + (!ins.has("acq") && (st.wt == "45" || st.wt == "80") ? 1 : 0)
    + (!ins.has("sal") && sl == "r" ? 1 : 0);
  const tuttoVerde = presi == errs.length && res.righe.every(r => r[0] == "g") && R.ckOk.includes(st.ck) && st.wt != "45" && st.wt != "80" && sl == "g";
  const L = LV[lv];
  serie = tuttoVerde ? serie + 1 : 0;
  const molt = Math.min(serie, SERIE_MAX);
  const conti = [[presi, `${presi} ${presi == 1 ? "errore sistemato" : "errori sistemati"} × ${L.pt}`, presi * L.pt],
    [quasi, `${quasi} ${quasi == 1 ? "errore sistemato" : "errori sistemati"} a metà × ${L.pt / 2}`, quasi * L.pt / 2]];
  if (tuttoVerde) conti.push([1, `pizza perfetta: ${L.bonus}${molt > 1 ? ` × ${molt} (serie di ${serie})` : ""}`, L.bonus * molt]);
  if (nuoviRossi) conti.push([1, `${nuoviRossi} ${nuoviRossi == 1 ? "nuovo rosso" : "nuovi rossi"} × −${L.rosso}`, -nuoviRossi * L.rosso]);
  if (aiuti) conti.push([1, `${aiuti} ${aiuti == 1 ? "aiutino" : "aiutini"} × −${L.aiuto}`, -aiuti * L.aiuto]);
  const p = Math.max(0, conti.reduce((a, c) => a + c[2], 0));
  punti += p;
  tabellone();

  const tit = tuttoVerde ? ["ok", "Pizza perfetta! 🎉", "Hai sistemato tutto e il calcolatore è tutto verde."]
    : presi == errs.length ? ["mid", "Buona, ma non perfetta 👍", "Gli errori dello scenario li hai sistemati, ma qualcosa è ancora al limite: guarda i semafori qui sotto."]
    : !presi && quasi == errs.length ? ["mid", "Ci sei quasi 🟡", "L'errore non è più grave, ma è ancora al limite: guarda sotto."]
    : presi || quasi ? ["mid", "Mezza pizza 😅", `Hai sistemato ${presi} ${presi == 1 ? "errore" : "errori"} su ${errs.length}${quasi ? `, e ${quasi == 1 ? "uno" : quasi} quasi` : ""}.`]
    : ["ko", "Pizza da rifare 🔥", errs.length > 1 ? "Gli errori sono ancora tutti lì." : "L'errore è ancora lì."];
  let h = `<div class="verdict ${tit[0]}"><h3>${tit[1]}</h3><p>${tit[2]} <b>+${nf(p)} punti</b>: ${conti.filter(c => c[0]).map(c => c[1]).join(", ")}${conti.reduce((a, c) => a + c[2], 0) < 0 ? " (uno scenario non va mai sotto zero)" : ""}.</p></div>`;
  h += `<h3 style="font-size:22px;margin:6px 0">Gli errori dello scenario</h3><ul class="errs">`;
  for (const e of esiti) {
    const E = ERR[e.k], w = typeof e.v.w == "function" ? e.v.w(rotto) : e.v.w;
    h += `<li class="${e.ok ? "ok" : e.quasi ? "mid" : "ko"}"><h4>${e.ok ? "✅ Sistemato" : e.quasi ? "🟡 Quasi, è al limite" : "❌ Ancora sbagliato"}: ${w}</h4><p>${e.v.why(R, rotto)}</p>` +
      `<span class="dove">👉 <b>Dove intervenire: campo «${E.campo}»</b>, ${E.dove(R)}</span></li>`;
  }
  h += "</ul>";
  const extra = [];
  if (!ins.has("cott") && !R.ckOk.includes(st.ck)) extra.push(["r", `<b>Cottura.</b> «${ckTxt(st.ck)}» non va bene per questo scenario.`, `campo «Come la cuoci», «${ckTxt(R.ck)}»`]);
  if (!ins.has("acq") && (st.wt == "45" || st.wt == "80")) extra.push(["r", "<b>Acqua.</b> Acqua troppo calda: uccide il lievito.", "campo «Acqua che usi», quella consigliata"]);
  if (!ins.has("sal") && sl != "g") extra.push([sl, `<b>Sale.</b> ${nf(st.S / 100 * R.F, 1)} g (${nf(st.S, 1)}% della farina): ${sl == "y" ? (st.S < R.S ? "la pizza viene un po' sciapa" : "la pizza viene un po' salata") : "è fuori misura"}.`, `campo «Sale (g)», circa ${nf(R.Sg, 1)} g`]);
  h += `<h3 style="font-size:22px;margin:16px 0 4px">Il parere del calcolatore</h3><ul class="calc">` +
    extra.map(([c, t, d]) => `<li class="${c}">${t}<span class="dove">👉 Dove intervenire: ${d}.</span></li>`).join("") +
    res.righe.map(r => { const [c, t] = r, p = preDi(r); return `<li class="${c}"><span class="vh">${c == "r" ? "Sbagliato: " : c == "y" ? "Al limite: " : "Va bene: "}</span>${t}${c != "g" && p && p[1] ? `<span class="dove">👉 Dove intervenire: ${p[1]}.</span>` : ""}</li>`; }).join("") + "</ul>";
  /* acqua e sale: il valore perfetto, la fascia accettata e quanto ti sei scostato */
  const fascia = (lo, hi, d) => `<small>va bene da ${nf(lo, d)} a ${nf(hi, d)}%</small>`;
  const scarto = (u, v, d, ok) => { const x = u - v; if (Math.abs(x) < .005) return "<small>esatto</small>";
    return `<small>${x > 0 ? "+" : "−"}${nf(Math.abs(x), d)} ${nf(Math.abs(x), d) == "1" ? "punto" : "punti"}: ${ok ? "dentro la tolleranza ✅" : "fuori tolleranza"}</small>`; };
  const okH = Math.abs(st.Hu - R.H) <= R.H * TOL.H, okS = salLv(st, R) == "g";
  /* sale: oltre al 5% vale anche la fascia verde di salLv (dalla dose giusta −0,5 fino al 3%) */
  const sLo = Math.min(R.S - .5, R.S * (1 - TOL.S)), sHi = Math.max(3, R.S * (1 + TOL.S));
  const giusta = [["Farina", farNome(R.far), farNome(st.far)],
    ["Acqua", `${nf(R.Wg)} g (${nf(R.H, 1)}%)<br>${fascia(R.H * (1 - TOL.H), R.H * (1 + TOL.H), 1)}`, `${nf(st.uwU)} g (${nf(st.Hu, 1)}%)<br>${scarto(st.Hu, R.H, 1, okH)}`, okH],
    ["Sale", `${nf(R.Sg, 1)} g (${nf(R.S, 2)}%)<br>${fascia(sLo, sHi, 2)}`, `${nf(st.Su / 100 * R.F, 1)} g (${nf(st.Su, 2)}%)<br>${scarto(st.Su, R.S, 2, okS)}`, okS], ["Lievito", `${nf(R.Yg, 1)} g di ${YN[R.y].replace("lievito di birra ", "")}`, `${nf(st.uy, 1)} g di ${YN[st.y].replace("lievito di birra ", "")}`],
    ["Acqua che usi", wtTxt(""), wtTxt(st.wt)],
    ...(R.mode == "amb" ? [["Temperatura", `${R.T} °C`, `${nf(st.T)} °C`], ["Ore fuori", `${nf(R.a, 1)}`, `${nf(st.a, 1)}`]]
      : [["In frigo", `${R.f2} ore`, `${nf(st.f2)} ore`], ["Fuori prima di cuocere", `${nf(R.f3, 1)} ore`, `${nf(st.f3, 1)} ore`]]),
    ["Cottura", ckTxt(R.ck), ckTxt(st.ck)]];
  h += `<details class="cg"><summary>Lo scenario giusto, accanto al tuo</summary><table><thead><tr><th></th><th>Giusto</th><th>Il tuo</th></tr></thead><tbody>${giusta.map(([a, b, c, ok]) => `<tr><th>${a}</th><td>${b}</td><td${(ok ?? b == c) ? "" : ' class="x"'}>${c}</td></tr>`).join("")}</tbody></table></details>`;
  h += `<div class="acts"><button type="button" class="go" id="next">${round + 1 < ROUNDS ? "Prossimo scenario ➜" : "Vedi il punteggio finale 🏆"}</button></div>`;
  $("ovW").hidden = true; $("ovR").innerHTML = h; $("ovR").hidden = false;
  $("next").onclick = () => { round++; round < ROUNDS ? nuovoScenario() : fine(); };
  pop(serie > 1 ? `+${nf(p)} 🔥×${molt}` : `+${nf(p)}`);
  if (tuttoVerde) coriandoli(); else if (presi == errs.length) coriandoli(60);
  $("ovR").scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest"});
}

function fine() {
  const L = LV[lv]; let max = 0; for (let i = 1; i <= ROUNDS; i++) max += L.err * L.pt + L.bonus * Math.min(i, SERIE_MAX);
  const q = punti / max;
  const [s, t, x] = q >= .9 ? [3, "Maestro pizzaiolo! 🏆", "Le tue pizze escono perfette: al banco ci puoi stare tu."]
    : q >= .6 ? [2, "Bravo pizzaiolo! 🍕", "Quasi tutto a posto: ancora qualche scenario e diventi un maestro."]
    : q >= .3 ? [1, "Garzone volenteroso 🧑‍🍳", "Hai l'occhio giusto per qualche errore: rileggi le spiegazioni e riprova."]
    : [0, "Torna al banco a impastare 😄", "Nessuno nasce pizzaiolo: guarda il calcolatore del Laboratorio e riprova."];
  const rec = punti > best[lv];
  if (rec) { best[lv] = punti; salvaBest(); mostraBest(); }
  $("enS").textContent = "⭐".repeat(s) + "☆".repeat(3 - s);
  $("enP").textContent = `${nf(punti)} punti`;
  $("enH").textContent = t;
  $("enT").textContent = `${x} Livello ${LV[lv].n}.` + (rec ? " È il tuo nuovo record! 🎉" : best[lv] ? ` Il tuo record è ${nf(best[lv])} punti.` : "");
  $("game").hidden = true; $("end").hidden = false;
  if (s >= 2 || rec) coriandoli();
  $("end").scrollIntoView({block: "center"});
}
function inizia() {
  round = 0; punti = 0; serie = 0; ordine = mescola(RIC);
  $("start").hidden = true; $("end").hidden = true; $("game").hidden = false;
  nuovoScenario();
}

/* ---------- coriandoli ---------- */
function coriandoli(n = 160) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = $("confetti"), x = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr; x.scale(dpr, dpr);
  const col = ["#d7372a", "#1f8a43", "#ffd34d", "#ff8a1f", "#ffffff", "#f2b45a"];
  const P = Array.from({length: n}, () => ({x: innerWidth / 2 + (Math.random() - .5) * innerWidth * .3, y: innerHeight * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 13 - 4,
    r: Math.random() * Math.PI, vr: (Math.random() - .5) * .3, w: 6 + Math.random() * 7, h: 4 + Math.random() * 5, c: pesca(col), tondo: Math.random() < .3}));
  const t0 = performance.now();
  (function f(t) {
    x.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of P) {
      p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c;
      if (p.tondo) { x.beginPath(); x.arc(0, 0, p.w / 2, 0, 7); x.fill(); } else x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      x.restore();
    }
    if (t - t0 < 3200) requestAnimationFrame(f); else x.clearRect(0, 0, innerWidth, innerHeight);
  })(t0);
}

/* ---------- avvio ---------- */
document.querySelectorAll(".lv button").forEach(b => b.onclick = () => {
  lv = +b.dataset.lv; document.querySelectorAll(".lv button").forEach(o => o.setAttribute("aria-pressed", o == b));
  regole();
});
/* la regola dei punti, in chiaro, per il livello scelto */
function regole() {
  const L = LV[lv];
  $("rulesLv").textContent = `· livello ${L.n}`;
  $("rules").innerHTML = [
    [`+${L.pt} punti`, "per ogni errore sistemato"],
    [`+${L.bonus} di bonus`, "se la pizza esce perfetta, tutta in verde"],
    [`Serie ×2, poi ×${SERIE_MAX}`, `pizze perfette di fila: il bonus raddoppia alla seconda e triplica dalla terza (${L.bonus * 2}, poi ${L.bonus * 3}); un errore azzera la serie`],
    [`−${L.rosso}`, "per ogni nuovo rosso che combini toccando quello che andava bene"],
    [L.aiuto ? `−${L.aiuto}` : "Aiutino gratis", L.aiuto ? "per ogni aiutino 🔍" : "all'Apprendista lo diamo noi: il campo sbagliato è già segnato 🔍"],
    ["Mai sotto zero", "uno scenario sbagliato vale 0 punti, non te ne toglie"]
  ].map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join("");
}
regole();
mostraBest();
$("play").disabled = true;
$("play").onclick = inizia; $("again").onclick = inizia;
$("menu").onclick = () => { $("end").hidden = true; $("start").hidden = false; };
$("quit").onclick = () => { $("game").hidden = true; $("start").hidden = false; };
$("bake").onclick = inforna;
$("undo").onclick = () => { scrivi(rotto); document.querySelectorAll("#tk label.f").forEach(l => l.classList.remove("chg")); };
$("hint").onclick = () => {
  const libero = errs.find(e => !document.querySelector(`#tk label.f.sus[data-k=${e.k}]`));
  if (!libero) return;
  aiuti++; segna(libero.k); pop(`−${LV[lv].aiuto}`);
  if (!errs.some(e => !document.querySelector(`#tk label.f.sus[data-k=${e.k}]`))) $("hint").disabled = true;
};
$("tk").addEventListener("input", e => {
  percentuali();
  const l = e.target.closest("label.f"); if (l) l.classList.add("chg");
});
$("tk").addEventListener("change", e => { const l = e.target.closest("label.f"); if (l) l.classList.add("chg"); });

let tentativi = 0;
function prepara() {
  if (!motorePronto()) { if (++tentativi < 40) return setTimeout(prepara, 250); $("ldSt").textContent = "Il calcolatore del Laboratorio non si è caricato: il gioco ha bisogno della pagina Laboratorio del sito. Ricarica la pagina con la connessione attiva."; return; }
  /* nomi delle farine dal calcolatore: solo i tipi generici */
  const og = D.querySelector("#lbIfar select[data-k=t] optgroup");
  [...og.querySelectorAll("option")].filter(o => o.value != "mia").forEach(o => { const t = o.text.replace(/\s*\(.*\)$/, "") + (farW(o.value) ? ` (W ${farW(o.value)})` : ""); FN[o.value] = t; $("gFar").add(new Option(t, o.value)); });
  /* dosi giuste di ogni scenario, dal calcolatore */
  for (const R of RIC) {
    const r = giudica(base(Object.assign(R, {Yg: undefined})));
    R.F = r.F; R.Wg = Math.round(R.H / 100 * R.F); R.Sg = Math.round(R.S / 100 * R.F * 2) / 2; R.Yg = r.Yg;
  }
  $("play").disabled = false; $("ldSt").textContent = "Forno caldo: si può giocare!";
}
if ($("motore").contentDocument && $("motore").contentDocument.readyState == "complete") prepara();
$("motore").addEventListener("load", () => { tentativi = 0; prepara(); });
})();
