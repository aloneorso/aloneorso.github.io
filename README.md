# alone.orso

Sito personale di alone.orso: https://aloneorso.github.io

- `index.html` — la home pubblica: la teoria del gusto in tre dimensioni, i cenni storici e il cubo 3D, con la zona "Le pagine" dove si aggiungono i link alle altre pagine. Si genera con `python3 build_home.py PAGINA.html` partendo dal Ricettario in Claude.
- `ricettario/` — il Ricettario Orso, protetto da password. Le ricette sono cifrate (AES-256-GCM, chiave da PBKDF2-SHA256): senza la password non si leggono. `build.py` genera la pagina; la password non viene mai salvata qui.

Per una nuova pagina: una cartella `nome/index.html`, un link nella barra `.nav` e una scheda `.pg` in "Le pagine" (in Claude e qui).
