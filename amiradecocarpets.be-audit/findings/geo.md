# GEO / gereedheid voor AI-zoeken: amiradecocarpets.be (gecontroleerd op 21-11-2026)

Omvang: citeerbaarheid van passages op de homepage, /nl/amira-deco-carpets, /nl/tapijten-2, /nl/kunstgras-3 en /nl/vloerkleden (plus /nl/decoratiewinkel, /nl/bestellen-en-betalen, /nl/algemene-voorwaarden en één productpagina). Ook behandeld: duidelijkheid van de entiteit, vraag-en-antwoordinhoud, merksignalen buiten de site en geschatte zichtbaarheid op AI-platforms.
Robots.txt, de basis van llms.txt, server-side rendering en agent-UX komen uit findings/agentic.md en worden hier niet herhaald.
Methode: ruwe HTML opgehaald met render_page.py (--mode never, zonder Playwright, maximaal 1 verzoek per seconde). De hoofdinhoud is geëxtraheerd na het verwijderen van het cookievenster, omdat `extracted_text` van trafilatura alleen dat venster teruggaf. Voor merkonderzoek zijn Brave, de openbare zoekfunctie van de KBO en Bing gebruikt. Bing-resultaten via de proxy waren onbruikbaar (niet-gerelateerde pagina's), en Brave gaf HTTP 429 op "tapijtwinkel Wetteren". DataForSEO was niet beschikbaar, dus de platformscores zijn schattingen en niet live gemeten.

## Wat een AI-systeem vandaag kan halen

| Pagina | Echte woorden in de tekst | Alinea's (woorden) | Controleerbare feiten |
|---|---|---|---|
| Home | 262 | 55, 50, 47, 38, 47 | Wetteren, "outletprijzen tot 70%", op maat, thuislevering, bedient Gent/Aalst/Dendermonde |
| Over ons | 102 | 45, 39, 18 | Alleen Wetteren. Geen oprichtingsjaar, mensen, oppervlakte van de winkel of merken |
| Tapijten | 276 | 43-86 | Tapijten "uit België en Duitsland", lopers, kindertapijten, buitenkleden |
| Kunstgras | 268 | 46-66 | Diktes "2cm en 3cm", UV-bestendig. Geen prijs, geen info over plaatsing, geen producten in de webshop |
| Vloerkleden (menu: "Galerij") | 226 | 46-68 | Niets buiten Wetteren |
| Bestellen en betalen | **0** | pagina is leeg (alleen H1) | geen |

Feiten over de entiteit buiten de site:
- KBO 1027.627.601 is "Amira Deco" CommV. Startdatum 15-09-2025, actief, Westremstraat 59, 9230 Wetteren, NACE 47.530 (detailhandel in tapijten, vloerkleden en vloerbedekking).
- Gevonden sociale profielen: TikTok @amiradecocarpets (video's sinds minstens oktober 2024), Instagram @amiradecocarpets (berichten sinds januari 2024), twee bijna identieke Facebook-pagina's "Amira Deco-Carpets" (ca. 732/733 likes, ID's 100064292671139 en 105135994677135, plus pagina 61565906481999 in een video-URL) en een Facebook-groep.
- Niet gevonden: pagina's op reviewplatforms (Trustpilot, Trustlocal), gidsen (Gouden Gids, Cylex, Infobel), YouTube, Reddit, Wikipedia/Wikidata of persvermeldingen.
- Voor "kunstgras Wetteren" (Brave) staat Amira in geen enkele van de 19 resultaten. Kunstgrasservice (Wetteren, met een toontuin) heeft er ongeveer 14, en Ben's Deco (Herdershoekstraat, Wetteren, verkoopt ook tapijten) verschijnt als lokale tapijtconcurrent.

(Opmerking bij het eindrapport: de lokale SEO-controle vond alleen de Facebook-groep en kon de andere profielen niet verifiëren; deze controle vond wel Instagram, TikTok en Facebook-pagina's. Die worden vanaf de site niet gelinkt.)

## Bevindingen

### Hoog: de pagina "Bestellen en betalen" is leeg, dus vragen over levering en betaling krijgen geen antwoord
/nl/bestellen-en-betalen bevat alleen de H1. Ze wordt gelinkt vanuit llms.txt en de footer van elke pagina. De enige echte feiten over levering en retour zitten in juridische taal verstopt in de algemene voorwaarden: levering overal in België, leveringskosten ten laste van de klant, levering binnen enkele dagen op werkdagen 8u-18u, 15 dagen herroepingsrecht, 2 jaar wettelijke garantie. Elders vermeldt de site "Afhalen of levering mogelijk" en Mondial Relay staat in de cookielijst. Een AI die gevraagd wordt "levert Amira Deco-Carpets aan huis / wat kost levering" vindt niets bruikbaars.
Oplossing: deze tekst publiceren (vul de [haakjes] in; feiten zonder haakjes komen uit de voorwaarden):

> **Bestellen en betalen bij Amira Deco-Carpets**
> Je bestelt bij Amira Deco-Carpets via de webshop, per e-mail (info@amiradecocarpets.be), telefonisch (0468 30 16 83) of rechtstreeks in onze winkel aan de Westremstraat 59 in 9230 Wetteren. Online bestellingen kun je gratis afhalen in de winkel of laten leveren. We leveren overal in België, meestal binnen [X] werkdagen na je bestelling, op werkdagen tussen 8u en 18u. De leveringskosten bedragen [€ X / gratis vanaf € X] en zie je vóór je betaalt. Je betaalt veilig online met [Bancontact, Visa, Mastercard, ...] of in de winkel [cash/Payconiq/kaart].
>
> **Retourneren**
> Je hebt 15 kalenderdagen na levering om af te zien van je aankoop, zonder opgave van reden. Stuur het ongebruikte tapijt in de originele verpakking terug naar Westremstraat 59, 9230 Wetteren. De retourkosten betaal je zelf. We storten het aankoopbedrag binnen 30 dagen terug. Op alle producten geldt de wettelijke garantie van 2 jaar.

### Hoog: nergens vraag-en-antwoordinhoud
Geen enkele pagina heeft een FAQ, koppen in vraagvorm of een direct antwoord in de openingszinnen. AI Overviews, ChatGPT en Perplexity nemen vooral passages over die een vraag rechtstreeks beantwoorden, zoals "welke maat vloerkleed onder een bank?" of "kan kunstgras geplaatst worden?". Oplossing: een FAQ-blok op de homepage of een aparte pagina /nl/veelgestelde-vragen, plus 3-4 vragen per categoriepagina. Gebruik zichtbare HTML-tekst, bij voorkeur met de vragen als H3. FAQPage-schema is optioneel, want Google toont voor de meeste sites geen FAQ-rijke resultaten meer, maar zichtbare vragen en antwoorden worden wel overgenomen. Voorgestelde items (de maten komen uit de maatkeuze in de webshop zelf; [haakjes] = door de eigenaar te bevestigen):

> **Welke maten vloerkleden hebben jullie?**
> De meeste vloerkleden bij Amira Deco-Carpets zijn verkrijgbaar in 80 x 150, 120 x 170, 160 x 230, 200 x 290 en 240 x 330 cm. Daarnaast hebben we ronde tapijten, lopers voor gangen en buitenkleden tot 240 x 305 cm. Andere afmetingen kunnen we [op maat laten maken / op aanvraag bestellen]. Vraag gerust naar de mogelijkheden in de winkel in Wetteren.
>
> **Welke maat vloerkleed kies ik voor onder mijn bank?**
> Kies een vloerkleed dat minstens de voorpoten van je bank en fauteuils raakt. Voor een gewone zithoek is 160 x 230 cm de populairste maat. Bij een grote hoekbank of open woonruimte past 200 x 290 of 240 x 330 cm beter. Onder een eettafel moet het tapijt rondom ongeveer 60 cm groter zijn dan de tafel, zodat de stoelen erop blijven staan.
>
> **Hoe onderhoud ik mijn tapijt?**
> Stofzuig je tapijt wekelijks zonder borstelrol bij hoogpolige tapijten. Dep vlekken meteen met een vochtige doek in plaats van te wrijven. Voor hardnekkige vlekken verkopen we een tapijtreiniger (Cleaner 500 ml). Onze tapijten uit de reeks Wasbaar Badkamer mogen in de wasmachine op [30 °C]. [Eigenaar: aanvullen per materiaal.]
>
> **Leveren jullie aan huis?**
> Ja. Amira Deco-Carpets levert overal in België, meestal binnen [X] werkdagen. Je kunt je bestelling ook gratis afhalen in onze winkel aan de Westremstraat 59 in Wetteren.
>
> **Plaatsen jullie ook kunstgras?**
> [Ja: Wij leveren en plaatsen kunstgras in Wetteren en omstreken (Gent, Aalst, Dendermonde). Een vrijblijvende offerte vraag je aan via 0468 30 16 83.] / [Nee: Wij verkopen kunstgras van 2 en 3 cm dik per lopende meter, in rollen van [X] m breed. Je kunt het zelf leggen; we geven je graag advies over de ondergrond.]
>
> **Wat kost kunstgras per m²?**
> Kunstgras bij Amira Deco-Carpets kost vanaf [€ X per m²] voor 2 cm en [€ X per m²] voor 3 cm. Kom gerust langs in Wetteren om de stalen te voelen.
>
> **Wanneer is de winkel open?**
> De winkel in Wetteren is open op maandag, dinsdag, donderdag, vrijdag, zaterdag én zondag van 11u tot 19u. Op woensdag zijn we gesloten.
>
> **Kan ik een tapijt terugbrengen?**
> Ja, je hebt 15 dagen na levering om een ongebruikt tapijt in de originele verpakking terug te sturen. Je krijgt het aankoopbedrag binnen 30 dagen terug.

### Hoog: passages zijn algemene marketingtekst met bijna geen bruikbare feiten
Elke openingsalinea kan over eender welke tapijtwinkel gaan: "perfecte keuze voor elk interieur", "voor ieder wat wils", "de mogelijkheden zijn eindeloos". De weinige concrete beweringen ("tot 70% goedkoper", "op maat gemaakt", "2cm en 3cm", "België en Duitsland") worden nooit onderbouwd met bereiken, merken of prijzen. Oplossing: elke pagina laten beginnen met een feitenblok van 50-80 woorden dat "wie, wat, waar, voor hoeveel" beantwoordt. Voorgestelde vervangteksten:

Homepage (direct onder de H1):
> Amira Deco-Carpets is een tapijtwinkel en webshop aan de Westremstraat 59 in Wetteren (Oost-Vlaanderen). We verkopen vloerkleden, lopers, buitenkleden, kindertapijten, wasbare badmatten, kunstgras, sierkussens en dekens. De meeste tapijten kosten tussen [€ X] en [€ X] en zijn verkrijgbaar van 80 x 150 tot 240 x 330 cm. Je kunt online bestellen met levering in heel België, of langskomen in de winkel: zes dagen per week open van 11u tot 19u (woensdag gesloten).

Tapijten (/nl/tapijten-2):
> Bij Amira Deco-Carpets in Wetteren vind je meer dan [45] tapijtmodellen, waaronder hoogpolige tapijten (Heaven, Fluffy), vintage- en Marokkaanse ontwerpen, bouclé, chenille en ronde tapijten. Onze tapijten komen van fabrikanten uit België en Duitsland, zoals [merk/fabrikant]. Prijzen starten vanaf € 40 voor 80 x 150 cm [bevestigen]. Alle tapijten staan in de webshop met prijs per maat en kun je in de winkel bekijken.

Kunstgras (/nl/kunstgras-3):
> Amira Deco-Carpets verkoopt kunstgras in Wetteren in een dikte van 2 cm en 3 cm, UV-bestendig en waterdoorlatend [bevestigen]. Je koopt het per lopende meter van [X] m breed, vanaf [€ X per m²]. [Wij plaatsen het ook / Je kunt het zelf leggen.] Kom stalen bekijken in onze winkel aan de Westremstraat 59, of bestel online met levering in heel België.

Over ons (/nl/amira-deco-carpets), nu 102 woorden:
> Amira Deco-Carpets is een familiezaak [bevestigen] in Wetteren, opgericht in [jaar] door [voornaam, optioneel]. Sinds [jaar] verkopen we tapijten, vloerkleden en kunstgras vanuit onze winkel van [X m²] aan de Westremstraat 59. De onderneming is ingeschreven als Amira Deco CommV (BTW BE1027627601). Ons assortiment telt [X] modellen, met klanten uit Wetteren, Gent, Aalst en Dendermonde en via de webshop uit heel België.

### Hoog: zwak netwerk rond de entiteit buiten de site en geen reviewsignalen
- Er zijn geen reviews of gidsvermeldingen bij derden gevonden. Een zaak die (als deze rechtspersoon) in september 2025 is opgericht, heeft bijna geen bevestiging van "Amira Deco-Carpets Wetteren" die AI-systemen kunnen natrekken. Zoeken op alleen "Amira" botst bovendien met Amira Learning en Amira Willighagen. AI-antwoorden op "tapijtwinkel Wetteren" steunen vooral op het Google-bedrijfsprofiel, Bing Places, reviews en gidsen.
- De enige sameAs-/sociale link op de site is een Facebook-*groep*. De actieve TikTok- en Instagram-accounts en de Facebook-pagina worden niet gelinkt, en er zijn twee dubbele Facebook-pagina's.
- De handelsnaam "Amira Deco-Carpets" en de juridische naam "Amira Deco CommV" worden op de site nergens met elkaar verbonden.

Oplossing (eigenaar, ongeveer 1-2 dagen werk gespreid over enkele weken):
(1) Een Google-bedrijfsprofiel claimen en volledig invullen met categorie "Tapijtwinkel" plus extra categorieën zoals "Kunstgraswinkel", foto's, woensdag als gesloten en de URL van de webshop. Daarna hetzelfde in Bing Places (ChatGPT Search en Copilot steunen op de index van Bing).
(2) Tevreden klanten vragen om Google-reviews waarin product en plaats voorkomen ("vloerkleed", "kunstgras", "Wetteren").
(3) De dubbele Facebook-pagina samenvoegen of sluiten en Instagram, TikTok en Facebook linken vanuit de footer en in sameAs.
(4) Vermeldingen met identieke NAP (naam, adres, telefoon) toevoegen op Goudengids.be, Trustlocal.be, Cylex.be en Infobel.
(5) De bestaande TikTok-/Instagram-video's opnieuw plaatsen op een YouTube-kanaal. Vermeldingen op YouTube hangen het sterkst samen met citaties door AI, en de video's bestaan al.
(6) Een lokale vermelding krijgen in media rond Wetteren, op de lijst van lokale handelaars van de gemeente, of via UNIZO.

### Gemiddeld: gaten in de gestructureerde data (geen schema op de homepage; Product-schema onvolledig)
- De homepage heeft geen JSON-LD. Binnenpagina's hebben wel een LocalBusiness-blok (adres, telefoon, vatID, openingHoursSpecification zonder woensdag), wat goed is, maar de homepage is de URL waaraan AI en kennispanelen zich vastmaken. Oplossing: hetzelfde blok op de homepage plaatsen en verbeteren: `"@type": ["HomeGoodsStore","LocalBusiness"]`, `legalName: "Amira Deco CommV"`, beide telefoonnummers, `geo`, `hasMap`, `areaServed` (Wetteren, Gent, Aalst, Dendermonde, België), `priceRange`, en `sameAs` met Instagram, TikTok en de Facebook-pagina.
- De product-JSON-LD (bv. /nl/catalog-14/tapijten/heaven-651) heeft een lege `"description": ""`, een misvormd `"brand": {"slogan": ""}` zonder naam, en een aanbod-URL /nl/heaven-651 die afwijkt van de canonieke URL. Het eerste Product-blok heeft geen prijs en de variantblokken herhalen dezelfde naam. Oplossing (instelling van het Proxi-platform/supportticket): beschrijving en merk invullen, de aanbod-URL naar de canonieke laten wijzen, en één Product met een aanbod per maat gebruiken (of ProductGroup met `variesBy: size, color`).

### Gemiddeld: productpagina's hebben geen tekst, dus er is niets om te citeren
De tekst van een productpagina is alleen "Heaven 40,00 EUR", een keuzelijst voor maat en kleur en een contactformulier. Geen materiaal, poolhoogte, herkomst, wasbaarheid of onderhoud. og:description herhaalt alleen de productnaam en de meta-description is leeg. Oplossing: per model een beschrijving van 40-80 woorden in dit formaat:
> **Heaven** is een zacht hoogpolig tapijt van [100% polyester] met een poolhoogte van [X] cm. Verkrijgbaar in 11 kleuren en 5 maten (80 x 150 tot 240 x 330 cm), vanaf € 40. Geschikt voor woon- en slaapkamer, [niet] geschikt voor vloerverwarming. Onderhoud: regelmatig stofzuigen zonder borstel.

### Gemiddeld: het kunstgrasaanbod is onduidelijk en lokaal weggeconcurreerd
De kunstgraspagina belooft "kunstgras van topkwaliteit", maar de webshop heeft geen kunstgrascategorie of -producten. /nl/kunstgras-18 toont de tapijtencatalogus onder de titel "Tapijt bestellen". De pagina zegt niets over plaatsing, prijs per m² of rolbreedtes. Voor "kunstgras Wetteren" heeft de lokale specialist Kunstgrasservice (toontuin in Wetteren) ongeveer 14 van de 19 resultaten in Brave. Oplossing: uitdrukkelijk zeggen wat Amira aanbiedt (verkoop per meter / plaatsing / stalen in de winkel) met het Nederlandse blok hierboven, minstens 2 kunstgrasproducten in de webshop zetten, en een eigen invalshoek kiezen zoals "kunstgras op maat afgesneden, dezelfde dag meenemen" in plaats van rechtstreeks te concurreren op plaatsing.

### Gemiddeld: verwarring over de homepagekop en de identiteit van pagina's
- De homepage heeft een lege H1 plus dezelfde H1 dubbel, met "||"-scheidingstekens in de code ("... || Amira Deco-|| Carpets"). Oplossing: één zuivere H1, bv. "Tapijtwinkel Amira Deco-Carpets in Wetteren".
- /nl/vloerkleden is de "Galerij" in het menu, maar heeft als titel "Vloerkleden Wetteren" en als H1 "Vloerkleden en kunstgras inspiratie". Dat gemengde signaal verzwakt de pagina voor "vloerkleed kopen Oost-Vlaanderen". Oplossing: er een echte vloerkledenpagina van maken (maten, stijlen, prijsbereik, link naar de webshopcategorieën) en de galerij naar een eigen URL verhuizen, of de pagina consequent hernoemen.
- H2's zijn uitspraken ("Breng sfeer en warmte in huis", "Neem vandaag nog actie!"). Oplossing: per pagina 2-3 H2's herschrijven als vragen, bv. "Waar koop je een vloerkleed in Wetteren?", "Welke tapijten verkoopt Amira Deco-Carpets?", "Levert Amira Deco-Carpets aan huis?".

### Laag: inconsistenties in de entiteit
- De openingsuren vermelden ma, di, do-zo, maar nergens "woensdag gesloten". Dat in de tekst toevoegen en woensdag als gesloten instellen in het Google-bedrijfsprofiel.
- De footer vermeldt twee gsm-nummers (0468 30 16 83 en 0483 02 88 68), maar schema en llms.txt alleen het eerste. Kies een hoofdnummer en vermeld het tweede bv. als "kunstgras/levering" als dat het doel is.
- De kaart zit achter cookie-toestemming. Dat is aanvaardbaar omdat het adres in tekst staat, maar voeg "Parkeren: [..]" of "Bereikbaar via [N9/E40]" toe voor lokale vragen als "hoe kom ik er".
- Nergens zichtbare datums (de extractor viel terug op 2002-01-01). "Laatst bijgewerkt: [maand jaar]" toevoegen aan FAQ- en infopagina's.

### Laag: multimodaal
6 van de 16 afbeeldingen op de homepage hebben een lege alt-tekst en de rest is algemeen ("Amira Deco-Carpets - Tapijtenwinkel"). Galerijafbeeldingen beschrijven product, ruimte of maat niet. Er staat geen video op de site, hoewel er TikTok- en Instagram-video's bestaan. Oplossing: beschrijvende Nederlandse alt-teksten, bv. "Beige hoogpolig vloerkleed Heaven 160x230 in woonkamer", en 1-2 korte video's insluiten (rondgang door de winkel, diktes van kunstgras) met een tekstsamenvatting eronder.

### Laag: llms.txt en betrouwbaarheid van het crawlen
- llms.txt is in orde, maar zou ook moeten linken naar de FAQ-pagina, de ingevulde pagina Bestellen en betalen en de sociale profielen.
- Eén van de 9 opgehaalde pagina's in deze controle (/nl/kunstgras-3) werd door de server verbroken en lukte bij een nieuwe poging. Samen met agentic.md vormt dat een patroon. AI-crawlers die op een verbroken verbinding stuiten, kunnen de pagina overslaan tot hun volgende crawl. Bij Proxi/de host navragen of er rate limiting is.
- Dubbele URL's verwateren signalen: /nl/catalog-14 dupliceert de homepage, en /nl/tapijten, /nl/tapijten-19 en /nl/kunstgras-18 delen één cataloguspagina. Canonicals zouden deze moeten samenvoegen (technisch SEO-domein).

## Vooruitzichten per platform (geschat, niet gemeten)

| Platform | Score | Toelichting |
|---|---|---|
| Google AI Overviews | 35/100 | Lokale zoekopdrachten ("tapijtwinkel Wetteren") steunen vooral op het Google-bedrijfsprofiel en reviews (status niet geverifieerd). De site heeft LocalBusiness-schema op binnenpagina's en duidelijke NAP, maar geen vraag-en-antwoordpassages. Kunstgras wordt gedomineerd door Kunstgrasservice |
| ChatGPT Search | 28/100 | Afhankelijk van de index van Bing en bevestiging door derden. Geen gidsen of reviews gevonden, en de merknaam botst met andere "Amira"-entiteiten |
| Perplexity | 33/100 | Kan de server-side pagina's en llms.txt lezen, maar vindt weinig feiten die het citeren waard zijn. Zou de site alleen citeren bij een zoekopdracht op de merknaam |
| Bing Copilot | 28/100 | Zelfde als ChatGPT. Status van Bing Places/Webmaster Tools onbekend |

Waarschijnlijk antwoord vandaag op "tapijtwinkel Wetteren" of "vloerkleed kopen Oost-Vlaanderen": Amira wordt alleen genoemd als de gegevens van het bedrijfsprofiel/de kaart de zaak naar boven brengen, zonder verdere details. Bij "kunstgras Wetteren" wordt Amira niet genoemd.

## Top 5 wijzigingen met de meeste impact

1. Het Google-bedrijfsprofiel en Bing Places claimen en invullen, reviews beginnen te verzamelen, en Instagram, TikTok en Facebook linken in de footer en in sameAs. Inspanning: 1 dag plus doorlopend.
2. /nl/bestellen-en-betalen vullen met de tekst over levering/betaling/retour hierboven. Inspanning: 1 uur.
3. De Nederlandse FAQ met 8 vragen toevoegen (op de homepage of een eigen pagina) en 3-4 vragen en antwoorden per categoriepagina. Inspanning: 2-3 uur.
4. De openingsalinea's van home, Tapijten, Kunstgras en Over ons vervangen door de feitenblokken hierboven, en de dubbele H1 op de homepage herstellen. Inspanning: 2 uur.
5. LocalBusiness/HomeGoodsStore-JSON-LD op de homepage en de Product-schema herstellen; beschrijvingen toevoegen voor de 15 belangrijkste producten. Inspanning: 1 dag (deels via een supportticket bij Proxi).

## Scores

GEO-gezondheidsscore: **43/100**

| Onderdeel | Gewicht | Score | Gewogen |
|---|---|---|---|
| Citeerbaarheid | 25% | 30 | 7,5 |
| Structurele leesbaarheid | 20% | 50 | 10,0 |
| Multimodaal | 15% | 40 | 6,0 |
| Autoriteit en merksignalen | 20% | 25 | 5,0 |
| Technische toegankelijkheid | 20% | 70 | 14,0 |

**AI-zoekgereedheid: 44/100**, berekend als 75% GEO (43) plus 25% agent-UX-heuristiek uit agentic.md (48). Er zijn geen kritieke bevindingen: crawlers kunnen alles lezen. Het probleem is dat er weinig staat dat het citeren waard is en dat er buiten de site weinig bevestiging is.

## Gestructureerde bevindingen (voor audit-data.json, categorie "AI-zoekgereedheid")

```json
{
  "category": "AI-zoekgereedheid",
  "score": 44,
  "subscores": {"geo_health": 43, "agent_ux": 48, "citability": 30, "structure": 50, "multimodal": 40, "authority": 25, "technical": 70},
  "platform_estimates": {"google_aio": 35, "chatgpt": 28, "perplexity": 33, "bing_copilot": 28},
  "findings": [
    {"severity": "high", "id": "geo-empty-ordering-page", "title": "Pagina Bestellen en betalen is leeg", "url": "/nl/bestellen-en-betalen", "fix": "Tekst over levering, betaling en retour publiceren (Nederlands ontwerp in geo.md)", "effort": "1u"},
    {"severity": "high", "id": "geo-no-faq", "title": "Op geen enkele pagina vraag-en-antwoordinhoud", "fix": "Nederlandse FAQ met 8 vragen plus vragen en antwoorden per categoriepagina", "effort": "2-3u"},
    {"severity": "high", "id": "geo-generic-passages", "title": "Openingspassages zijn algemeen, zonder bruikbare feiten", "urls": ["/", "/nl/tapijten-2", "/nl/kunstgras-3", "/nl/amira-deco-carpets"], "fix": "Feitenblokken van 50-80 woorden (Nederlandse ontwerpen in geo.md)", "effort": "2u"},
    {"severity": "high", "id": "geo-weak-entity-graph", "title": "Geen reviews of gidsen gevonden; sameAs alleen een Facebook-groep; dubbele Facebook-pagina's; juridische naam niet op de site", "fix": "Bedrijfsprofiel en Bing Places, reviews, Instagram/TikTok/Facebook-pagina linken, gidsvermeldingen, YouTube", "effort": "1d + doorlopend"},
    {"severity": "medium", "id": "geo-schema-gaps", "title": "Geen JSON-LD op de homepage; Product-schema met lege beschrijving, misvormd merk, aanbod-URL niet canoniek", "fix": "HomeGoodsStore-JSON-LD op de homepage; Product/Offer herstellen via Proxi", "effort": "0,5-1d"},
    {"severity": "medium", "id": "geo-thin-product-pages", "title": "Productpagina's bevatten alleen naam, prijs en keuzelijsten", "fix": "Beschrijving van 40-80 woorden per model", "effort": "doorlopend"},
    {"severity": "medium", "id": "geo-kunstgras-unclear", "title": "Kunstgras: geen producten, prijs of info over plaatsing; concurrent domineert", "fix": "Duidelijk aanbodblok, producten toevoegen, eigen invalshoek", "effort": "2u"},
    {"severity": "medium", "id": "geo-heading-identity", "title": "Dubbele/lege H1 op de homepage; /nl/vloerkleden is de galerij met gemengde titel/H1", "fix": "Eén zuivere H1; galerij scheiden van de vloerkledenpagina; H2's in vraagvorm", "effort": "1u"},
    {"severity": "low", "id": "geo-nap-inconsistency", "title": "Woensdag gesloten niet vermeld; tweede telefoonnummer ontbreekt in schema en llms.txt; geen zichtbare datums", "effort": "30m"},
    {"severity": "low", "id": "geo-multimodal", "title": "Lege of algemene alt-teksten; geen video op de site", "effort": "1-2u"},
    {"severity": "low", "id": "geo-llms-crawl", "title": "llms.txt mist links naar FAQ/bestellen/sociale media; af en toe verbroken verbindingen; dubbele catalogus-URL's", "effort": "1u + ticket bij host"}
  ]
}
```
