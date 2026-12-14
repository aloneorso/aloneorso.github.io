"""Righe da mettere nell'<head> di ogni pagina per rendere il sito installabile come app (PWA).
Le usano build_home.py, build_tabelle.py, build_laboratorio.py e build.py.
Il resto è in manifest.webmanifest, sw.js e icone/."""

HEAD_PWA = """<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#1d3f6e" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#14294a" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/icone/icona.svg" type="image/svg+xml">
<link rel="icon" href="/icone/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/icone/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="alone.orso">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<script>if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}))</script>
<script>try{var l=JSON.parse(localStorage.getItem("aloneorso-unita-v1")||"{}").lingua;if(l&&l!=="it"){document.documentElement.lang=l;document.documentElement.classList.add("ao-tr");setTimeout(function(){document.documentElement.classList.remove("ao-tr")},3000)}}catch(e){}</script><style>html.ao-tr body{visibility:hidden}</style>
<script src="/unita.js" defer></script>"""
