# Sitemapcontrole: https://www.amiradecocarpets.be (offline, 21-11-2026)

Bronnen: raw/sm.xml (78 URL's), raw/crawl-snapshot.jsonl (104 rijen). Er zijn geen live verzoeken gedaan.

## Overzicht van de validatie
| Controle | Resultaat |
|---|---|
| Geldige XML, één urlset, onder 50.000 URL's / 50 MB | OK (78 URL's) |
| Dubbele vermeldingen in de sitemap | OK (78 uniek) |
| Vermelde URL's met 404, doorverwijzing of noindex | OK (0 van 78) |
| Vermelde URL's waarvan de canonical elders naartoe wijst | OK (0 van 78); elke vermelde URL is naar zichzelf canoniek |
| Elke vermelde URL is door de crawl gevonden | OK (alle 78 in_sitemap=true) |
| lastmod | Grotendeels OK: 77/78 aanwezig, W3C-formaat. Spreiding: 2026-02 x5, 03 x35, 04 x16, 05 x21, dus niet allemaal gelijk. Alleen de homepage heeft er geen |
| changefreq / priority | Aanwezig op alle 78 (allemaal "monthly" / "0.8"). Google negeert ze; geen waarde (info) |
| Afbeeldingen / hreflang | Geen. De namespaces voor video en xhtml zijn gedeclareerd maar ongebruikt |

Kern: de sitemap is in orde. De 22 gecrawlde pagina's die er niet in staan, zijn bijna allemaal niet-canonieke duplicaten, een noindex-pagina of 404-afval uit de template; ze weglaten is dus correct. Voeg ze niet toe.

## Problemen per URL
| Ernst | URL | Probleem | Oplossing (gehost platform) |
|---|---|---|---|
| Gemiddeld | /nl/catalog-14 (gecrawld) | Niet in de sitemap, canonical is "/". Terecht uitgesloten | Niets voor de sitemap. De crawl toont dat ze nog intern gelinkt wordt |
| Gemiddeld | 8 korte categorie-URL's: /nl/dekens, /nl/kindertapijtjes, /nl/laatste-stock, /nl/lopers, /nl/marrokaanse-vintage, /nl/online-shop, /nl/sierkussens, /nl/tapijten | Duplicaat van /nl/catalog-14/<slug>, canonical wijst naar de lange vorm. Terecht uitgesloten, maar het platform linkt nog naar de korte vorm | Nagaan naar welke vorm de menu's linken. Als het platform het toelaat, menu's en interne links de canonieke /nl/catalog-14/-vorm laten gebruiken. Anders op de canonical-tag vertrouwen |
| Gemiddeld | /nl/tapijten-19, /nl/kunstgras-18 | Canonical is /nl/catalog-14/tapijten. Dat kunstgras-18 naar de tapijtencategorie verwijst, is waarschijnlijk een fout in het platform | De kunstgraspagina nakijken in het Proxi-beheer. De sitemap vermeldt /nl/kunstgras-3 als kunstgraspagina; bevestigen dat dat de bedoelde is |
| Gemiddeld | /nl/tapijten-2 en /nl/vloerkleden | Beide vermeld en naar zichzelf canoniek, terwijl /nl/catalog-14/tapijten ook bestaat. Mogelijke inhoudelijke overlap of kannibalisatie | Nagaan of elke pagina een eigen doel en eigen inhoud heeft |
| Gemiddeld | /nl/catalog-14/tapijten/malagha-2226 tot -2231 (6 URL's) | Kleur- of maatvarianten, canonical is /malagha. Niet in de sitemap (correct). De hoofdpagina /malagha staat wel in de sitemap | Niets |
| Laag | /nl/catalog-14/tapijten/cleaner-500-ml-906 en /sierkussens/cleaner-500-ml-906 | Product bereikbaar onder verschillende categorieën, canonical is /dekens/cleaner-500-ml-906. De sitemap bevat de canonieke versie | Product hangt in een vreemde categorie (reinigingsmiddel onder dekens). Categorie aanpassen in het beheer |
| Laag | /nl/nl/online-shop, /nl/catalog-14/nl/online-shop | Kapotte relatieve links leveren verdubbelde padsegmenten op (200, met canonical als vangnet) | De bron van de link opsporen (waarschijnlijk een vaste relatieve link in een pagina- of menublok) en absoluut maken |
| Laag | /nl/vloerkleden?idgallery=13&idcible=Gallery | Parameter-URL, canonical is zuiver. Niet in de sitemap (correct) | Niets |
| Laag | /{url}, /nl/catalog-14/{url} | 404. Niet-ingevulde placeholderlinks in de HTML | De betrokken link of widget verwijderen of herstellen in de pagina-editor. Staat los van de sitemap |
| Laag | /nl/confidentiality_ws | noindex, nofollow. Niet in de sitemap (correct) | Niets. /nl/algemene-voorwaarden staat wel in de sitemap |
| Laag | /catalog/c/review/form/ca/14/ar/605 | Reviewformulier, 200, naar zichzelf canoniek, geen noindex. Niet in de sitemap (correct) | Het platform vragen om noindex op reviewformulieren, of negeren |
| Laag | Homepage `https://www.amiradecocarpets.be` | Geen lastmod, en in de sitemap zonder afsluitende slash terwijl de canonical `https://www.amiradecocarpets.be/` is | Normalisatie op hostniveau; waarschijnlijk niet aan te passen. Google beschouwt ze als gelijk. Optioneel |
| Laag | Alle 78 URL's | changefreq en priority zijn overal gelijk (monthly, 0.8) en zeggen dus niets | Op Proxi waarschijnlijk niet aan te passen; onschadelijk |
| Laag | lastmod-waarden | Waarschijnlijk per reeks op één dag gezet (bv. 2026-02-10 voor meerdere pagina's). Juistheid offline niet te bewijzen | Niets te doen op een gehost platform. Zorg dat inhoudelijke wijzigingen echt zijn |

## Opmerkingen over de dekking
- Samenstelling: 70 URL's onder /nl/catalog-14 (60 productpagina's, 10 pagina's op categorieniveau) en 8 andere pagina's (home, tapijten-2, kunstgras-3, vloerkleden, amira-deco-carpets, decoratiewinkel, bestellen-en-betalen, algemene-voorwaarden).
- Ontbrekende belangrijke pagina's: geen gevonden. Er ontbreekt geen contact- of over-ons-pagina buiten wat hierboven vermeld is.
- Alleen /nl/ (Nederlands) bestaat, dus hreflang is niet nodig.

## Afbeeldingensitemap
In principe nuttig voor een productcatalogus (foto's van tapijten trekken verkeer via Google Afbeeldingen), maar op Proxi wordt de sitemap door het platform gemaakt en kan ze niet aangepast worden. Aanbeveling (laag):
1. Proxi-support vragen of afbeeldingstags geactiveerd kunnen worden.
2. Anders ervoor zorgen dat productpagina's beschrijvende alt-teksten hebben, crawlbare `img`-tags (geen CSS-achtergronden) en Product-gestructureerde data met afbeelding. Google vindt afbeeldingen via de pagina zelf, dus een sitemap is optioneel.

## Acties in volgorde van prioriteit
1. Gemiddeld: links met verdubbelde paden (/nl/nl/..., /nl/catalog-14/nl/...) en `{url}`-placeholders bij de bron herstellen.
2. Gemiddeld: interne links naar de canonieke categorie-URL's laten wijzen; de overlap tussen kunstgras-18 en tapijten nakijken.
3. Laag: changefreq/priority negeren; controleren dat robots.txt naar de sitemap blijft verwijzen.
4. Laag: de punten over afbeeldingen hierboven.
