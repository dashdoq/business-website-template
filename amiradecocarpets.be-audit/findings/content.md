# Contentkwaliteit en on-page SEO: amiradecocarpets.be

Datum van de controle: 21-11-2026. Beoordeelde taal: Nederlands (Vlaams). Platform: webshoptemplate van Proxi.
Methode: gegevens uit raw/crawl-snapshot.jsonl (102 URL's), plus 17 pagina's live opgehaald (ruwe modus, zonder browser, maximaal 1 verzoek per seconde): homepage, /nl/tapijten-2, /nl/kunstgras-3, /nl/vloerkleden, /nl/amira-deco-carpets, /nl/decoratiewinkel, /nl/bestellen-en-betalen, /nl/algemene-voorwaarden, /nl/catalog-14/tapijten, /nl/catalog-14/lopers, en de producten malagha, malagha-2229, molly, harmony-grey, harmony-beige-2319, sahara-mist.
De woordaantallen van de hoofdinhoud hieronder zijn gemeten van de H1 tot de footer. Ze laten het cookievenster, de navigatie, de widgets voor winkelmandje en login en dubbele DOM-blokken buiten beschouwing. `extracted_text` van trafilatura nam op deze template het venster met het cookiebeleid als hoofdinhoud, dus dat is niet gebruikt.
Visuele problemen staan in findings/visual.md en worden hier niet herhaald.

## Scores

| Onderdeel | Score |
|---|---|
| **Contentkwaliteit** | **32 / 100** |
| E-E-A-T (gewogen) | 34 / 100 |
| Gereedheid voor citaties door AI | 22 / 100 |
| **On-page SEO** | **35 / 100** |

Opbouw van E-E-A-T. De gewichten zijn het interne model van deze controle. Google publiceert geen numerieke gewichten.

| Factor | Gewicht | Score | Onderbouwing |
|---|---|---|---|
| Ervaring | 20% | 30 | Echte winkelfoto's in de galerij en enkele concrete details: Belgische en Duitse tapijten, kunstgras van 2 en 3 cm dik, een fysieke winkel in Wetteren. Geen foto's van klanten, projecten, reviews (elk product toont "0 beoordelingen") of verhalen van de eigenaar. |
| Deskundigheid | 25% | 25 | Nergens productspecificaties: materiaal, poolhoogte, herkomst, onderhoud, gewicht, geschiktheid voor vloerverwarming. De tekst is algemeen en geeft geen koopadvies (maat, materiaal, onderhoud). |
| Gezag | 25% | 20 | Geen reviews, geen merk- of leveranciersnamen, geen pers. Het enige sociale profiel is een Facebook-*groep*. |
| Betrouwbaarheid | 30% | 55 | Goed: volledige NAP, 2 telefoonnummers, e-mail, btw-nummer BE1027627601 en openingsuren in de footer. De voorwaarden noemen de verkoper en het adres, en HTTPS is in orde. Slecht: "Bestellen en betalen" is leeg, er is geen zichtbare info over verzendkosten of levertijden, MOLLY heeft geen prijs, sommige maten kunnen niet in het winkelmandje, en prijs- en kwaliteitsclaims zijn niet onderbouwd. |

Gewogen E-E-A-T: 0,2x30 + 0,25x25 + 0,25x20 + 0,3x55 = 34.

Controle op sjabloonmatige metadata (`metadata_template.py`, 102 paren): `site_risk` is laag, `templated_ratio` is 0,0 en `shared_cta_phrases` is leeg. Er is 1 `brand_suffix_in_description`. Het lage risico komt vooral doordat 83 van de 102 gecrawlde URL's **helemaal geen beschrijving** hebben (`missing-metadata` x83), dus er viel weinig te vergelijken. De beschrijvingen die er wel zijn, delen een handgeschreven formule ("Amira Deco-Carpets is gespecialiseerd in {X} in Wetteren. Ontdek ..." op 4 pagina's), maar het is geen massasjabloon.

## Gemeten lengte van de hoofdinhoud

| URL | Paginatype | `words` volgens crawler | Echte hoofdinhoud | Minimum | Oordeel |
|---|---|---|---|---|---|
| / | Homepage | 2654 | ca. 300 unieke woorden (hetzelfde blok van 5 alinea's staat twee keer in de DOM) | 500 | Dun |
| /nl/tapijten-2 | Categorielandingspagina | 2094 | ca. 300 | 800 | Dun |
| /nl/kunstgras-3 | Categorielandingspagina | 2082 | ca. 290 | 800 | Dun |
| /nl/vloerkleden | Galerij | 2068 | ca. 250 | 500 | Dun, en de titel past niet bij de pagina |
| /nl/decoratiewinkel | Contact | 2071 | ca. 250 + formulier | n.v.t. | In orde voor een contactpagina |
| /nl/amira-deco-carpets | Over ons | 1903 | **ca. 90** | 500 | Zeer dun |
| /nl/bestellen-en-betalen | Info | 1797 | **0** (alleen H1) | n.v.t. | Lege pagina |
| /nl/algemene-voorwaarden | Juridisch | 3822 | ca. 2000 | n.v.t. | In orde |
| /nl/catalog-14/tapijten | Shopcategorie | 1990 | 1 zin intro (17 woorden) + tegels | 300 | Dun |
| /nl/catalog-14/lopers | Shopcategorie | 1920 | 0 woorden intro, 3 producten | 300 | Dun |
| Productpagina's (6 steekproeven) | Product | 2013-2084 | **0 woorden beschrijving** (alleen naam, prijs en keuze voor maat en kleur; het tabblad "Meer details" is leeg) | 300 | Dun (alle ca. 75 producten) |

Leesbaarheid (Flesch-Douma, Nederlands, op unieke tekst): homepage 57, /nl/tapijten-2 45, /nl/kunstgras-3 59, /nl/vloerkleden 51, /nl/decoratiewinkel 58, over ons 64. De gemiddelde zin telt 13-16 woorden, wat in orde is. /nl/tapijten-2 leest het moeilijkst door lange samenstellingen en een slotalinea van 6 zinnen na elkaar. Het doel voor een consumentenwinkel is 60-70. Leesbaarheid is een klein probleem in vergelijking met de dunne inhoud.

---

## Bevindingen contentkwaliteit

### C1. Productpagina's hebben geen beschrijvende inhoud. KRITIEK
Bewijs: /nl/catalog-14/tapijten/malagha, /molly, /harmony-grey, /harmony-beige-2319, /sahara-mist, /malagha-2229. Het patroon geldt voor elk gecontroleerd product en, gezien de identieke woordtotalen in de crawl, voor alle ca. 75 producten. Elke pagina toont alleen naam, prijs, keuze voor maat en kleur, een leeg tabblad "Meer details" en een algemeen contactformulier. De Product-JSON-LD heeft `"description": ""` en `"brand": {"slogan": ""}`.
Impact: er is niets om op te ranken buiten een modelnaam zonder merk. Kopers en AI-systemen krijgen geen feiten om te citeren. De Quality Rater Guidelines zouden dit beoordelen als hoofdinhoud van de laagste/lage kwaliteit voor een aankoop.
Oplossing: per productmodel (niet per kleur) een Nederlandse beschrijving van 120-250 woorden schrijven. Behandel:
- materiaal (polypropyleen, wol, jute, chenille, bouclé),
- poolhoogte in mm,
- herkomst (België of Duitsland, wat de site al beweert),
- geschikte ruimtes,
- vloerverwarming, wasbaar of niet,
- onderhoudsinstructies,
- een opmerking over levering of afhalen.
Een specificatietabel toevoegen met Materiaal, Poolhoogte, Herkomst, Onderhoud, Maten, Gewicht. Het tabblad "Meer details" invullen of verwijderen. Begin met de 10 bestverkopers.

### C2. Lege pagina "Bestellen en betalen"; verzending en retour niet zichtbaar. KRITIEK (vertrouwen)
Bewijs: /nl/bestellen-en-betalen bevat alleen de H1 "Bestellen en betalen". Elke footer linkt ernaar.
Bijkomend bewijs:
- /nl/catalog-14/tapijten/malagha-2229 toont "Omwille van het gewicht van het product kan dit niet toegevoegd worden aan de winkelmand. Neem contact met ons op" (een product dat niet online te bestellen is).
- /nl/catalog-14/tapijten/molly toont helemaal geen prijs.
- De voorwaarden zeggen alleen dat leveringskosten ten laste van de klant zijn, zonder bedragen.
Oplossing: deze pagina schrijven (ca. 400 woorden):
- betaalmethodes (Bancontact, Payconiq, kaart, overschrijving: vermeld wat echt van toepassing is),
- leveringsgebied, -kosten en -termijn,
- afhalen in Wetteren,
- wat er gebeurt bij zware of grote maten (levering op offerte),
- herroepingsrecht (15 dagen volgens de algemene voorwaarden) en hoe je terugstuurt,
- maatwerk ("op maat").

Vanaf productpagina's ernaar linken naast de prijs.

### C3. De pagina "Over ons" is te dun om te laten zien wie achter de winkel zit. HOOG
Bewijs: /nl/amira-deco-carpets telt ongeveer 90 woorden. Geen naam van de eigenaar, oprichtingsjaar, teamfoto, verhaal of uitleg over de herkomst van de producten.
Oplossing: 400-600 woorden schrijven over:
- wie de winkel runt (naam en foto),
- sinds wanneer,
- waar de tapijten vandaan komen (welke Belgische en Duitse producenten),
- wat de toonzaal biedt (oppervlakte van de winkel, stalen om mee te nemen, opmeetdienst),
- leveringsstraal (Gent, Aalst en Dendermonde staan al op de homepage).

2-3 echte foto's van de winkel of het team toevoegen en naar Google-reviews linken.

### C4. Algemene, uitwisselbare marketingtekst met typische AI-formuleringen. HOOG
Bewijs (geciteerd van de pagina's):
- /nl/tapijten-2: "Wacht niet langer en geef je interieur de upgrade die het verdient!"
- /nl/kunstgras-3: "Uw droomtuin begint hier!"
- /nl/vloerkleden: "de mogelijkheden zijn eindeloos" en "jouw interieur naar een hoger niveau te tillen"
- Homepage: "Wacht niet langer om jouw woonruimte te transformeren."

Alle 4 landingspagina's volgen hetzelfde stramien: "{X} van/bij Amira Deco-Carpets in Wetteren is dé ...", dan "Bij Amira Deco-Carpets ...", dan een retorische slotvraag en een CTA. Gesignaleerd volgens de Quality Rater Guidelines (11 september 2025): algemene formuleringen, geen eigen inzicht, herhaalde structuur over pagina's heen, weinig signalen uit eigen ervaring.
Oplossing: de vultekst vervangen door concrete, controleerbare feiten:
- prijsbereiken per maat (bijvoorbeeld "160x230 vanaf € 49"),
- materialen in voorraad,
- merken of herkomst,
- maatwerkdienst en levertijd,
- kunstgras: rolbreedtes, dikte, prijs per m², of plaatsing aangeboden wordt.

Een korte sectie "Hoe kies je de juiste maat?" met echt advies toevoegen op /nl/tapijten-2. De afsluitende CTA-alinea inkorten tot één regel.

### C5. Niet-onderbouwde prijs- en kwaliteitsclaims. HOOG
Bewijs:
- Homepage: "outletprijzen tot wel 70% goedkoper"
- /nl/kunstgras-3: "vaak goedkoper dan in andere winkels" en "Perfecte kwaliteit gegarandeerd"
- /nl/kunstgras-3: "Onze deskundige medewerkers"
- /nl/tapijten-2: "hoge kwaliteit tegen lage prijzen"

Oplossing: elke claim onderbouwen met iets concreets (een doorstreepte referentieprijs, een benoemde garantie, een citaat uit een review) of schrappen. Claims met kortingspercentages toetsen aan de Belgische regels voor aankondigingen van prijsverminderingen (Boek VI WER) voor ze gebruikt worden.

### C6. Wisselende aanspreekvorm (je/jouw tegenover u/uw), zelfs binnen één pagina. GEMIDDELD
Bewijs:
- Homepage: H1 "in uw interieur", tekst "je/jouw".
- /nl/tapijten-2: H1 "voor uw interieurdecoratie", tekst "je".
- /nl/kunstgras-3 en /nl/decoratiewinkel: "u".
- /nl/vloerkleden en /nl/amira-deco-carpets: "je".
- Productinterface: "Kies je maat" naast "Gelieve in te loggen om uw verlanglijst".

Oplossing: één vorm kiezen voor de hele site. "je" past bij een moderne Vlaamse interieurwinkel. Toepassen op alle teksten, koppen en metatags. De interfaceteksten horen bij de Proxi-template; aanpassen in de taalinstellingen als het platform dat toelaat.

### C7. Spel- en taalfouten. GEMIDDELD
Bewijs:
- "MARROKAANSE VINTAGE" moet **Marokkaanse** zijn. Het staat in het menulabel, de H1 van de categorie, de titel en de URL /nl/catalog-14/marrokaanse-vintage.
- "bohemien" moet **bohémien** zijn (homepage).
- Categorienamen hebben wisselende hoofdletters: KINDERTAPIJTJES, LOPERS en WASBAAR BADKAMER in hoofdletters tegenover Sierkussens en Dekens.
- Kleurnamen staan in het Engels in productnamen: GREY, IVORY, CREAM, BLACK. Vlaamse kopers zoeken op "grijs", "ivoor", "crème", "zwart".

Oplossing: de spelling verbeteren en met een 301 doorverwijzen naar /nl/catalog-14/marokkaanse-vintage. Categorieën met alleen een beginhoofdletter schrijven. De modelnaam van de leverancier behouden, maar het Nederlandse kleurwoord toevoegen ("Harmony vloerkleed grijs").

### C8. Indexeerbare lege categorieën. GEMIDDELD
Bewijs: de zijbalk van de shop toont KINDERTAPIJTJES (0), MARROKAANSE VINTAGE (0) en WASBAAR BADKAMER (0). Alle 3 URL's staan in de sitemap, zijn naar zichzelf canoniek en indexeerbaar: /nl/catalog-14/kindertapijtjes, /nl/catalog-14/marrokaanse-vintage, /nl/catalog-14/wasbaar-badkamer.
Oplossing: vullen met producten, of verbergen in de navigatie en op noindex zetten tot er voorraad is. Geen pagina's die op een soft 404 lijken in de sitemap laten staan.

### C9. Bijna identieke productpagina's per kleurvariant. GEMIDDELD
Bewijs:
- 4 indexeerbare URL's met de titel "HARMONY": /harmony, /harmony-grey, /harmony-ivory-2314, /harmony-beige-2319. harmony-grey en harmony-beige delen 93% van hun reeksen van 4 woorden.
- 3 "TUNIS"-URL's: tunis-ivory-2238, tunis-beige, tunis-grey.
- 2 "BARLEY"-URL's: barley, barley-775.
- Ze zijn allemaal naar zichzelf canoniek en staan in de sitemap.

De varianten van MALAGHA (-2226 tot -2231) zijn correct afgehandeld. Ze hebben /malagha als canonical en staan niet in de sitemap.
Oplossing: de kleurvarianten samenvoegen tot één product met kleurkeuze, zoals al bij MALAGHA gebeurt, of het hoofdmodel als canonical instellen. Als ze apart blijven, elk een eigen titel, H1 en beschrijving geven waarin de kleur genoemd wordt.

### C10. Tekst van de homepage dubbel in de DOM. LAAG
Bewijs: de 5 H2-secties ("Breng sfeer en warmte in huis" tot "Neem vandaag nog actie!") en de H1 staan twee keer in de HTML van de homepage. Dat geeft ongeveer 600 woorden HTML voor ongeveer 300 unieke woorden.
Oplossing: het blok één keer weergeven en CSS gebruiken voor responsieve weergave of knoppen "Meer info".

### C11. Geen signalen van actualiteit of updates. LAAG
Bewijs: geen datums, geen blog- of adviesrubriek, geen inhoud "nieuw binnen". De datumdetector gaf 2002-01-01, een artefact van het platform en geen echte datum.
Oplossing: een rubriek "Nieuw binnen" of "Advies" met 1-2 berichten per maand, bijvoorbeeld "Welke maat tapijt onder je zetel?", "Kunstgras leggen: 2 of 3 cm?" of "Tapijt onderhouden en wassen". Elk bericht dateren en de auteur vermelden.

### C12. Gereedheid voor citaties door AI: 22/100. GEMIDDELD
Wat ontbreekt:
- citeerbare feiten (specificaties, prijzen per maat, leveringsvoorwaarden),
- veelgestelde vragen,
- een duidelijke koppenstructuur in vraag-en-antwoordvorm,
- volledige Product-gestructureerde data: geen beschrijving, leeg merk, geen `price` of `priceCurrency` in `offers`.

De homepage heeft **geen JSON-LD**, terwijl de subpagina's LocalBusiness hebben. Die LocalBusiness-gegevens zijn goed: NAP, uren en btw.
Oplossing:
- Een FAQ-blok van 5-8 vragen toevoegen aan /nl/tapijten-2 en /nl/kunstgras-3: levering, maatwerk, onderhoud, prijzen, afhalen.
- Specificatietabellen toevoegen aan producten.
- De schemacorrecties (prijs, merk en beschrijving bij Product; LocalBusiness op de homepage) doorgeven aan de schemacontrole.

---

## Bevindingen on-page SEO

### O1. Meta-descriptions ontbreken op 83 van de 102 gecrawlde URL's. HOOG
Bewijs:
- Elke productpagina, plus /nl/algemene-voorwaarden, /nl/catalog-14/lopers, /kindertapijtjes, /laatste-stock, /online-shop, /buitenkleed-indoor-amp-outdoor-stock, /wasbaar-badkamer en /marrokaanse-vintage.
- /nl/confidentiality_ws heeft een beschrijving van 17 tekens, maar staat op noindex.
- /nl/bestellen-en-betalen heeft 71 tekens.

Oplossing: beschrijvingen schrijven voor elke categorie- en infopagina (voorbeelden hieronder). Voor producten het sjabloon hieronder gebruiken, zodat Proxi het automatisch invult op basis van velden.

### O2. Producttitels zijn alleen de productnaam. HOOG
Bewijs: "MALAGHA" x7, "HARMONY" x4, "TUNIS" x3, "BARLEY" x2, "MOLLY", "SIGN", "FEEL", "LIMA". Geen enkele bevat producttype, kleur, merk of winkelnaam.
Titels die niet overeenkomen met de H1:
- /nl/catalog-14/tapijten/milano: titel "MILANO", H1 "LINA"
- /ash-mirage-2355: titel "DESIGN VINTAGE", H1 "Ash Mirage"

Oplossing: het producttitelsjabloon hieronder toepassen. De titels die niet overeenkomen verbeteren.

### O3. Dubbele titels en kannibalisatie van zoekwoorden tussen infopagina's en shopcategorieën. HOOG
Bewijs:
- "Tapijt bestellen | Amira Deco-Carpets" x4: /nl/catalog-14/tapijten, /nl/tapijten, /nl/tapijten-19 en /nl/kunstgras-18.
- "Online shop" x4.
- "Tapijtenwinkel Wetteren | Amira Deco-Carpets" x3: de homepage, /nl/catalog-14 (lege canonical) en het reviewformulier /catalog/c/review/form/ca/14/ar/605, dat indexeerbaar is.
- /nl/tapijten-2 ("Tapijten Wetteren") en /nl/catalog-14/tapijten ("Tapijt bestellen") mikken allebei op "tapijten" en verschijnen allebei als "Tapijten" in het menu.

Oplossing:
- De twee pagina's een verschillende intentie geven. /nl/tapijten-2 is de lokale en adviserende landingspagina ("Tapijten in Wetteren"). /nl/catalog-14/tapijten is de transactionele lijst ("Tapijten online kopen"). Ze met beschrijvende ankerteksten naar elkaar laten linken.
- De URL's van reviewformulieren op noindex zetten.
- /nl/catalog-14 een canonical naar de homepage geven, of met een 301 doorverwijzen.

### O4. Problemen met de H1 op de homepage. HOOG (bekend; hier samengevat)
Bewijs: er zijn 3 H1-elementen. Eén is leeg en twee zijn identiek, met de tekst "Ontdek de beste tapijtenwinkel voor comfort en stijl in uw interieur || Amira Deco-|| Carpets", inclusief de "||"-animatieopmaak. De zichtbare hero-kop "Sfeer en comfort voor ieder interieur" is een H2, en die komt als H2 terug op elke infopagina.
Oplossing: één H1 in de hero: **"Tapijten en kunstgras in Wetteren"**. De slogan in een `<p>` zetten. De lege H1 en de "||"-opmaak verwijderen. De sitebrede slogan-H2 weghalen van de subpagina's.

### O5. De H1 van producten bevat de prijs, en widgets vervuilen de koppenstructuur. GEMIDDELD
Bewijs:
- H1 "MALAGHA 35,00 EUR", "HARMONY GREY 35,00 EUR", "Sahara Mist 15,00 EUR": de prijs staat in de `<h1>`.
- Elke pagina heeft H2/H3/H4-koppen voor interfacewidgets: "Inloggen" (H2, tot 3 keer), "Winkelmandje" (H3), "Product is toegevoegd aan uw winkelmand" (H4), "Gelieve in te loggen om uw verlanglijst aan te vullen" (H4).
- Productpagina's hebben helemaal geen inhoudelijke H2's.

Oplossing: de prijs uit de H1 halen en in een eigen element zetten. De koppen van de widgets voor winkelmandje, login en verlanglijst omzetten naar `<p>`/`<div>` (een aanpassing in de Proxi-template). Inhoudelijke H2's toevoegen op producten, zoals "Eigenschappen", "Maten en prijzen" en "Onderhoud".

### O6. Verkeerde doelen van interne links en kapotte templatelinks. HOOG
Bewijs:
- Op /nl/kunstgras-3 wijst de link "kunstgras" in de tekst naar /nl/kunstgras-18, die als canonical de lijst **Tapijten** heeft en die ook toont (H1 "Tapijten"). Er is geen kunstgrascategorie in de shop.
- Op /nl/tapijten-2 gaat de link "webshop" in de tekst naar /nl/tapijten-19, nog een duplicaat van de tapijtenlijst.
- In de template van het winkelmandje staan op elke pagina `href="{url}"`-placeholders. De crawler vond 404's op /{url} en /nl/catalog-14/{url}.
- De relatieve href `nl/online-shop` in de vaste CTA ("Ontdek ons assortiment!") wordt op shoppagina's /nl/catalog-14/nl/online-shop, wat dubbele URL's oplevert.

Oplossing:
- Kunstgraslinks laten wijzen naar een echt kunstgrasproduct of een echte categorie, of naar een offerte-/contactanker.
- /nl/tapijten-2 rechtstreeks laten linken naar /nl/catalog-14/tapijten.
- /nl/kunstgras-18 en /nl/tapijten-19 met een 301 uit gebruik nemen.
- De `{url}`-placeholder herstellen.
- De href van de CTA absoluut maken: /nl/catalog-14/online-shop.

### O7. Navigatielinks wijzen naar niet-canonieke URL's. GEMIDDELD
Bewijs: het hoofdmenu linkt naar /nl/tapijten, /nl/lopers, /nl/sierkussens, /nl/dekens, /nl/kindertapijtjes, /nl/marrokaanse-vintage, /nl/laatste-stock en /nl/online-shop. Elk daarvan heeft zijn /nl/catalog-14/...-tegenhanger als canonical. Elke interne link wijst dus naar een duplicaat.
Oplossing: de menu-items naar de canonieke /nl/catalog-14/...-URL's laten wijzen, of de korte URL's met een 301 doorverwijzen.

### O8. Zwakke ankerteksten. GEMIDDELD
Bewijs:
- Producttegels op categoriepagina's linken alleen via de afbeelding. De productnaam bestaat alleen als `alt`/`title`, niet als zichtbare tekst. /ariel-chenille heeft een placeholder "nophoto.webp".
- De kaarten op de homepage gebruiken twee keer "Lees meer", voor Tapijten en Kunstgras.
- De infopagina's gebruiken "webshop" als ankertekst.

Oplossing: de productnaam en het maatbereik als tekstlink onder elke tegel tonen. "Lees meer" vervangen door "Bekijk onze tapijten" en "Meer over kunstgras". Beschrijvende ankerteksten gebruiken zoals "tapijten online bestellen" en "lopers voor gang en hal". Contextuele links toevoegen van /nl/tapijten-2 naar de categorieën Lopers, Buitenkleden en Laatste stock.

### O9. Pagina's en titels die niet overeenkomen. GEMIDDELD
Bewijs:
- /nl/vloerkleden is de galerij (menulabel "Galerij"; H1 "Vloerkleden en kunstgras inspiratie") maar heeft als titel "Vloerkleden Wetteren".
- /nl/decoratiewinkel is de contactpagina (menu "Contact"; H1 "Contacteer onze decoratiewinkel") maar heeft als titel "Decoratiewinkel Wetteren".
- In de og:description van de homepage ontbreken spaties ("huisBij", bekend).
- De H1 van /nl/kunstgras-3 "Kunstgras voor uw droomtuin" bevat geen locatie of specificatie.

Oplossing: elke titel en H1 laten aansluiten bij het echte doel van de pagina (zie de herschrijvingen hieronder). Als er een landingspagina "vloerkleden" gewenst is, er een aparte pagina met echte inhoud van maken. og:description met de hand schrijven.

### O10. Openingsuren laten woensdag weg. LAAG
Bewijs: de footer en de LocalBusiness-gegevens vermelden ma, di en do-zo 11u-19u. Woensdag ontbreekt in plaats van als gesloten vermeld te worden.
Oplossing: "Wo: gesloten" toevoegen aan de footer en de contactpagina, als dat klopt.

---

## Voorgestelde titels en meta-descriptions (Nederlands / Vlaams)

Alle titels zijn 42-57 tekens en alle beschrijvingen 132-154 tekens. Ze gebruiken consequent "je". Feiten met [controleren] eerst nakijken voor publicatie.

| URL | Titel | Meta-description |
|---|---|---|
| / | Tapijten en kunstgras in Wetteren \| Amira Deco-Carpets | Tapijtenwinkel in Wetteren met vloerkleden, lopers en kunstgras aan outletprijzen. Kom langs in de Westremstraat of bestel online met levering aan huis. |
| /nl/tapijten-2 | Tapijten in Wetteren, ook op maat \| Amira Deco-Carpets | Vloerkleden uit België en Duitsland: lopers, kindertapijten, wollen en buitentapijten, ook op maat. Bekijk ze in onze winkel in Wetteren of bestel online. |
| /nl/catalog-14/tapijten | Tapijten online kopen \| Webshop Amira Deco-Carpets | Bestel je vloerkleed online: moderne, vintage en ronde tapijten in alle maten, vanaf € 15. Afhalen in Wetteren of levering aan huis. |
| /nl/kunstgras-3 | Kunstgras in Wetteren, 2 en 3 cm dik \| Amira Deco-Carpets | UV-bestendig kunstgras van 2 of 3 cm voor tuin, terras en speelhoek. Kom het voelen in onze winkel in Wetteren of vraag advies en een prijs op maat. |
| /nl/vloerkleden (galerij) | Galerij: onze winkel en vloerkleden \| Amira Deco-Carpets | Foto's van onze tapijtenwinkel in Wetteren en een greep uit onze vloerkleden, sierkussens en dekens. Kom de collectie in het echt bekijken en voelen. |
| /nl/decoratiewinkel (contact) | Contact en openingsuren \| Amira Deco-Carpets Wetteren | Westremstraat 59, 9230 Wetteren. Open ma, di en do t/m zo van 11u tot 19u, woensdag gesloten [controleren]. Bel 0468 30 16 83 of mail info@amiradecocarpets.be. |
| /nl/amira-deco-carpets | Over ons \| Amira Deco-Carpets, tapijtenwinkel in Wetteren | Maak kennis met Amira Deco-Carpets in Wetteren: tapijten, woontextiel en kunstgras met persoonlijk advies en eerlijke prijzen. Kom langs of shop online. |
| /nl/bestellen-en-betalen | Bestellen, levering en betalen \| Amira Deco-Carpets | Zo bestel je bij Amira Deco-Carpets: betaalmethodes, leveringskosten en -termijnen, afhalen in Wetteren en retourneren binnen 15 dagen. |
| /nl/catalog-14/lopers | Lopers voor gang en hal \| Amira Deco-Carpets | Jute en geweven lopers voor gang, hal en keuken, voor binnen en buiten, vanaf € 20. Bestel online of kom ze bekijken in onze winkel in Wetteren. |
| /nl/catalog-14/buitenkleed-indoor-amp-outdoor-stock | Buitenkleden voor terras en tuin \| Amira Deco-Carpets | Weerbestendige indoor- en outdoorkleden van 160x230 tot 240x305 cm, vanaf € 49. Ideaal voor terras, balkon of veranda. Afhalen in Wetteren mogelijk. |
| /nl/catalog-14/laatste-stock | Laatste stock: tapijten in solden \| Amira Deco-Carpets | Laatste stuks aan scherpe prijzen: vloerkleden, buitenkleden en ronde tapijten zolang de voorraad strekt. Bestel online of haal af in Wetteren. |

Voorgestelde H1's:
- Homepage: "Tapijten en kunstgras in Wetteren"
- /nl/tapijten-2: "Tapijten en vloerkleden in Wetteren"
- /nl/kunstgras-3: "Kunstgras kopen in Wetteren"
- /nl/catalog-14/tapijten: "Tapijten online kopen"
- /nl/decoratiewinkel: "Contact en openingsuren"
- /nl/vloerkleden: "Galerij: onze winkel en collectie"

Opmerking: de termijn van 15 dagen komt uit de algemene voorwaarden (het wettelijke minimum is 14 dagen).

### Sjabloon voor producttitel en -meta (Proxi-velden)

- **Titel:** `{Modelnaam met Beginhoofdletters} {producttype} {kleur NL} | Amira Deco-Carpets`. Als de titel langer is dan 60 tekens, de kleur weglaten. De maat alleen in de titel zetten bij artikelen met één maat (buitenkleden).
  - "Harmony vloerkleed grijs | Amira Deco-Carpets" (45)
  - "Malagha vloerkleed beige of grijs | Amira Deco-Carpets" (54)
  - "Bogo jute loper zwart | Amira Deco-Carpets" (42)
  - "Buitenkleed indoor/outdoor 160x230 cm | Amira Deco-Carpets"
- **Meta-description:** `{Modelnaam} {producttype} in {kleur(en)}, van {kleinste maat} tot {grootste maat} cm, vanaf € {laagste prijs}. {1 troef: materiaal/onderhoud}. Bestel online of kom het voelen in onze winkel in Wetteren.` Maximaal 155 tekens.
  - "Harmony vloerkleed in grijs, van 80x150 tot 200x290 cm, vanaf € 35. Bekijk alle maten en bestel online of kom het voelen in onze winkel in Wetteren." (148)
- **H1:** `{Modelnaam} {producttype} {kleur}` zonder prijs, bijvoorbeeld "Harmony vloerkleed grijs".

---

## Volgorde van aanpak

1. Kritiek: de pagina Bestellen en betalen schrijven (C2). Beschrijvingen en specificatietabellen toevoegen aan producten, te beginnen met de top 10 (C1).
2. Hoog: sitebreed meta-descriptions toevoegen en het producttitelsjabloon toepassen (O1, O2). De H1 van de homepage herstellen (O4). De links kunstgras-18, tapijten-19 en {url} herstellen (O6). Dubbele titels en kannibalisatie oplossen (O3). De pagina Over ons uitbreiden (C3). De algemene teksten herschrijven met feiten en de niet-onderbouwde claims schrappen (C4, C5).
3. Gemiddeld: één aanspreekvorm gebruiken en de spelling verbeteren (C6, C7). Lege categorieën en kleurvarianten aanpakken (C8, C9). Het menu naar canonieke URL's laten wijzen en ankerteksten verbeteren (O7, O8). Paginatitels gelijktrekken (O9). De koppenstructuur opruimen (O5). Een FAQ-blok toevoegen (C12).
4. Laag: het dubbele DOM-blok verwijderen (C10). Een advies-/blogrubriek toevoegen voor actualiteit (C11). Woensdag toevoegen aan de openingsuren (O10).

## Gestructureerde bevindingen (voor audit-data.json, categorie "Contentkwaliteit")

```json
{
  "category": "Contentkwaliteit",
  "scores": {"content_quality": 32, "eeat": 34, "experience": 30, "expertise": 25, "authoritativeness": 20, "trustworthiness": 55, "ai_citation_readiness": 22, "on_page_seo": 35},
  "metadata_template_check": {"site_risk": "low", "templated_ratio": 0.0, "shared_cta_phrases": {}, "missing_metadata": 83, "pages_checked": 102},
  "findings": [
    {"id": "C1", "severity": "Critical", "title": "Productpagina's hebben 0 woorden beschrijving; beschrijving en merk in de Product-schema leeg", "urls": ["/nl/catalog-14/tapijten/malagha", "/nl/catalog-14/tapijten/molly", "/nl/catalog-14/tapijten/harmony-grey", "/nl/catalog-14/tapijten/sahara-mist"]},
    {"id": "C2", "severity": "Critical", "title": "Pagina Bestellen en betalen leeg; geen info over verzending/retour; MOLLY heeft geen prijs; sommige maten kunnen niet in het winkelmandje", "urls": ["/nl/bestellen-en-betalen", "/nl/catalog-14/tapijten/malagha-2229", "/nl/catalog-14/tapijten/molly"]},
    {"id": "C3", "severity": "High", "title": "Pagina Over ons ca. 90 woorden, geen mensen/geschiedenis", "urls": ["/nl/amira-deco-carpets"]},
    {"id": "C4", "severity": "High", "title": "Algemene marketingtekst met typische AI-formuleringen en dezelfde structuur op alle landingspagina's", "urls": ["/", "/nl/tapijten-2", "/nl/kunstgras-3", "/nl/vloerkleden", "/nl/decoratiewinkel"]},
    {"id": "C5", "severity": "High", "title": "Niet-onderbouwde claims (tot 70% goedkoper, perfecte kwaliteit gegarandeerd)", "urls": ["/", "/nl/kunstgras-3", "/nl/tapijten-2"]},
    {"id": "C6", "severity": "Medium", "title": "Gemengde aanspreekvorm je/u", "urls": ["/", "/nl/tapijten-2", "/nl/kunstgras-3"]},
    {"id": "C7", "severity": "Medium", "title": "Spelling: Marrokaanse -> Marokkaanse; bohemien -> bohémien; Engelse kleurnamen", "urls": ["/nl/catalog-14/marrokaanse-vintage", "/"]},
    {"id": "C8", "severity": "Medium", "title": "Indexeerbare lege categorieën (0 producten)", "urls": ["/nl/catalog-14/kindertapijtjes", "/nl/catalog-14/marrokaanse-vintage", "/nl/catalog-14/wasbaar-badkamer"]},
    {"id": "C9", "severity": "Medium", "title": "Bijna identieke kleurvarianten naar zichzelf canoniek (93% gelijk)", "urls": ["/nl/catalog-14/tapijten/harmony-grey", "/nl/catalog-14/tapijten/harmony-beige-2319", "/nl/catalog-14/tapijten/tunis-grey"]},
    {"id": "C10", "severity": "Low", "title": "Tekstblok van de homepage dubbel in de DOM", "urls": ["/"]},
    {"id": "C11", "severity": "Low", "title": "Geen signalen van actualiteit of updates", "urls": ["/"]},
    {"id": "C12", "severity": "Medium", "title": "Lage gereedheid voor citaties door AI: geen FAQ, geen specificaties, geen JSON-LD op de homepage, Offer zonder prijs", "urls": ["/", "/nl/catalog-14/tapijten/malagha"]},
    {"id": "O1", "severity": "High", "title": "83/102 URL's zonder meta-description", "urls": ["/nl/catalog-14/lopers", "/nl/algemene-voorwaarden", "/nl/catalog-14/tapijten/malagha"]},
    {"id": "O2", "severity": "High", "title": "Producttitels zijn alleen de naam; titel en H1 komen niet overeen", "urls": ["/nl/catalog-14/tapijten/milano", "/nl/catalog-14/tapijten/ash-mirage-2355"]},
    {"id": "O3", "severity": "High", "title": "Dubbele titels en kannibalisatie tussen tapijten-2 en de catalogus tapijten", "urls": ["/nl/tapijten-2", "/nl/catalog-14/tapijten", "/catalog/c/review/form/ca/14/ar/605"]},
    {"id": "O4", "severity": "High", "title": "Homepage met 3 H1's met ||-opmaak; hero-kop is geen H1", "urls": ["/"]},
    {"id": "O5", "severity": "Medium", "title": "Prijs in de H1 van producten; widgetkoppen vervuilen de structuur", "urls": ["/nl/catalog-14/tapijten/malagha"]},
    {"id": "O6", "severity": "High", "title": "Kunstgraslink komt uit op de tapijtenlijst; {url}-placeholderlinks; relatieve CTA-href maakt duplicaten", "urls": ["/nl/kunstgras-3", "/nl/kunstgras-18", "/nl/tapijten-19", "/nl/catalog-14/nl/online-shop"]},
    {"id": "O7", "severity": "Medium", "title": "Hoofdmenu linkt naar niet-canonieke URL's", "urls": ["/nl/tapijten", "/nl/lopers", "/nl/online-shop"]},
    {"id": "O8", "severity": "Medium", "title": "Productankers alleen via afbeelding; algemene ankers 'Lees meer' en 'webshop'", "urls": ["/nl/catalog-14/tapijten", "/"]},
    {"id": "O9", "severity": "Medium", "title": "Galerij- en contactpagina's met titels Vloerkleden en Decoratiewinkel; ontbrekende spaties in og:description", "urls": ["/nl/vloerkleden", "/nl/decoratiewinkel", "/"]},
    {"id": "O10", "severity": "Low", "title": "Openingsuren laten woensdag weg", "urls": ["/nl/decoratiewinkel"]}
  ]
}
```
