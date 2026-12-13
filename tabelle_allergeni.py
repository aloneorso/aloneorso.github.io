"""Allergeni (Reg. UE 1169/2011, Allegato II) per gli alimenti delle tabelle.

Si assegnano dalla natura dell'alimento o dalla sua ricetta tipica (nome, categoria, nome inglese
e, per le ricette CREA, l'elenco degli ingredienti). Per i prodotti confezionati fa fede l'etichetta.
Le eccezioni per codice CREA stanno in CORREZIONI: lì si sistemano i casi che le regole sbagliano.
"""
import re, unicodedata

def _n(s):
    return unicodedata.normalize("NFD", str(s or "").lower()).encode("ascii", "ignore").decode()

# parole che indicano l'allergene (cercate come inizio di parola nel testo normalizzato)
REGOLE = {
    "glutine": r"frumento|grano(?! saraceno)|farina(?! di (riso|mais|castagn|ceci|soia|lupin|grano saraceno|mandorl|cocco|nocciol|manioca))|semol|pane|pangrattato|pasta(?! di (mandorl|nocciol|pistacch|olive|acciug))|spaghett|maccheron|tagliatell|lasagn|tortellin|ravioli|gnocch(?!i di patate senza)|orzo|segale|farro|kamut|spelta|avena|cous ?cous|bulgur|seitan|cracker|grissin|biscott|fette biscottate|crostin|pizza|focacc|piadin|torta|crostat|brioche|cornett|merendin|panettone|pandoro|colomba|savoiard|pan di spagna|wafer|cialda|cono|birra|malto|muesli|cornflakes|corn flakes|fiocchi d'avena|crusca|germe di grano|wheat|barley|rye(?![a-z])|oats?(?![a-z])|spelt|bread|noodle|semolina|bulgur|couscous|cannol|strudel|bign|zeppol|sfogliat|cantucc|amarett|panforte|ricciarell|tiramis|babà|baba|crepe|frittell|chiacchier|struffol|cassata|pastiera|panzerott|calzone|arancin|supplì|suppli|tramezzin|panin|hamburger|hot dog|kebab|lasagne|besciamella",
    "crostacei": r"gamber|mazzancoll|scamp|aragost|astice|granch|canocch|cicala di mare|crostace|shrimp|prawn|lobster|crab",
    "uova": r"uov|uovo|tuorl|albume|maionese|frittat|carbonara|eggs?(?![a-z])|pasta all'uovo|pan di spagna|savoiard|pandoro|panettone|colomba|zabaion|meringh|crema pasticcera|tiramis",
    "pesce": r"pesce|acciug|alice|alici|baccal|stoccafiss|branzin|spigol|cefal|cernia|dentice|merluzz|nasell|orata|palombo|pesce spada|platessa|rombo|salmon|sardin[ae](?![a-z])|sardines|sgombr|sogliol|tonn|trot|triglia|anguill|aringa|carpa|luccio|pagell|sarago|razza|ricciola|aguglia|boga|bottarga|caviale|surimi|fish|anchov|cod(?![a-z])|tuna|salmon|sardine|mackerel|trout|ombrina|pesce persico|tinca|coregone|lampuga|lanzardo|sugarello|zerro|menola|alaccia|spratt|bianchett|rana pescatrice|coda di rospo|gallinella|scorfano|nasello|halibut|limanda|pangasio|tilapia|persico",
    "arachidi": r"arachid|nocciolin|peanut",
    "soia": r"soia|soja|tofu|tempeh|edamame|miso|soy",
    "latte": r"latte(?! di (soia|cocco|mandorl|riso|avena|nocciol))|latt[ei]c|yogurt|yoghurt|formagg|burro(?! di (arachid|cacao|karit))|panna|ricotta|mozzarell|parmigian|grana|pecorin|gorgonzol|fontina|asiago|provolon|scamorz|stracchin|crescenza|mascarpone|caciocavall|caciott|emmental|gruyere|groviera|taleggio|bel paese|brie|camembert|feta|fiocchi di latte|quartirolo|robiola|squacquerone|burrata|stracciatella|caprino|primo sale|montasio|bitto|toma(?![a-z])|raschera|castelmagno|fior di latte|gelato|besciamella|cappuccino|cioccolato al latte|milk|cheese|butter(?![a-z])|cream|whey|siero|kefir|budino|crema pasticcera|panna cotta|tiramis|cannol|cassata|pastiera|lasagne|carbonara",
    "frutta_guscio": r"mandorl|nocciol|noci(?![a-z])|anacard|pistacch|pecan|noci del brasile|noce del brasile|macadamia|almond|hazelnut|walnut|cashew|pistachio|marzapan|torrone|amarett|cantucc|panforte|gianduia|nutella",
    "sedano": r"sedan|celery|celeriac",
    "senape": r"senape|mostarda|mustard",
    "sesamo": r"sesam|tahin|tahina|sesame",
    "solfiti": r"vino|vini(?![a-z])|spumante|champagne|prosecco|marsala|vermut|vermouth|aceto|albicocche secche|fichi secchi|prugne secche|frutta secca disidratata|wine|sidro",
    "lupini": r"lupin",
    "molluschi": r"vongol|cozz|mitil|ostrica|ostriche|oyster|calamar|seppi|polpo|polpi|polipo|moscardin|totan|lumac|chiocciol|cannolicch|capesant|cappesant|fasolar|telline|murice|garusol|lumachin|mollusc|squid|octopus|cuttlefish|clam|mussel|oyster|scallop|snail",
}
RX = {k: re.compile(r"(?<![a-z])(" + v + ")") for k, v in REGOLE.items()}

# categorie CREA che portano un allergene per natura
CAT = {
    "formaggi e latticini": ["latte"],
    "latte e yogurt": ["latte"],
}

# correzioni per nome CREA: {"nome": {"+": [...], "-": [...]}}; "+" = ricetta tipica, "-" = falso positivo
CORREZIONI = {
    "Croissants": {"+": ["glutine", "uova", "latte"]},
    "Cornetti": {"+": ["uova", "latte"]},
    "Lievito di birra, compresso": {"-": ["glutine"]},
    "Burro d'arachidi": {"-": ["latte"]},
    "Soia, bevanda": {"-": ["latte"]},
    "Soia, yogurt": {"-": ["latte"]},
    "Kebab solo carne": {"-": ["glutine"]},
    "Hamburger piccolo, solo carne, fast food": {"-": ["glutine"]},
    "Cheese burger, fast food": {"+": ["glutine"]},
    "Chicken Nuggets, fast food": {"+": ["glutine"]},
    "Involtini Primavera": {"+": ["glutine"]},
    "Tabulè": {"+": ["glutine"]},
    "Gelato confezionato, ghiacciolo all'arancio": {"-": ["latte"]},
    "Gelato confezionato, sorbetto al limone, in vaschetta": {"-": ["latte"]},
    "Torrone alla mandorla": {"+": ["uova"]},
    "Panettone": {"+": ["latte"]},
    "Torta margherita": {"+": ["uova", "latte"]},
    "Baba' al rhum": {"+": ["uova"]},
    "Cannoli alla crema, industriale": {"+": ["uova"]},
    "Crema di nocciole e cacao": {"+": ["latte"]},
    "Lenti colorate ripiene di cioccolato": {"+": ["latte"]},
    "Cioccolato, al latte con nocciole": {},
    "Merluzzo o nasello, bastoncini di pesce, surgelati": {"+": ["glutine"]},
    "Castagnaccio": {"-": ["latte"]},  # latte solo in 1 campione su più: l'acqua è l'ingrediente
    "Babaco, fresco": {"-": ["glutine"]},
}

ORDINE = ["glutine","crostacei","uova","pesce","arachidi","soia","latte","frutta_guscio","sedano","senape","sesamo","solfiti","lupini","molluschi"]

def allergeni(nome, cat, en="", ing="", codice=""):
    ing = re.sub(r"(?<=[a-z0-9.])(?=[A-Z])", " | ", str(ing or ""))  # "26 gVino bianco" -> "26 g | Vino bianco"
    t = _n(nome) + " | " + _n(en) + " | " + _n(ing)
    s = set(CAT.get(_n(cat), []))
    for k, rx in RX.items():
        if rx.search(t):
            s.add(k)
    if _n(cat) == "prodotti della pesca":
        s.discard("uova")  # uova di pesce (bottarga, caviale): non sono l'allergene "uova"
        if not (s & {"crostacei", "molluschi"}):
            s.add("pesce")
    c = CORREZIONI.get(nome, {})
    s |= set(c.get("+", [])); s -= set(c.get("-", []))
    return [k for k in ORDINE if k in s]
