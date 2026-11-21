# Gereedheid voor AI-agents: amiradecocarpets.be (gecontroleerd op 21-11-2026)

Lighthouse Agentic Browsing: niet beschikbaar (PageSpeed Insights gaf HTTP 429, dagquotum bereikt, voor mobiel en desktop; geen API-sleutel). Geen score.
Agent-UX-heuristiek: 48/100, volledig uitgevoerd (los van Lighthouse). Weergegeven zonder Chromium-sandbox (uitgevoerd als root).

## Toegangsbeleid (robots.txt, opgehaald bij een tweede poging)
- Training: toegestaan (groep `User-agent: *`; AI-crawlers vallen hieronder; alleen admin-, stats-, private media- en pdf-paden zijn uitgesloten).
- Zoeken: toegestaan, zelfde groep.
- Agents die door een gebruiker worden gestart: toegestaan volgens robots.txt; het gedrag van de firewall/WAF per user-agent is NIET getest (`--ua-matrix` niet toegestaan). Let op: de header `Vary: User-Agent` is aanwezig.
- AhrefsBot: volledig uitgesloten. Geen `Content-Signal`-regel (conceptstandaard, gecontroleerd op 23-09-2026); optioneel.
- Sitemap is opgegeven.

## Bevindingen
- **Hoog:** 7 invoervelden zonder toegankelijk label, 4 widgets als `div` met onclick en 4 interactieve elementen zonder naam (toegankelijkheidsboom). Agents kunnen zoeken, inloggen en het winkelmandje niet betrouwbaar gebruiken. Oplossing: Proxi-support of de template vragen om `label`/`aria-label` toe te voegen aan de velden voor zoeken in de catalogus, paginering en login, en echte `button`-elementen te gebruiken. Dit neemt 60 punten Agent-UX-aftrek weg.
- **Gemiddeld:** robots.txt en de eerste ophaalpoging van agentic_check liepen tegen verbroken verbindingen aan (af en toe). Agents kunnen een mislukte robots.txt behandelen als "alles verboden" of opnieuw proberen. Oplossing: bij de host/Proxi nagaan of rate limiting of de WAF verbindingen verbreekt; legitieme crawlers op een toelatingslijst zetten.
- **Gemiddeld:** het antwoord zet een PHPSESSID-cookie, zelfs op robots.txt, en stuurt `cache-control: no-store` én `public` (tegenstrijdig); de CSP staat alles toe. Weinig impact op agents; aankaarten bij het platform.
- **Laag:** llms.txt is in orde (200, text/plain, 3040 bytes, geldig; llms-full.txt geeft 404, optioneel). De inhoud is Nederlands, met afgekapte beschrijvingen die eindigen op een beletselteken; verschillende catalogusitems hebben geen beschrijving. Btw-nummer, adres en telefoon staan erin. Oplossing: beschrijvingen aanvullen en een link naar levering/retour toevoegen.
- **Laag:** inhoud wordt server-side gerenderd (3091 woorden zonder JavaScript); echte 404's niet bevestigd (testverzoek gaf een verbindingsfout).
- **Kansen (geen fouten):** geen Markdown-versie van pagina's (geen `Vary: Accept`, geen .md), geen WebMCP (6 formulieren, 0 geannoteerd; concept van een W3C Community Group, gecontroleerd op 23-09-2026), geen ai-catalog.json (404, ARD-specificatie), /.well-known api-catalog/oauth/agent-card/ucp geven allemaal 404 en zijn niet van toepassing. Geen JSON-LD op de homepage (gestructureerde data helpt agents die producten lezen; instelling van het platform of een toegevoegd script).
- Geen kritieke bevindingen.
