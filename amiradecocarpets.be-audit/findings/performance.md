# Prestatiecontrole: amiradecocarpets.be (alleen labmetingen)

## Methode en kanttekeningen
- PageSpeed Insights-API: quotum bereikt (geen sleutel), geen CrUX. Geen velddata, dus of de Core Web Vitals slagen is NIET bevestigd met velddata op het 75e percentiel.
- Lokaal gemeten met Playwright/Chromium via de proxy van de testomgeving. Mobiel: 412x823, CPU 4x vertraagd, RTT 150 ms, 1,6 Mbps. Desktop: RTT 40 ms, 10 Mbps. Eén meting per pagina, 4 s wachten na het laden. TBT = som van (lange taak - 50 ms) via PerformanceObserver (benadering voor INP, geen echte INP).
- Betrouwbaarheid: de proxy gaf af en toe 502-fouten op bestanden van de site (hero-afbeeldingen, bootstrap.min.js, aos.js, winkelmandje-XHR); de 404's op oude afbeeldingen van webshop02 waren echt. Dat vergroot de spreiding van LCP en FCP (bv. FCP 9 s op binnenpagina's, CLS > 1 op categorieën op desktop). Beschouw de absolute waarden als indicatief en meet opnieuw met een PSI-sleutel of WebPageTest. Sandbox: de eigen Chromium van Playwright, niet render_page van claude-seo.

## Resultaten
| Pagina | Toestel | TTFB | FCP | LCP | CLS | TBT | Volledig geladen | Verzoeken / bytes |
|---|---|---|---|---|---|---|---|---|
| / | mobiel | 0,59 s | 3,2 s | 4,7 s (afb. 32.webp, 171 KB) | 0,06 | 650 ms | 22,3 s | 93 / 1,97 MB |
| / | desktop | 0,74 s | 1,6 s | 2,9 s (afb. 40.webp, 951 KB) | 0,01 | 271 ms | 11,5 s | 93 / 1,99 MB |
| /nl/tapijten | mobiel | 0,74 s | 9,3 s* | 16,6 s* (placeholder nophoto.webp) | 0,62* | 455 ms | 24,7 s | 89 / 0,64 MB |
| /nl/tapijten | desktop | 0,77 s | 1,7 s | 3,5 s (DIV) | 1,46* | 240 ms | 11,7 s | 95 / 0,65 MB |
| /nl/catalog-14/tapijten | mobiel | 0,86 s | 9,4 s* | 9,5 s* | 0,27* | 626 ms | 13,1 s | 89 / 0,64 MB |
| /nl/catalog-14/tapijten | desktop | 0,74 s | 9,2 s* | 9,2 s* | 1,38* | 259 ms | 17,5 s | 94 / 0,66 MB |

(*opgedreven of vertekend door 502-fouten van de proxy; de richting blijft consistent: categoriepagina's verspringen sterk.) De bytetotalen zijn gebaseerd op content-length en zijn dus een onderschatting voor de 2 categoriepagina's.

## LCP
- Hero op de homepage: een slider die wisselt. Het LCP-element verschilt per laadbeurt (53.webp wordt vooraf geladen, maar 32.webp of 40.webp werd het LCP-element), dus die ene preload helpt maar voor één slide. De hero-afbeelding op desktop woog 951 KB.
- Onderdelen (homepage, bij benadering): TTFB 0,6-0,74 s; laadvertraging ca. 0,03-0,07 s; laadtijd ca. 0,9 s desktop / 1,9 s mobiel; weergavevertraging ca. 1,2 s desktop / 2,1 s mobiel (geblokkeerd door 22 CSS-bestanden en synchrone scripts). De weergavevertraging is het grootste deel, niet het downloaden.
- Categoriepagina's: het LCP-element is een placeholder in het productraster (nophoto.webp van cdnnen) of tekst/div, wat erop wijst dat de lazy-loaded productafbeeldingen (jquery.lazyload) laat binnenkomen.

## Blokkerende bestanden en gewicht
- 22-23 stylesheets en 37-38 scripts, 89-95 verzoeken per pagina. Op de homepage ongeveer 243 KB script en 67 KB CSS overgedragen (gecomprimeerd).
- Dubbele bibliotheken bevestigd: jQuery 1.7.2 én 1.9.1 (beide erg oud en kwetsbaar); GSAP 3.12.2 via cdnjs (+TextPlugin, ScrollTrigger) én een lokale gsap.min.js; Font Awesome 4.7 + FA 5 all.css + v4-shims (3 FA-stylesheets, 3 lettertypefamilies); jQuery UI + jquery-ui-1.7.1-CSS + i18n 1.7.2; twee validatiebibliotheken (validate + validationEngine); fancybox, jPages, nailthumb, lazyload, matchHeight, sticky.
- Derden: cdnnen.proxi.tools (CDN van het platform, 46 verzoeken), cdnjs (3 GSAP-scripts), fonts.googleapis/gstatic (3 lettertypen). Geen advertenties of analytics zichtbaar in rust. Extra verbindingen kosten tijd op mobiel (4 domeinen).
- Op elke pagina 404's voor oude afbeeldingen (webshop02/media/images/btn.png, h1.png, basket.png, badge1/3.png, left-content.png, webshop04 sep.png): verspilde verzoeken en een teken van dode CSS.
- DOM met 1.366-1.473 elementen (onder 1.500, maar dichtbij).

## Caching
- HTML: no-store, no-cache, must-revalidate (geen back/forward-cache, geen CDN-caching; TTFB 0,6-0,86 s, op sommige pagina's boven de goede drempel van 0,8 s).
- JS/CSS via CDN: 1 jaar immutable, brotli (goed). Lokale JS/CSS: 1 jaar immutable met versie in `?ver=` (goed), maar alleen gzip.
- Afbeeldingen: wisselend. Sommige max-age=30 dagen, sommige 1 uur, en enkele galerij- en logoafbeeldingen met no-store (6 op de homepage). Herstellen.
- Lettertypen: 1 jaar (goed).

## CLS
- Homepage laag (0,01-0,06 in het lab). Categoriepagina's verspringen sterk in het lab (0,27-1,46, deels vertekend door de proxy): productraster met lazy-loaded afbeeldingen, en nailthumb/matchHeight-JavaScript dat na het laden de afmetingen aanpast. Reserveer de beeldverhouding van afbeeldingen in CSS.

## Oplossingen op volgorde van prioriteit
1. **Kritiek:** HTML cachen voor anonieme bezoekers (bv. s-maxage 60-300 plus stale-while-revalidate) en no-store weglaten zodat de back/forward-cache werkt; streef naar TTFB < 0,5 s. (Op platformniveau; vragen aan Proxi.)
2. **Kritiek:** blokkerende bestanden wegwerken: alle scripts met defer laden, kritieke CSS inline zetten, plugin-CSS (slick, aos, fancybox, validationEngine, jquery-ui) alleen laden waar nodig; de 22 CSS-bestanden samenvoegen en verkleinen.
3. **Hoog:** dubbele bibliotheken verwijderen: één jQuery (1.7.2 schrappen), één GSAP (lokale of cdnjs-kopie schrappen), één Font Awesome (v4 + shims schrappen, of iconen als SVG gebruiken).
4. **Hoog:** hero-slider: responsieve srcset leveren (mobiel 171 KB tegenover desktop 951 KB; comprimeren tot ca. 150-250 KB), alleen de eerste slide vooraf laden, fetchpriority alleen op de eerste slide, latere slides lazy laden.
5. **Hoog:** categoriepagina's: expliciete breedte/hoogte of aspect-ratio op producttegels, JavaScript voor gelijke hoogtes (matchHeight/nailthumb) vervangen door CSS grid om CLS op te lossen; alleen afbeeldingen onder de vouw lazy laden.
6. **Gemiddeld:** minder werk op de hoofdthread op mobiel (TBT 450-650 ms bij 4x): GSAP/ScrollTrigger/AOS pas laden wanneer nodig, de initialisatie in het jQuery-ready-blok opsplitsen.
7. **Gemiddeld:** verwijzingen naar oude afbeeldingen (404) en no-store op afbeeldingen herstellen; afbeeldingen minstens 30 dagen cachen.
8. **Gemiddeld:** brotli voor lokale bestanden; Google Fonts zelf hosten met font-display:swap en preconnect.
9. **Laag:** jQuery bijwerken naar 3.x met migrate als het platform dat toelaat; DOM onder 1.500 elementen houden.

## Status Core Web Vitals (lab, alleen indicatief)
- LCP: homepage mobiel 4,7 s = slecht (moet opgelost worden), desktop 2,9 s = verbetering nodig.
- CLS: homepage in orde; categoriepagina's slecht (lab).
- INP: niet meetbaar in het lab; TBT van 240-650 ms wijst op een risico (verbetering nodig op mobiel).

## Prestatiescore: 38/100
