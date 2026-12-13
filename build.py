#!/usr/bin/env python3
"""Genera index.html: la versione pubblica, solo lettura, del Ricettario Orso.

Uso: python3 build.py PAGINA.html CARTELLA_RICETTE [index.html]
  PAGINA.html      sorgente della pagina Ricettario Orso (artifact)
  CARTELLA_RICETTE cartella con un file JSON per ricetta (export del database)
"""
import json, glob, os, re, sys, datetime

MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio",
        "agosto", "settembre", "ottobre", "novembre", "dicembre"]

# Nasconde tutto ciò che scrive o richiede Claude: resta solo la lettura.
CSS_PUBBLICA = """<style id="sola-lettura">
#side>.panel:first-child,#bulk,#offRow,#offSt,#lock,#edit,#del,#save,#calcN,#photoWrap{display:none!important}
</style>"""


def carica_ricette(cartella):
    ricette = []
    for f in sorted(glob.glob(os.path.join(cartella, "*.json"))):
        with open(f, encoding="utf-8") as fh:
            d = json.load(fh)
        data = d.get("data", d)
        rid = d.get("id") or os.path.basename(f)[:-5]
        r = {k: v for k, v in data.items() if k not in ("originale",)}
        r["id"] = rid
        ricette.append(r)
    ricette.sort(key=lambda r: r.get("creata") or 0, reverse=True)
    return ricette


def main():
    pagina, cartella = sys.argv[1], sys.argv[2]
    uscita = sys.argv[3] if len(sys.argv) > 3 else "index.html"
    src = open(pagina, encoding="utf-8").read()
    i = src.find("<title>")
    j = src.rfind("</body>")
    corpo = src[i:j if j > i else len(src)].rstrip()
    # Testi della pagina adattati al sito pubblico
    corpo = corpo.replace("Copia offline del ${OFF.creata}", "Aggiornato al ${OFF.creata}")
    corpo = re.sub(r"<p>Incolla una ricetta:.*?</p>",
                   "<p>Il ricettario di alone.orso: ingredienti a blocchi A, B, C… e preparazione scritta con le lettere. "
                   "Temperature e tempistiche sono sempre indicate per intero.</p>", corpo, count=1, flags=re.S)
    corpo = re.sub(r'<script[^>]*id="offline"[^>]*>.*?</script>', "", corpo, flags=re.S)

    ricette = carica_ricette(cartella)
    if not ricette:
        sys.exit("Nessuna ricetta trovata: index.html non aggiornato.")
    # Se ricette e pagina non sono cambiate, non tocca il file (niente pubblicazione inutile)
    if os.path.exists(uscita):
        vecchio = open(uscita, encoding="utf-8").read()
        m = re.search(r'<script type="application/json" id="offline">(.*?)</script>', vecchio, re.S)
        try:
            prima = json.loads(m.group(1))["ricette"] if m else None
        except ValueError:
            prima = None
        if prima == ricette and corpo in vecchio:
            print(f"{uscita}: nessuna modifica ({len(ricette)} ricette)")
            return
    oggi = datetime.date.today()
    dati = {"creata": f"{oggi.day} {MESI[oggi.month - 1]} {oggi.year}", "ricette": ricette, "pubblica": True}
    js = json.dumps(dati, ensure_ascii=False).replace("<", "\\u003c")

    html = ("<!DOCTYPE html>\n<html lang=\"it\"><head><meta charset=\"utf-8\">"
            "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\">"
            "<style>[hidden]{display:none!important}body{margin:0}img{max-width:100%}</style>"
            f"{CSS_PUBBLICA}</head><body>\n"
            f"<script type=\"application/json\" id=\"offline\">{js}</script>\n"
            f"{corpo}\n</body></html>\n")
    with open(uscita, "w", encoding="utf-8") as fh:
        fh.write(html)
    print(f"{uscita}: {len(ricette)} ricette, {len(html)//1024} KB")


if __name__ == "__main__":
    main()
