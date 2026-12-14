#!/usr/bin/env python3
"""Genera index.html: il Ricettario Orso in sola lettura, cifrato con una password.

Uso: RICETTARIO_PASSWORD='...' python3 build.py PAGINA.html CARTELLA_RICETTE [ricettario/index.html]
  PAGINA.html      sorgente della pagina Ricettario Orso (artifact)
  CARTELLA_RICETTE cartella con un file JSON per ricetta (export del database)

La pagina pubblicata contiene solo dati cifrati (AES-256-GCM, chiave da PBKDF2-SHA256):
senza la password non si legge nulla. La password non viene mai salvata nel repository.
"""
import base64, datetime, glob, hashlib, json, os, re, sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from pwa import HEAD_PWA

ITERAZIONI = 1_000_000
MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio",
        "agosto", "settembre", "ottobre", "novembre", "dicembre"]

# Nasconde tutto ciò che scrive o richiede Claude: resta solo la lettura.
CSS_LETTURA = """<style id="sola-lettura">
#side>.panel:first-child,#bulk,#offRow,#offSt,#lock,#edit,#del,#save,#calcN,#photoWrap{display:none!important}
</style>"""

LUCCHETTO = """<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
__PWA__
<meta name="robots" content="noindex,nofollow">
<meta name="sorgente" content="__HASH__">
<title>Ricettario Orso</title>
<style>
:root{color-scheme:light dark}
body{margin:0;min-height:100svh;display:grid;place-items:center;padding:16px;box-sizing:border-box;background:light-dark(#f5f3ef,#151515);color:light-dark(#141414,#f2f0ec);font:16px/1.5 system-ui,sans-serif}
form{background:light-dark(#fff,#1e1d1b);border:1.5px solid currentColor;border-radius:10px;padding:24px;width:min(380px,100%);box-sizing:border-box}
h1{margin:0 0 4px;font-size:30px;line-height:1.1}
p{margin:0 0 16px;opacity:.75}
input[type=password]{width:100%;box-sizing:border-box;font:18px system-ui,sans-serif;padding:10px;border:1px solid light-dark(#cfc9c0,#3a3835);border-radius:8px;background:inherit;color:inherit}
label.r{display:flex;gap:8px;align-items:center;margin:12px 0;font-size:15px}
button{width:100%;min-height:46px;font:600 16px system-ui,sans-serif;border:0;border-radius:8px;background:#1d3f6e;color:#fff;cursor:pointer}
button:disabled{opacity:.6}
#m{min-height:1.5em;margin:10px 0 0;font-size:15px;color:#c0392b;opacity:1}
</style></head><body>
<form id="f">
<h1>Ricettario Orso</h1>
<p>Spazio privato di alone.orso.</p>
<input type="password" id="pw" autocomplete="current-password" aria-label="Password" placeholder="Password" required autofocus>
<label class="r"><input type="checkbox" id="rem"> Ricorda su questo dispositivo</label>
<button id="b">Apri</button>
<p id="m" role="alert"></p>
</form>
<script>
const D=__DATI__;
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function apri(key){
  const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:b64(D.iv)},key,b64(D.ct));
  const html=new TextDecoder().decode(pt);
  const cnt='<style>#gusto{display:none!important}</style><div id="contatore-accessi" style="position:fixed;left:10px;bottom:10px;z-index:99999;font:600 13px/1 system-ui,sans-serif;padding:7px 10px;border-radius:999px;background:#1d3f6e;color:#fff;opacity:.85;pointer-events:none">Accessi: …</div><script>fetch("https://abacus.jasoncameron.dev/hit/aloneorso-ricettario/accessi").then(r=>r.json()).then(d=>{const e=document.getElementById("contatore-accessi");if(e&&typeof d.value==="number")e.textContent="Accessi: "+d.value.toLocaleString("it-IT")}).catch(()=>{const e=document.getElementById("contatore-accessi");if(e)e.remove()})<\\/script><script src="/unita.js"><\\/script>';
  const html2=html.includes("</body>")?html.replace(/<\\/body>(?![\\s\\S]*<\\/body>)/,cnt+"</body>"):html+cnt;
  document.open();document.write(html2);document.close();
}
async function chiave(pw){
  const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",salt:b64(D.salt),iterations:D.it,hash:"SHA-256"},k,{name:"AES-GCM",length:256},true,["decrypt"]);
}
(async()=>{try{const raw=localStorage.getItem("ricettario-chiave");if(raw){const k=await crypto.subtle.importKey("raw",b64(raw),"AES-GCM",false,["decrypt"]);await apri(k)}}catch{try{localStorage.removeItem("ricettario-chiave")}catch{}}})();
document.getElementById("f").onsubmit=async e=>{
  e.preventDefault();const b=document.getElementById("b"),m=document.getElementById("m");
  b.disabled=true;m.textContent="";b.textContent="Apro…";
  try{
    const k=await chiave(document.getElementById("pw").value);
    try{await apri(k)}catch{m.textContent="Password sbagliata.";b.disabled=false;b.textContent="Apri";return}
    if(document.getElementById("rem").checked){try{const raw=new Uint8Array(await crypto.subtle.exportKey("raw",k));localStorage.setItem("ricettario-chiave",btoa(String.fromCharCode(...raw)))}catch{}}
  }catch{m.textContent="Questo browser non riesce ad aprire la pagina.";b.disabled=false;b.textContent="Apri"}
};
</script>
</body></html>
"""


def carica_ricette(cartella):
    ricette = []
    for f in sorted(glob.glob(os.path.join(cartella, "*.json"))):
        with open(f, encoding="utf-8") as fh:
            d = json.load(fh)
        data = d.get("data", d)
        r = {k: v for k, v in data.items() if k != "originale"}
        r["id"] = d.get("id") or os.path.basename(f)[:-5]
        ricette.append(r)
    ricette.sort(key=lambda r: r.get("creata") or 0, reverse=True)
    return ricette


def pagina_lettura(src, ricette, data_testo):
    i, j = src.find("<title>"), src.rfind("</body>")
    corpo = src[i:j if j > i else len(src)].rstrip()
    corpo = corpo.replace("Copia offline del ${OFF.creata}", "Aggiornato al ${OFF.creata}")
    corpo = re.sub(r"<p>Incolla una ricetta:.*?</p>",
                   "<p>Il ricettario di alone.orso: ingredienti a blocchi A, B, C… e preparazione scritta con le lettere. "
                   "Temperature e tempistiche sono sempre indicate per intero.</p>", corpo, count=1, flags=re.S)
    corpo = re.sub(r'<script[^>]*id="offline"[^>]*>.*?</script>', "", corpo, flags=re.S)
    # Solo la vista Ricettario: la home (teoria, storia, cubo) è pubblica in index.html.
    corpo = re.sub(r'<div class="hl" data-view="home">.*?</div>', "", corpo, count=1, flags=re.S)
    corpo = re.sub(r'<section class="band[^"]*"(?: id="gusto")? data-view="home".*?</div></section>', "", corpo, flags=re.S)
    corpo = re.sub(r'<script data-own>\s*\{\s*const g=id=>document\.getElementById\(id\);.*?</script>', "", corpo, count=1, flags=re.S)
    corpo = corpo.replace(' data-view="ricettario" hidden', "")
    corpo = corpo.replace('h==="ricettario"?"ricettario":"home"', '"ricettario"')
    # Tabelle merceologiche, Laboratorio e Glossario sono pagine pubbliche a parte (build_tabelle.py, build_laboratorio.py, build_glossario.py).
    corpo = re.sub(r'<!--(tm|lb|gl):(\w+)-->.*?<!--/\1:\2-->', "", corpo, flags=re.S)
    # Barra delle pagine: i link #pagina diventano cartelle.
    link = lambda m: '<a href="../">' if m.group(1) == "home" else '<a href="./" aria-current="page">' if m.group(1) == "ricettario" else f'<a href="../{m.group(1)}/">'
    corpo = re.sub(r'<nav class="nav band".*?</nav>', lambda n: re.sub(r'<a href="#(\w+)">', link, n.group(0)), corpo, count=1, flags=re.S)
    # "Il mio ricettario" è solo sul sito (non nell'artifact): il link si aggiunge dopo Ricettario.
    if 'href="../mioricettario/"' not in corpo:
        corpo = corpo.replace('<a href="./" aria-current="page">Ricettario</a>', '<a href="./" aria-current="page">Ricettario</a><a href="../mioricettario/">Il mio ricettario</a>', 1)
    # Anche il minigioco del pizza maker è solo sul sito: il link va dopo Glossario.
    if 'href="../pizzamaker/"' not in corpo:
        corpo = re.sub(r'<nav class="nav band".*?</nav>', lambda n: n.group(0).replace('Glossario</a>', 'Glossario</a><a href="../pizzamaker/">Pizza maker</a>', 1), corpo, count=1, flags=re.S)
    corpo = re.sub(r'\[[^\]]*\]\.includes\(h\)\?h:"home"', '"ricettario"', corpo, count=1)
    corpo = corpo.replace('a.getAttribute("href")==="#"+v', 'a.getAttribute("href")==="./"')
    js = json.dumps({"creata": data_testo, "ricette": ricette, "pubblica": True},
                    ensure_ascii=False).replace("<", "\\u003c")
    return ("<!DOCTYPE html>\n<html lang=\"it\"><head><meta charset=\"utf-8\">"
            "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\">"
            "<meta name=\"robots\" content=\"noindex,nofollow\">"
            "<style>[hidden]{display:none!important}body{margin:0}img{max-width:100%}</style>"
            f"{CSS_LETTURA}</head><body>\n"
            f"<script type=\"application/json\" id=\"offline\">{js}</script>\n"
            f"{corpo}\n</body></html>\n")


def main():
    pw = os.environ.get("RICETTARIO_PASSWORD", "")
    if not pw:
        sys.exit("Manca la password: imposta RICETTARIO_PASSWORD. Niente pubblicato.")
    pagina, cartella = sys.argv[1], sys.argv[2]
    uscita = sys.argv[3] if len(sys.argv) > 3 else "ricettario/index.html"
    src = open(pagina, encoding="utf-8").read()
    ricette = carica_ricette(cartella)
    if not ricette:
        sys.exit("Nessuna ricetta trovata: index.html non aggiornato.")

    # Impronta di ricette + pagina: se non cambiano, il sito non si riscrive.
    impronta = hashlib.sha256((json.dumps(ricette, sort_keys=True, ensure_ascii=False) + src).encode()).hexdigest()
    if os.path.exists(uscita) and f'content="{impronta}"' in open(uscita, encoding="utf-8").read():
        print(f"{uscita}: nessuna modifica ({len(ricette)} ricette)")
        return

    oggi = datetime.date.today()
    html = pagina_lettura(src, ricette, f"{oggi.day} {MESI[oggi.month - 1]} {oggi.year}")
    salt, iv = os.urandom(16), os.urandom(12)
    key = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt, ITERAZIONI, 32)
    ct = AESGCM(key).encrypt(iv, html.encode("utf-8"), None)
    e = lambda b: base64.b64encode(b).decode()
    dati = json.dumps({"salt": e(salt), "iv": e(iv), "ct": e(ct), "it": ITERAZIONI})
    out = LUCCHETTO.replace("__PWA__", HEAD_PWA).replace("__HASH__", impronta).replace("__DATI__", dati)
    with open(uscita, "w", encoding="utf-8") as fh:
        fh.write(out)
    print(f"{uscita}: {len(ricette)} ricette cifrate, {len(out)//1024} KB")


if __name__ == "__main__":
    main()
