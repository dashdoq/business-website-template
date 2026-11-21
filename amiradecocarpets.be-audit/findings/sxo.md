# SXO (zoekervaring) - amiradecocarpets.be
Gecontroleerd op 21-11-2026. **SXO-kloofscore: 39/100.** Deze score staat los van de SEO-gezondheidsscore.
Methode: render_page.py --mode auto op 9 kernpagina's. Alle pagina's werden server-side gerenderd (geen SPA), dus Playwright werd niet gestart en de sandboxvraag is niet van toepassing. Zoekresultaten werden steekproefsgewijs bekeken via WebSearch (6 zoekopdrachten). De crawlgegevens komen uit raw/crawl-snapshot.jsonl. Dit bestand gaat alleen over de aansluiting op de zoekintentie. Visuele details, Core Web Vitals en agents staan in visual.md, performance.md en agentic.md.

## Belangrijkste inzicht
De site heeft één paginatype dat past bij de grootste commerciële zoekintenties: een webshoplijst met prijzen (/nl/catalog-14/tapijten). De andere intenties komen terecht op pagina's van het verkeerde type of op lege pagina's:
- **Kunstgras** heeft alleen algemene SEO-tekst: geen producten, geen prijs per m², geen aanbod om te plaatsen.
- **Marokkaanse vintage** is een lege categorie. Ze staat in het hoofdmenu en in de sitemap.
- **Tapijt op maat** heeft helemaal geen pagina.
- **De pagina "vloerkleden"** is een galerij, geen winkel.

Deze verkeerde aansluitingen wegen zwaarder dan eender welke on-page verfijning.

## Overzicht van zoekopdrachten en verkeerde paginatypes

| # | Zoekopdracht (nl-BE) | Dominant type in de resultaten (steekproef) | Consensus | Gekoppelde pagina | Paginatype | Ernst |
|---|---|---|---|---|---|---|
| 1 | tapijtwinkel Wetteren / tapijten Wetteren | Lokale pagina's: gidsen (openingsuren.vlaanderen, openingsurengids.be), lokale landingspagina's van concurrenten ("tapijtwinkel bij Gent"), kaartpakket verwacht | ca. 70% lokaal/gids | / en /nl/decoratiewinkel | Lokaal + landingspagina | GEMIDDELD |
| 2 | vloerkleed kopen | Productpagina's: categorie- en productpagina's van winkels (Gamma, Hornbach, bol, Action, IKEA, Goossens, Zara) met prijs, maat en filters | 100% e-commerce | /nl/catalog-14/tapijten (Google kan ook /nl/vloerkleden kiezen, een galerij) | Productlijst (categorie) | HOOG |
| 3 | kunstgras kopen (en laten leggen) Oost-Vlaanderen | Gemengd: productlijsten met prijs per m² (Gamma, bol, Hornbach), prijsgidsen (Trustup "17-55 EUR/m²", Werkspot, Slimster) en offerteplatforms (Homedeal) | ca. 45% winkel, ca. 45% prijsgids/offerte | /nl/kunstgras-3 | Landingspagina (alleen tekst) | KRITIEK |
| 4 | Marokkaans vintage tapijt kopen | Productpagina's op marktplaatsen (Catawiki, Marktplaats, Etsy, 1stdibs) met herkomst (Beni Ourain, Boujad), maat, wol en ouderdom | ca. 90% productlijsten | /nl/catalog-14/marrokaanse-vintage | Lege categorie ("Geen product gevonden") | KRITIEK |
| 5 | tapijt op maat Gent / Wetteren | Lokale gidsen en lokale winkels met maatwerk (Carpet-Stock, Creatuft, CarpetRight) | ca. 80% lokaal/dienst | geen (alleen een label "KAN OOK OP MAAT" bij één product in de lijst) | Pagina ontbreekt | HOOG |

### Bevindingen en oplossingen per zoekopdracht
1. **KRITIEK: kunstgras (/nl/kunstgras-3) is het verkeerde paginatype voor een koop- en prijsintentie.**
   - Wat er op de pagina staat: 4 algemene H2's ("Kwaliteit en variëteit", "Betaalbare prijzen" en andere) en de bewering "vaak goedkoper dan in andere winkels", zonder getoonde prijs.
   - Wat ontbreekt: producten, prijs per m², rolbreedtes (2 m / 4 m) en poolhoogtes buiten "2cm en 3cm". Er staat niet of Amira het gras ook legt/plaatst, er is geen CTA voor een offerte en er zijn geen projectfoto's.
   - De webshop heeft geen kunstgrascategorie. /nl/kunstgras-18 leidt naar de tapijtenlijst (canonical: catalog-14/tapijten), dus de belofte in het menu eindigt bij tapijten.
   - Oplossing:
     - Er een hybride dienst- en productpagina van maken met:
       - een prijstabel per m² voor elke kwaliteit (20/30/40 mm)
       - rolbreedtes, plus "op maat gesneden"
       - een duidelijk ja/nee over plaatsing, met de prijs per m² als het ja is en advies via partners als het nee is
       - een offerteformulier (oppervlakte in m², postcode, foto uploaden)
       - 6+ voor/na-foto's van tuinen
       - een FAQ van 4-6 vragen over afwatering, onderlaag, zandvulling en levensduur
     - Een kunstgrascategorie in de webshop toevoegen (stalen, kant-en-klare maten zoals 2x3 m, gereedschap, zand, tape) met Product/Offer-markup.
     - De misleidende URL /nl/kunstgras-18 met een 301 doorverwijzen of verwijderen.
2. **KRITIEK: Marokkaanse vintage is een lege categorie die nog indexeerbaar is.** Ze geeft 200, INDEX en FOLLOW, staat in de sitemap en wordt op elke pagina gelinkt vanuit het hoofdmenu. Ze is bovendien gespeld als "Marrokaanse", bestaat dubbel op /nl/marrokaanse-vintage en heeft geen meta-description. Wie specifieke stukken verwacht (herkomst, maat, wol, ouderdom, foto's van de achterkant) krijgt "Geen product gevonden". Google kan de pagina als soft 404 behandelen, en ze kost vertrouwen bij iedereen die via het menu binnenkomt. Oplossing: de stukken opnieuw tonen, of het menu-item verbergen en de pagina op noindex zetten tot er weer voorraad is. Wanneer er stukken online staan, heeft elk stuk nodig: herkomst/type (Beni Ourain, Boujad, Azilal), exacte maat, materiaal, of het echt vintage is of vintage-look, en close-upfoto's. De huidige "DESIGN VINTAGE"-producten (Ash Mirage, Silver Duna en andere, 15 EUR) zijn machinaal gemaakte tapijten in vintage-look. Benoem ze eerlijk en stuur de intentie "Marokkaans vintage" er niet naartoe. Spelling verbeteren naar "Marokkaanse".
3. **HOOG: vloerkleed kopen.** Het paginatype klopt (catalog-14/tapijten toont 46 producten met prijzen vanaf 15 EUR), maar de ervaring blijft onder de norm in de zoekresultaten:
   - Veel kaarten in de lijst tonen geen prijs; producten met varianten tonen ook geen "vanaf"-prijs.
   - De enige keuzemogelijkheid is sorteren (prijs/nieuw). Er zijn geen filters op maat, kleur, materiaal, rond of loper.
   - Elke pagina toont 12 producten, dus een tapijt vinden kost 4 pagina's.
   - De lijst gebruikt het woord "tapijt". "Vloerkleed" komt alleen voor op /nl/vloerkleden, die "Vloerkleden Wetteren" heet maar een inspiratiegalerij zonder producten is. Die pagina kan op de term ranken en dan de koopintentie teleurstellen.
   - De productpagina (voorbeeld: MALAGHA) heeft keuzes voor maat en kleur en juiste prijzen per variant. Er staat geen materiaal, poolhoogte, onderhoud, levertijd of leveringskost. Ze toont "0 beoordelingen". Het infoformulier maakt "Bedrijf" verplicht, wat consumenten niet zinvol kunnen invullen.
   - /nl/bestellen-en-betalen heeft een H1 en verder niets: geen verzendkosten, leveringsgebied, levertijd, retour of betaalmethodes.

   Oplossing:
   - Op elke kaart een "vanaf"-prijs tonen.
   - Filters op maat, kleur en materiaal toevoegen en 24-36 producten per pagina tonen.
   - "vloerkleed/vloerkleden" opnemen in de H1 en titel van de shop, bv. "Vloerkleden & tapijten online kopen".
   - /nl/vloerkleden laten doorlinken naar de shop met actuele producten, of herbenoemen tot "Galerij".
   - bestellen-en-betalen vullen met leveringskosten, levertijd, gebied (BE/NL?), retourtermijn en betaalmethodes, en ernaar linken vanaf elke productpagina.
   - "Bedrijf" optioneel maken.
   - Realistisch gezien wordt de nationale hoofdterm "vloerkleed kopen" gedomineerd door Gamma, IKEA, bol en Action. Mik op longtail-zoekopdrachten zoals "vloerkleed 200x290", "vloerkleed kopen Wetteren/Gent" en "goedkope vloerkleden Oost-Vlaanderen".
4. **HOOG: tapijt op maat heeft geen landingspagina.** De enige signalen zijn één label "KAN OOK OP MAAT" en de H2 "Advies op maat" op /nl/tapijten-2, die over advies gaat, niet over maatwerk. Oplossing: /nl/tapijt-op-maat maken met:
   - welke collecties op maat gesneden of afgeboord kunnen worden
   - hoe het opmeten werkt
   - prijs per m² of per lopende meter
   - levertijd
   - of er thuis opgemeten wordt in de regio Wetteren/Gent
   - een offerteformulier

   Het label "KAN OOK OP MAAT" naar die pagina laten linken.
5. **GEMIDDELD: tapijtwinkel Wetteren.** De homepagetitel "Tapijtenwinkel Wetteren" past bij de zoekopdracht en het adres staat in de header. De gaten:
   - De homepage heeft geen LocalBusiness-JSON-LD. Die staat op /nl/tapijten-2, /nl/kunstgras-3, /nl/vloerkleden en /nl/decoratiewinkel, maar niet op /.
   - De openingsuren staan alleen in de footer. Woensdag ontbreekt zonder uitleg; er staat geen "Wo gesloten".
   - De kaart zit achter cookie-toestemming en er is geen link "Route plannen".
   - Er zijn geen foto's van de gevel of het interieur die als winkel herkenbaar zijn, geen parkeerinformatie en geen reviews.
   - De resultaten voor deze zoekopdracht worden gedomineerd door gidsen, dus het Google-bedrijfsprofiel en vermeldingen in gidsen tellen meer dan de pagina zelf.

   Oplossing:
   - Een blok "Bezoek onze winkel" boven de vouw: adres, uren van vandaag ("Vandaag open 11-19u / woensdag gesloten"), een routelink naar Google Maps (gewone link, geen toestemming nodig) en een belknop.
   - LocalBusiness/HomeGoodsStore-schema toevoegen aan /.
   - Een foto van de winkel en parkeerinformatie toevoegen.
   - De vermeldingen op openingsuren.vlaanderen en openingsurengids.be claimen en bijwerken.
   - `/seo local` uitvoeren voor de controle van het bedrijfsprofiel.

## Gebruikersverhalen (op basis van signalen in de zoekresultaten)
1. *Oriëntatie/overweging (Z3)*: "Als tuineigenaar in de buurt van Wetteren wil ik weten wat kunstgras per m² kost, inclusief leggen, zodat ik een budget kan maken voor ik offertes vraag." Signaal: prijsgidsen van Trustup, Werkspot en Slimster nemen de plaatsen naast de winkels in, met bedragen per m² in de fragmenten.
2. *Beslissing (Z3)*: "Als huiseigenaar die het niet zelf wil doen, wil ik een winkel die het gras verkoopt *én* legt, met een offerteformulier." Signaal: offerteplatforms zoals Homedeal/Slimster, en pagina's van Gamma ("Wat moet de hovenier doen?" / "zelf kunstgras leggen") die doe-het-zelf en plaatsing scheiden.
3. *Beslissing (Z2)*: "Als online koper wil ik tapijten filteren op maat (160x230, 200x290) en meteen prijzen zien, zodat ik kan vergelijken met IKEA/Action." Signaal: elk resultaat is een productpagina of -lijst van een winkel; bol rankt lijsten gefilterd op maat ("250 cm en langer", "50 tot 100 cm").
4. *Beslissing (Z1/Z5)*: "Als lokale klant wil ik de openingsuren, de route en de mogelijkheid van maatwerk bevestigd zien voor ik de rit maak." Signaal: gidsen tonen uren en meldingen "momenteel gesloten", en concurrenten hebben pagina's als "tapijtwinkel bij Gent" en "toonzaal".
5. *Overweging (Z4)*: "Als liefhebber van een boho-interieur wil ik weten of een Marokkaans tapijt echte vintage wol is of een print, met maat en foto's." Signaal: aanbiedingen op Catawiki en Marktplaats beginnen met herkomst (Beni Ourain/Boujad), ouderdom en staat.

## Persona-scores (Relevantie / Duidelijkheid / Vertrouwen / Actie, elk 25), zwakste eerst

| Persona (gekoppelde pagina) | R | D | V | A | Totaal |
|---|---|---|---|---|---|
| Zoeker naar vintage/boho-tapijten (/nl/catalog-14/marrokaanse-vintage) | 3 | 3 | 3 | 1 | **10** |
| Tuineigenaar, kunstgras + plaatsing (/nl/kunstgras-3) | 10 | 5 | 5 | 4 | **24** |
| Online koper die prijzen vergelijkt (/nl/catalog-14/tapijten + productpagina) | 15 | 9 | 6 | 13 | **43** |
| Lokale bewoner die de winkel bezoekt (/ en /nl/decoratiewinkel) | 18 | 12 | 9 | 13 | **52** |

- **Vintagezoeker:** de lege categorie schiet op elk vlak tekort. Oplossing: opnieuw aanvullen of op noindex zetten en het menu-item verbergen (zie #2).
- **Tuineigenaar:**
  - Relevante titel, maar geen prijs, geen antwoord over plaatsing, geen producten en geen weg naar een offerte, alleen het algemene contactformulier, dat toestemming voor reCAPTCHA vereist.
  - Verbeteringen: prijstabel, een sectie "Wij leggen uw kunstgras" (of uitdrukkelijk "levering, niet geplaatst"), een offerteformulier met m² en postcode, projectfoto's en een kunstgrascategorie in de webshop.
- **Online koper:**
  - Prijzen vanaf 15 EUR zijn concurrerend en de maatkeuze werkt.
  - Het vertrouwen is laag: 0 reviews, een lege pagina over verzending/betaling, geen leveringskosten voor het afrekenen.
  - De duidelijkheid lijdt onder kaarten zonder prijs en het ontbreken van filters.
  - Verbeteringen: bestellen-en-betalen vullen, leveringskosten en -tijd tonen op productpagina's, reviews verzamelen (Google en op de site), filters en "vanaf"-prijzen toevoegen.
- **Lokale bewoner:**
  - Sterkste aansluiting (titel, adres en telefoonnummers in de header).
  - Zwakke punten: de cookiemuur verbergt de hero en de kaart, de uren staan alleen in de footer, de sluiting op woensdag is impliciet en er zijn geen winkelfoto's of reviews.
  - Verbeteringen: een bezoekblok met de uren van vandaag en een routelink, winkelfoto's, reviewsterren, LocalBusiness-schema op /.

**Structureel probleem:** elke landingspagina (tapijten-2, kunstgras-3, vloerkleden, decoratiewinkel) gebruikt hetzelfde sjabloon met SEO-tekst zonder producten: vier algemene H2's en een afsluiter "Bezoek ons of shop online". Geen enkele beantwoordt prijs, maat, levering of plaatsing, en dat zijn precies de feiten die de zoekresultaten belonen. `/seo content` is aanbevolen voor E-E-A-T, en `/seo schema` voor de gaten in Product/AggregateRating/HomeGoodsStore.

## SXO-kloofscore: 39/100

| Onderdeel | Score | Onderbouwing |
|---|---|---|
| Paginatype | 7/15 | Shoplijst past bij Z2. Z3 past niet, Z4 leeg, Z5 ontbreekt |
| Diepgang van de inhoud | 5/15 | Sjabloontekst. Geen prijzen, specificaties, levering of plaatsing. Bestelpagina leeg |
| UX-signalen | 6/15 | Cookiemuur, zwakke CTA in de hero (visual.md), geen filters, verplicht veld "Bedrijf" |
| Schema | 7/15 | LocalBusiness op 4 landingspagina's (niet /), Product+Offer op productpagina's, BreadcrumbList. Geen AggregateRating |
| Media | 7/15 | Productfoto's en galerijen aanwezig. Geen projectfoto's van kunstgras, geen herkenbare winkelfoto's, geen video |
| Autoriteit | 3/15 | 0 productreviews, geen reviewwidget/sterren van het bedrijfsprofiel, onbewezen "goedkoper"-claims |
| Actualiteit | 4/10 | Voorraadgedreven site met lege categorieën en "Laatste stock". Geen gedateerde inhoud |

## Prioritaire acties
1. **KRITIEK:** /nl/kunstgras-3 herbouwen als pagina met prijs + plaatsing + offerte, en kunstgrasproducten aan de shop toevoegen.
2. **KRITIEK:** Marokkaanse vintage aanvullen of op noindex zetten, verbergen in het menu, de spelling verbeteren en de dubbele URL schrappen.
3. **HOOG:** /nl/bestellen-en-betalen vullen (leveringskosten en -tijd, retour, betaling). "Vanaf"-prijzen en filters op maat/kleur in de lijsten. Het veld "Bedrijf" in het formulier optioneel maken.
4. **HOOG:** /nl/tapijt-op-maat maken en het label "KAN OOK OP MAAT" ernaar laten linken.
5. **GEMIDDELD:** een bezoekblok op / (uren van vandaag, woensdag gesloten, routelink, bellen), LocalBusiness-schema op /, opruiming van het bedrijfsprofiel en de gidsen (`/seo local`).
6. **GEMIDDELD:** de woordkeuze gelijktrekken: "vloerkleden" in de H1 en titel van de shop gebruiken, en /nl/vloerkleden herbenoemen tot galerij of omvormen tot instappagina naar de shop.

## Beperkingen
- WebSearch gebruikt een Amerikaanse index, niet google.be met Belgische geolocatie. Lokale kaartpakketten, advertenties, "Mensen vragen ook" en AI Overviews konden niet bekeken worden. De consensuspercentages zijn schattingen op basis van 12-18 resultaten per zoekopdracht.
- Geen posities, Search Console- of bedrijfsprofielgegevens; dat Amira niet rankt, is afgeleid uit de afwezigheid in de steekproeven.
- De site verbrak af en toe de verbinding (één nieuwe poging was nodig). 9 pagina's zijn gerenderd; de andere templates zijn gescoord op basis van crawlmetadata.
- Reviews en prijzen elders (Google-reviews, Facebook) zijn niet gecontroleerd.
- Wireframes zijn niet gevraagd.

## Gestructureerde bevindingen (audit-data.json, categorie "Zoekervaring")
```json
{"category":"Zoekervaring","sxo_gap_score":39,"findings":[
{"severity":"critical","id":"sxo-kunstgras-mismatch","url":"/nl/kunstgras-3","issue":"Landingspagina met alleen tekst voor een koop-/prijs-/plaatsingsintentie; geen producten, prijs per m², info over plaatsing of offerte-CTA; geen kunstgrascategorie in de webshop (/nl/kunstgras-18 heeft tapijten als canonical)","fix":"Hybride pagina: prijstabel per m², sectie over plaatsing, offerteformulier, projectfoto's, FAQ; kunstgrascategorie in de shop toevoegen"},
{"severity":"critical","id":"sxo-marokkaans-empty","url":"/nl/catalog-14/marrokaanse-vintage","issue":"Lege categorie (Geen product gevonden), indexeerbaar, in sitemap en hoofdmenu, foute spelling, dubbele URL","fix":"Aanvullen met gegevens over echtheid/maat/materiaal of noindex en uit het menu halen; spelling verbeteren"},
{"severity":"high","id":"sxo-plp-gaps","url":"/nl/catalog-14/tapijten","issue":"Kaarten zonder prijs, geen filters, 12 per pagina; lege pagina bestellen-en-betalen; 0 reviews; 'Bedrijf' verplicht in het infoformulier; de pagina 'vloerkleden' is een galerij","fix":"Vanaf-prijzen, filters op maat/kleur/materiaal, inhoud over verzending en retour, reviews, optioneel bedrijfsveld, woordkeuze gelijktrekken"},
{"severity":"high","id":"sxo-op-maat-missing","url":null,"issue":"Geen pagina voor maatwerk ondanks het label 'KAN OOK OP MAAT'","fix":"/nl/tapijt-op-maat maken met werkwijze, prijzen, levertijd en offerteformulier"},
{"severity":"medium","id":"sxo-local-visit","url":"/","issue":"Geen LocalBusiness-schema op de homepage, uren alleen in de footer (sluiting op woensdag impliciet), kaart achter toestemming, geen winkelfoto's/reviews; gidsen domineren de zoekresultaten","fix":"Bezoekblok boven de vouw met uren van vandaag en routelink, schema op /, opruiming van bedrijfsprofiel en gidsen"}
]}
```
