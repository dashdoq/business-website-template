# Technische SEO-bevindingen - www.amiradecocarpets.be (21-11-2026)
Score: 66/100. Platform: Proxi (PHP, server-side gerenderd; niet afhankelijk van JavaScript-rendering, geen SPA). Resultaat per onderdeel: crawlbaarheid OK, indexeerbaarheid DEELS, beveiliging DEELS, URL's DEELS, mobiel OK (viewport aanwezig), JavaScript-rendering OK, gestructureerde data OK (LocalBusiness- en Product-JSON-LD op 99 van 102 pagina's), IndexNow niet ingesteld.

## Kritiek
Geen.

## Hoog
1. **Een fout in de template maakt 404-crawlvallen.** Op vrijwel elke pagina staan links met een letterlijke `{url}`: /{url}, /nl/catalog-14/{url}, /nl/catalog-14/tapijten/{url}, /nl/nl/{url}, /catalog/c/review/form/ca/14/ar/{url} (allemaal 404, zonder titel). Ze verspillen crawlbudget en verschijnen als kapotte links in Google Search Console. Oplossing: Proxi-support (de placeholder in de template wordt niet ingevuld).
2. **Dubbele URL-patronen voor categorieën.** De sitemap bevat 70 URL's onder /nl/catalog-14/... (de canonieke variant), maar interne links gebruiken ook /nl/dekens, /nl/tapijten, /nl/lopers, /nl/sierkussens, /nl/kindertapijtjes, /nl/laatste-stock, /nl/marrokaanse-vintage, /nl/online-shop (200, canonical → /nl/catalog-14/...), daarnaast /nl/tapijten-19 en /nl/kunstgras-18 (beide canonical → /nl/catalog-14/tapijten, dus kunstgras-18 verwijst naar de verkeerde categorie), /nl/nl/online-shop en /nl/catalog-14/nl/online-shop (foutief verdubbelde paden, 200), en /nl/catalog-14 (canonical → /). Er zijn canonicals, dus het risico is beperkt, maar kunstgras-18 → tapijten is een fout signaal. Oplossing: menu- en footerlinks naar de canonieke variant laten wijzen (menu-editor in het beheer); 301-doorverwijzingen en de canonical van kunstgras-18 via Proxi-support.
3. **Dubbele productvarianten.** /nl/catalog-14/tapijten/malagha-2226 tot -2231 (6 URL's) hebben /malagha als canonical; cleaner-500-ml-906 is bereikbaar onder /tapijten/, /sierkussens/ en /dekens/ (canonical /dekens/, de versie in de sitemap). Door de canonical is dit in orde, maar ze worden intern gelinkt; link alleen naar de canonieke URL. Gemiddeld tot hoog.

## Gemiddeld
4. **Ketting van doorverwijzingen voor host en protocol.** http://amiradecocarpets.be → http://www → https://www (2 stappen); https://amiradecocarpets.be → http://www.amiradecocarpets.be → https://www (2 stappen, via onbeveiligd http). Komt correct uit op https://www, maar zou één stap moeten zijn. Oplossing: Proxi-support of de instelling voor DNS-doorverwijzing.
5. **Meta-descriptions ontbreken op 85 van de 102 pagina's** (alle product- en categoriepagina's). Dubbele titels: de homepagetitel wordt door 3 URL's gedeeld, "Tapijt bestellen" 4x, "Vloerkleden Wetteren" 2x, Dekens/Sierkussens 2x, en kale titels zoals "LOPERS", "KINDERTAPIJTJES", "Laatste Stock" (zonder merk of zoekwoord). Oplossing: de SEO-velden titel en beschrijving per categorie en product invullen in het Proxi-beheer.
6. **Koppen.** De homepage heeft een lege H1 plus twee identieke H1's (met "||"-scheidingstekens); 2 pagina's zonder H1 (de 404-templates); herhaalde H2 "Inloggen". Oplossing: pagina-editor van Proxi of support.
7. **Beveiligingsheaders.** De CSP staat alles toe (`default-src * 'unsafe-inline' 'unsafe-eval'`, in feite geen bescherming); HSTS mist includeSubDomains/preload; X-Frame-Options SAMEORIGIN, nosniff, Referrer-Policy en Permissions-Policy zijn aanwezig. Oplossing: op platformniveau, via support; weinig SEO-impact.
8. **Caching.** HTML wordt verstuurd met `Cache-Control: no-store, no-cache`, Expires 1981, een PHPSESSID-cookie plus codePromoValid/displayOrder-cookies bij elk antwoord, en `Vary: User-Agent`. Dat verhindert caching via een CDN en de back/forward-cache en vertraagt herhaalde bezoeken (zie performance.md). `Vary: User-Agent` wijst op aparte uitvoer per apparaat. Via support.
9. **Af en toe verbroken serververbindingen** (vastgesteld tijdens de crawl). Googlebot kan daardoor trager crawlen. Aankaarten bij de hosting van Proxi; crawlstatistieken in Search Console opvolgen.
10. De interne pagina /nl/confidentiality_ws is de enige pagina met noindex (geen canonical, niet in de sitemap): aanvaardbaar en bewust. Geen probleem.

## Laag
11. 689 afbeeldingen zonder alt-tekst op 102 pagina's (homepage: 6 van 16). Alt-teksten toevoegen in het beheer.
12. **Sitemap:** geldig (robots.txt verwijst naar https://www.amiradecocarpets.be/sitemap.xml, 200, geldige urlset), 78 URL's, slechts 1 lastmod-vermelding (volgens deze controle), dus geen signalen over actualiteit. Homepage staat erin zonder afsluitende slash. De sitemap bevat geen niet-canonieke of noindex-URL's (goed). Bij Proxi vragen naar lastmod. (De sitemapcontrole telde 77 van 78 met lastmod; zie sitemap.md.)
13. De sitemap bevat /nl/tapijten-2 en /nl/kunstgras-3 (infopagina's), terwijl de shopcategorieën op dezelfde zoekwoorden mikken: mogelijke kannibalisatie; nakijken.
14. De parameter-URL /nl/vloerkleden?idgallery=13&idcible=Gallery heeft correct /nl/vloerkleden als canonical (OK); /catalog/c/review/form/... is een crawlbare formulier-URL die niet in robots.txt is uitgesloten; Disallow toevoegen als dat kan.
15. **robots.txt:** staat alles toe (ook AI-crawlers, volgens de commentaarregels bewust), sluit /admin/ e.d. uit en blokkeert AhrefsBot (geen nadeel voor Google; beperkt audits met externe tools). De groep voor AhrefsBot bevat ook de uitsluitingen voor wishlist en account, die alleen voor die bot gelden. `/*/catalog-*/wishlist` en het aanmaken van een account zijn dus NIET geblokkeerd voor Google en anderen; wishlist-URL's kunnen gecrawld worden. Verplaatsen naar de groep `*` (via support).
16. **IndexNow:** geen sleutelbestand (/indexnow.txt 404), niet ingesteld. Weinig waarde voor Google, nuttig voor Bing/Yandex/Naver; Proxi zou het moeten ondersteunen; anders indienen via Bing Webmaster Tools.
17. **hreflang:** geen; eentalige nl-BE-site, niet nodig. `html lang="nl"` (zou `nl-BE` kunnen zijn).
18. **404-afhandeling:** een niet-bestaande URL geeft een correcte 404-status (geen soft 404).

## Interne links
Alle 78 sitemap-URL's krijgen in de crawl minstens één interne link (geen weespagina's). De diepte is beperkt (catalogus 3-4 niveaus in de URL, bereikbaar via het menu). De duplicaten buiten de sitemap zijn 24 pagina's die via menu- of tekstlinks gevonden werden (zie punten 1-3).

## Mobiel / JavaScript / Core Web Vitals
Viewport-meta aanwezig; server-side gerenderde inhoud (de ruwe HTML bevat de volledige tekst; geen SPA). Een verborgen venster met het cookiebeleid voegt op elke pagina ca. 1500 woorden toe, wat de inhoudelijke signalen kan verwateren (overweeg Proxi te vragen dit pas later te laden). Core Web Vitals en visueel: zie findings/performance.md en visual.md. HTML van de homepage ca. 136 KB, antwoordtijd ca. 1,4-2 s (gemeten door de crawler), eerder traag.

## Volgorde van aanpak
1) `{url}`-fout (Proxi) 2) interne links naar canonieke URL's, kunstgras-18 corrigeren 3) doorverwijzing in één stap naar https://www 4) meta-descriptions, titels en H1 5) groepen in robots.txt, sessiecookies/caching, CSP 6) alt-teksten, lastmod, IndexNow.
