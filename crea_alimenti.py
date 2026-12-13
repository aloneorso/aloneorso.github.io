#!/usr/bin/env python3
"""Costruisce tabelle/alimenti.json dai dati CREA (Tabelle di composizione degli alimenti).

Uso: python3 crea_alimenti.py crea_alimenti_grezzo.json [tabelle/alimenti.json]

Il file grezzo è una lista di righe [codice, nome, categoria, nome inglese, nome scientifico,
parte edibile, porzione, ingredienti (piatti tipici), {valori}] letta dalle schede di
https://www.alimentinutrizione.it/tabelle-nutrizionali/<codice>. I valori non vengono modificati:
qui si calcolano solo sale (sodio x 2,5), omega 3 e omega 6, e si assegnano gli allergeni.
Per aggiungere alimenti basta aggiungere righe al file grezzo (anche da altre fonti, con il campo fonte).
"""
import json, re, sys, unicodedata
sys.path.insert(0, __import__("os").path.dirname(__file__))
from tabelle_campi import GRUPPI, CAMPI, ALLERGENI
from tabelle_allergeni import allergeni

grezzo = json.load(open(sys.argv[1], encoding="utf-8"))
out = sys.argv[2] if len(sys.argv) > 2 else "tabelle/alimenti.json"

def n(v):
    return 0 if v == "tr" else v if isinstance(v, (int, float)) else None

def somma(v, keys):
    xs = [n(v.get(k)) for k in keys]
    if all(x is None for x in xs):
        return None
    if n(v.get(keys[0])) is None:  # serve almeno il primo (ALA o linoleico)
        return None
    return round(sum(x or 0 for x in xs), 2)

alimenti = []
for c, nome, cat, en, sci, ed, por, ing, v in grezzo:
    v = dict(v)
    if n(v.get("na")) is not None:
        v["sale"] = round(n(v["na"]) * 2.5 / 1000, 2) if v["na"] != "tr" else "tr"
    o3 = somma(v, ["ala", "epa", "dha"])
    o6 = somma(v, ["la", "aa"])
    if o3 is not None: v["o3"] = o3
    if o6 is not None: v["o6"] = o6
    a = {"c": c, "n": nome, "cat": cat, "v": v, "al": allergeni(nome, cat, en, ing)}
    for k, x in (("en", en), ("sci", sci), ("ed", ed), ("por", por)):
        if x: a[k] = x
    alimenti.append(a)

alimenti.sort(key=lambda a: unicodedata.normalize("NFD", a["n"].lower()))
dati = {
    "fonte": "CREA, Centro di ricerca Alimenti e Nutrizione: Tabelle di composizione degli alimenti, aggiornamento 2019",
    "url": "https://www.alimentinutrizione.it/sezioni/tabelle-nutrizionali",
    "gruppi": GRUPPI,
    "campi": [dict(k=k, l=l, u=u, g=g, **({"base": 1} if b else {}), **({"alt": alt} if alt else {})) for k, l, u, g, b, alt in CAMPI],
    "allergeni": ALLERGENI,
    "alimenti": alimenti,
}
json.dump(dati, open(out, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"{out}: {len(alimenti)} alimenti")
