/* Inglese: testi comuni a tutte le pagine (barra, logo, riquadro "Di' la tua").
   Chiave = testo italiano come appare nella pagina (spazi ridotti a uno), valore = traduzione. */
aoLinguaAggiungi("en", {
  testi: {
    "Home": "Home",
    "Ricettario": "Recipe book",
    "Il mio ricettario": "My recipe book",
    "Tabelle merceologiche": "Food tables",
    "Laboratorio": "Laboratory",
    "Glossario": "Glossary",
    "Pizza maker": "Pizza maker",
    "Pagine del sito": "Site pages",
    "Logo alone.orso: orso con cappello da cuoco": "alone.orso logo: a bear in a chef's hat",
    "Un'idea, una cosa che manca, una critica? Di' la tua, anche senza nome: mi aiuta a migliorare il sito.": "An idea, something missing, a criticism? Have your say, even anonymously: it helps me improve the site.",
    "Un'idea, una cosa che manca, una critica?": "An idea, something missing, a criticism?",
    "Di' la tua": "Have your say",
    "Chiudi": "Close",
    "alone": "alone",
    ".orso": ".orso"
  },
  regole: [
    // segnaposto dei campi data vuoti: gg/mm/aaaa, hh:mm → dd/mm/yyyy, hh:mm
    [/^(?:gg|mm|aaaa)[\/-](?:gg|mm|aaaa)[\/-](?:gg|mm|aaaa)(?:, hh:mm)?$/, m => m.replace(/gg/, "dd").replace(/aaaa/, "yyyy")]
  ]
});
