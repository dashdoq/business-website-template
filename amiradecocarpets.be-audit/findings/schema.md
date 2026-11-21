# Controle gestructureerde data: amiradecocarpets.be (21-11-2026)

## Huidige implementatie (97 van 100 werkende pagina's hebben JSON-LD; alleen JSON-LD, Microdata/RDFa niet gecontroleerd)
| Paginatype | Pagina's | Blokken |
|---|---|---|
| Homepage `/` | 1 (+4 andere zonder schema) | GEEN |
| Categorie (`/nl/catalog-14/tapijten`) | 22 | 2x BreadcrumbList (dubbel) |
| Product (`/nl/catalog-14/tapijten/malagha`) | 68 | 3x Product (205 Product-blokken in totaal) + 2x BreadcrumbList |
| Infopagina's (tapijten-2, kunstgras-3, vloerkleden, amira-deco-carpets, decoratiewinkel, bestellen-en-betalen, algemene-voorwaarden, +1 galerij-URL) | 8 | LocalBusiness |
| Reviewformulier `/catalog/c/review/form/ca/14/ar/605` | 1 | Product (zou noindex/geen schema moeten hebben) |

Geen afgekapte of ongeldige JSON-blokken gevonden. @context is overal https://schema.org.

/nl/catalog-14/tapijten/malagha volledig opgehaald (5 blokken): Product x3 (bij blok 1 heeft het aanbod GEEN price/priceCurrency; blokken 3-4 zijn identiek met prijs "35" EUR, InStock), BreadcrumbList x2 identiek.

## Validatiefouten
**Hoog**
1. De homepage heeft geen schema; het LocalBusiness-blok staat op 8 binnenpagina's (de @id "https://www.amiradecocarpets.be" is de URL van de homepage, maar het blok staat daar niet). De entiteit wordt niet gedeclareerd waar Google ze verwacht.
2. Productpagina's geven 3 Product-blokken voor één product; 1 van de 3 (69 van 205 blokken) heeft een Offer zonder price/priceCurrency, wat een fout is voor Google Merchant en productfragmenten ("Ontbrekend veld price"). Dubbele entiteiten kunnen tegenstrijdige gegevens opleveren.
3. Het `brand` van producten is `{"slogan": ""}`: geen @type, geen naam = ongeldig object; in alle 205 blokken.
4. De `description` van producten is leeg in 190 van de 205 blokken.

**Gemiddeld**
5. Offer mist `itemCondition`, `priceValidUntil`, `shippingDetails` (OfferShippingDetails) en `hasMerchantReturnPolicy`; Product mist `sku`/`mpn`/`gtin` en `aggregateRating`/`review` (0 gevonden). De winkel levert via Mondial Relay (zie de cookielijst), dus shippingDetails is gerechtvaardigd; /nl/bestellen-en-betalen hoort de voorwaarden te bevatten.
6. `price` is een tekst ("35"); aanvaardbaar, maar een getal zonder dubbelzinnigheid is beter. Bij tapijten die per maat verkocht worden, verschilt de prijs waarschijnlijk per variant (overweeg AggregateOffer of ProductGroup met varianten). Nagaan of 35 de werkelijke of laagste prijs is.
7. De URL's in de breadcrumbs (`/nl/malagha`, `/nl/tapijten`) wijken af van de gecrawlde URL's (`/nl/catalog-14/tapijten/malagha`); ook de Offer-url is `/nl/malagha`. Nagaan of het canonieke doel overeenkomt; afwijkende URL's verzwakken de signalen. De breadcrumb gebruikt `item` als object met @id (geldig, maar de vorm met een gewone URL-tekst is de gedocumenteerde). Dubbele BreadcrumbList op elke product- en categoriepagina.
8. LocalBusiness: algemeen type (gebruik HomeGoodsStore), geen `geo`, `logo`, `priceRange` of `hasMap`, tweede telefoonnummer ontbreekt; `openingHours` en `openingHoursSpecification` dubbelen elkaar; woensdag ontbreekt (de site verbergt gesloten dagen; aanvaardbaar, maar beter expliciet vermelden); één sameAs (de URL van een Facebook-*groep*, geen pagina). `image` is photo-microdata.jpg (nagaan of die bestaat).

**Laag**
9. De URL van het reviewformulier bevat een Product-blok; nergens WebSite, Organization/logo, WebPage/CollectionPage of SearchAction.
10. Geen FAQPage gevonden (niet aanbevolen; geen zoekresultaatfunctie in Google sinds mei 2026).

## Gemiste kansen
- Homepage: HomeGoodsStore + WebSite + Organization (zie hieronder).
- Dubbele Product- en BreadcrumbList-blokken in de Proxi-template wegwerken; brand herstellen (`{"@type":"Brand","name":"..."}`), beschrijving en sku invullen.
- Offer: shippingDetails + hasMerchantReturnPolicy (invullen op basis van /nl/bestellen-en-betalen; voorwaarden niet gokken).
- Categoriepagina's: CollectionPage/ItemList (optioneel).
- Productreviews: AggregateRating alleen toevoegen als er echte, zichtbare reviews zijn.

## JSON-LD voor de homepage (gegevens uit de footer en het bestaande LocalBusiness-blok; PLACEHOLDERS vóór gebruik invullen)
```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "HomeGoodsStore",
      "@id": "https://www.amiradecocarpets.be/#store",
      "name": "Amira Deco-Carpets",
      "url": "https://www.amiradecocarpets.be/",
      "description": "Amira Deco-Carpets is gespecialiseerd in tapijten in Wetteren. Ontdek ons unieke aanbod van stijlvolle en duurzame tapijten voor elk interieur.",
      "image": "https://www.amiradecocarpets.be/media/images/Amira-Deco-Carpets-social.jpg",
      "logo": "LOGO_URL_PLACEHOLDER",
      "telephone": "+32468301683",
      "email": "info@amiradecocarpets.be",
      "vatID": "BE1027627601",
      "priceRange": "PRICE_RANGE_PLACEHOLDER",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Westremstraat 59",
        "postalCode": "9230",
        "addressLocality": "Wetteren",
        "addressRegion": "Oost-Vlaanderen",
        "addressCountry": "BE"
      },
      "geo": { "@type": "GeoCoordinates", "latitude": "LATITUDE_PLACEHOLDER", "longitude": "LONGITUDE_PLACEHOLDER" },
      "hasMap": "GOOGLE_MAPS_URL_PLACEHOLDER",
      "openingHoursSpecification": [
        { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday","Tuesday","Thursday","Friday","Saturday","Sunday"], "opens": "11:00", "closes": "19:00" }
      ],
      "contactPoint": [
        { "@type": "ContactPoint", "contactType": "customer service", "telephone": "+32468301683", "availableLanguage": "nl" },
        { "@type": "ContactPoint", "contactType": "customer service", "telephone": "+32483028868", "availableLanguage": "nl" }
      ],
      "sameAs": ["https://www.facebook.com/groups/770881053657480?locale=nl_BE"],
      "parentOrganization": { "@id": "https://www.amiradecocarpets.be/#org" }
    },
    {
      "@type": "Organization",
      "@id": "https://www.amiradecocarpets.be/#org",
      "name": "Amira Deco-Carpets",
      "url": "https://www.amiradecocarpets.be/",
      "logo": "LOGO_URL_PLACEHOLDER",
      "email": "info@amiradecocarpets.be",
      "telephone": "+32468301683",
      "vatID": "BE1027627601",
      "sameAs": ["https://www.facebook.com/groups/770881053657480?locale=nl_BE"]
    },
    {
      "@type": "WebSite",
      "@id": "https://www.amiradecocarpets.be/#website",
      "url": "https://www.amiradecocarpets.be/",
      "name": "Amira Deco-Carpets",
      "inLanguage": "nl-BE",
      "publisher": { "@id": "https://www.amiradecocarpets.be/#org" }
    }
  ]
}
```
Opmerkingen: woensdag is weggelaten omdat de footer gesloten dagen verbergt (`data-closedaysnotshow=1`); bevestigen dat de winkel dan gesloten is. Het tweede telefoonnummer 0483 02 88 68 staat in de footer. Geen SearchAction (geen bevestigde zoekfunctie op de site). Vervang de @id van het LocalBusiness-blok op de binnenpagina's door `#store` en het type door HomeGoodsStore. De schema.org-sleutels en -waarden (zoals "Monday" en "customer service") blijven in het Engels; dat is vereist.

## Schema-score: 52/100
(Product- en breadcrumbmarkup is breed aanwezig, maar met een ongeldig merk, dubbele aanbiedingen of aanbiedingen zonder prijs, geen entiteit op de homepage en geen verzend- of retourgegevens.)
