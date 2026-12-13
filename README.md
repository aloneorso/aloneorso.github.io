# Ricettario Orso

Spazio privato di alone.orso, protetto da password: https://aloneorso.github.io

Le ricette in `index.html` sono cifrate (AES-256-GCM, chiave da PBKDF2-SHA256): senza la password non si leggono. `build.py` genera la pagina partendo dal Ricettario in Claude; la password non viene mai salvata qui.
