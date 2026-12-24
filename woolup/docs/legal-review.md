# Legal points to review before launch

**This is a list of questions for professionals, not legal advice.** The application has working mechanisms for many European rules, but nobody with a legal qualification has reviewed the texts or the setup. Have a lawyer for e-commerce and data protection, and a tax adviser, in the country of the company go through it.

Which national rules apply also depends on where the company is based and which countries it targets.

## Before collecting registrations (phase 1)

| Topic | What the site does | What to have reviewed or decided |
| --- | --- | --- |
| Company details | The legal notice shows the `COMPANY_…` settings | Which details your country requires (for example § 5 DDG in Germany) |
| Privacy policy (GDPR) | States purposes, legal bases and retention periods that match the code | The whole text. Are the legal bases right? Is a data protection officer needed? |
| Registration | Separate boxes for the privacy policy and for news, stored with date; email confirmed by link | Wording. Whether the first box should be a consent or only a notice |
| Service providers | None are contracted by the software | Data processing agreements with hosting, Resend and storage. Transfers outside the EEA |
| Record of processing | Not included | Must be written (GDPR article 30) |
| Cookies | Only necessary ones by default. "Recently seen" waits for permission | Whether each one is really exempt from consent in your target countries |
| Name | Not checked | Trademark search for "woolup" in the EU, and domain names |
| Newsletter | Double opt-in, one list of everyone who agreed (Administration, Newsletter) with a personal unsubscribe link per address | National rules on email advertising |

## Before opening the marketplace (phase 2)

### Role of the platform
- The terms say the contract is between buyer and maker, and woolup collects the payment for the maker. Is that enough for a commercial agent exemption under the **Payment Services Directive (PSD2)**, or does the setup with Stripe Connect cover it? This is the most important question, because money passes through the platform's Stripe balance and waits there until delivery.
- **Terms of use, maker terms, withdrawal information**: full review. National courts judge unfair terms differently.
- Maker terms and the **P2B Regulation (EU) 2019/1150**: reasons for restrictions, ranking, notice periods, complaint handling.

### Digital Services Act (EU) 2022/2065
- The site has reporting of listings, reasons for decisions, a contact point and trader details.
- To decide: whether the exemption for **small and micro enterprises** applies. If not, trader traceability (article 30), transparency reports, an internal complaint system and out-of-court settlement need checking against the text.

### Consumer protection
- Makers declare themselves private or trader. The buyer sees it before paying, and it is stored on the order. Review the wording and the guidance: many hobby makers who sell regularly are traders, whatever they call themselves.
- Buying from traders: 14 days to withdraw, two-year guarantee, exception for pieces made to personal specifications. Is a piece **knitted in a chosen size** already personalised? Usually not; the text should be careful about it.
- The **withdrawal button** required by Directive (EU) 2023/2673 since 19 June 2026: orders from traders have a "Withdraw from contract" button with a second confirming step and an email as proof. It stays visible until 30 days after completion. Have the wording checked per language, and whether it should stop after 14 days.
- Order button text ("Order and pay") per language.
- Reviews: the site states that only buyers can review. Check the statement against the Omnibus Directive.

### Product rules
- **General Product Safety Regulation (EU) 2023/988**: marketplaces must register with Safety Gate, name a contact point, cooperate with authorities and act on dangerous products within short deadlines. Listings need the manufacturer's details and warnings. The site asks for safety information for baby items and can remove products, but registering is up to you.
- **Textile labelling Regulation (EU) 1007/2011**: listings require fibres with percentages. Language of the label in each country?
- **Baby clothing**: cords and drawstrings (EN 14682), small parts, flammability. Decide whether you want this category from day one.
- **Packaging** (EPR rules, for example LUCID in Germany and Triman in France): in some countries marketplaces must check that sellers are registered.
- **Extended producer responsibility for textiles** is being introduced across the EU. Check dates and exemptions for micro enterprises.
- Environmental claims by makers ("eco", "sustainable"): Directive (EU) 2024/825, applicable since 27 September 2026.
- Patterns, brands and characters: a process for copyright and trademark complaints.

### Money taken back
- When a buyer wins a chargeback or gets a refund after the maker was paid, the maker's share is taken back from their Stripe account. The maker terms say so. Check whether that is fair in every case, for example when the maker has proof of postage.

### Tax
- **DAC7**: the site collects the details, counts sales per year, leaves out private sellers under the threshold and exports a file. Register with the tax authority, check the export against the official XML format, and set up the yearly copy for makers.
- **VAT**: woolup records prices including any tax and issues **no VAT invoices**. A tax adviser must settle: VAT on the commission, including reverse charge for makers abroad; invoices for the commission; whether the platform is ever a deemed supplier; OSS for traders; margin and small business schemes; and the VAT in the Digital Age changes.
- How long order data must be kept. The site keeps it until you delete it.

### People
- Minimum age is 18 for makers. For buyers?
- **European Accessibility Act**, applicable since June 2025: the pages are tested automatically against WCAG 2.2 AA, which finds only part of the problems. Have it tested by people, and write the accessibility statement. Service providers that are micro enterprises are exempt.
- Data protection impact assessment, and an agreement on roles with Stripe.
- Insurance: liability, cyber.

## Where the texts are

`src/app/(public)/(legal)/`: terms, maker terms, privacy, withdrawal, cookies and legal notice. Commission and periods come from the settings, so text and behaviour stay the same.
