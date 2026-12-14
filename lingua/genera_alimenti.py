#!/usr/bin/env python3
"""Genera lingua/en/alimenti.js: i nomi degli alimenti CREA in inglese, presi dal campo "en"
di tabelle/alimenti.json (nomi inglesi ufficiali delle tabelle CREA).
Da rilanciare quando cambia alimenti.json:  python3 lingua/genera_alimenti.py"""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(R, "tabelle", "alimenti.json"), encoding="utf-8"))
nomi = {a["n"]: a["en"] for a in d["alimenti"] if a.get("en")}
js = ("/* Inglese: nomi degli alimenti delle Tabelle merceologiche (CREA), generato da lingua/genera_alimenti.py.\n"
      "   Non modificare a mano: rilanciare lo script. Usato da Tabelle e home (alimenti scritti nel cubo). */\n"
      "aoLinguaAggiungi(\"en\", { testi: " + json.dumps(nomi, ensure_ascii=False, indent=0) + " });\n")
open(os.path.join(R, "lingua", "en", "alimenti.js"), "w", encoding="utf-8").write(js)
print(f"lingua/en/alimenti.js: {len(nomi)} nomi")
