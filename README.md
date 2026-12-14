# alone.orso

Sito personale di alone.orso: https://aloneorso.github.io

- `index.html` — la home pubblica: la teoria del gusto in tre dimensioni, i cenni storici e il cubo 3D, con la zona "Le pagine" dove si aggiungono i link alle altre pagine. Si genera con `python3 build_home.py PAGINA.html` partendo dal Ricettario in Claude.
- `ricettario/` — il Ricettario Orso, protetto da password. Le ricette sono cifrate (AES-256-GCM, chiave da PBKDF2-SHA256): senza la password non si leggono. `build.py` genera la pagina; la password non viene mai salvata qui.

- `tabelle/` — le Tabelle merceologiche, pubbliche: 900 alimenti del CREA (Tabelle di composizione degli alimenti) per 100 g, con ricerca, filtri, scelta delle colonne, allergeni ed export Excel. La pagina si genera con `python3 build_tabelle.py PAGINA.html`; i dati (`tabelle/alimenti.json`) con `python3 crea_alimenti.py crea_alimenti_grezzo.json`. Campi in `tabelle_campi.py`, regole degli allergeni in `tabelle_allergeni.py`. Per aggiungere alimenti si aggiungono righe al file grezzo. Nella stessa pagina c'è il calendario di frutta e verdura di stagione (fonte MASAF, «Sai quel che mangi»), collegato alle schede CREA: i dati sono la costante `STG` nello script della pagina.
- `laboratorio/` — il Laboratorio, pubblico: enzimi della panificazione, lieviti e batteri lattici, lievito di birra con convertitore, biga, poolish, lievito madre e licoli, e la guida per far nascere il proprio licoli con calcolatore dei rinfreschi e diario (salvato solo nel browser di chi lo usa). Si genera con `python3 build_laboratorio.py PAGINA.html`.
- `glossario/` — il Glossario di cucina, pubblico: 165 termini tecnici (cotture, tagli, impasti, pasticceria, salse, scienza del gusto, cucina moderna, ingredienti tecnici) con ricerca, filtro per argomento e rimandi tra le voci, senza link alle ricette. Si genera con `python3 build_glossario.py PAGINA.html`.
- Contatore dei visitatori in home: GoatCounter (gratuito, senza cookie). Si accende scrivendo il codice del sito in `GOATCOUNTER` dentro `build_home.py` e rigenerando la home.

Per una nuova pagina: una cartella `nome/index.html`, un link nella barra `.nav` e una scheda `.pg` in "Le pagine" (in Claude e qui).

App installabile (PWA): `manifest.webmanifest`, `sw.js` e le icone in `icone/` fanno installare il sito sul telefono e lo fanno funzionare offline. Le righe per l'`<head>` stanno in `pwa.py` e i build le aggiungono da soli; una pagina nuova le deve avere e va aggiunta all'elenco `PAGINE` in `sw.js`. Se si cambia il modo di salvare (non le pagine), si alza `VERSIONE` in `sw.js`.
