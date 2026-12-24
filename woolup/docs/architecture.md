# How woolup is built

Next.js (App Router) with TypeScript, Tailwind CSS, PostgreSQL through Prisma, Auth.js, Stripe Connect, any S3-compatible storage and Resend. One application, one database, no queue.

## Structure

```
prisma/            schema, migrations, categories (seed), example content (demo)
messages/          translations, one file per language
scripts/           administrator, translations, illustrations
src/proxy.ts       first gate: launch phase, security headers, language
src/app/
  (public)/        landing page, registration, legal pages, login
    (market)/      shop, product, maker, cart, checkout (closed before launch)
    account/       the buyer's area
  dashboard/       the maker's area
  admin/           the administration
  api/             uploads, webhook, maintenance, health, data export
src/components/    building blocks; ui/ knows nothing about knitting
src/server/        all rules and all access to data
src/lib/           small shared helpers without side effects
tests/             unit, integration (real database) and browser tests
```

Pages read through `src/server`. Changes go through server actions that all use `runAction` and `parseForm`: check the input with zod, check who is asking, do the work, return something the form can show.

## The launch gate

The gate closes by default. `src/server/launch-paths.ts` lists what is open before launch; a page added later stays private until someone adds it there. There are two locks: the proxy turns visitors away, and marketplace pages and actions check again with `requireMarketplace` and `assertMarketplaceOpen`. Administrators always get through, so they can look around before opening.

## Selling the last one

A piece is reserved when the buyer goes to pay: `UPDATE … SET quantity = quantity - n WHERE quantity >= n`. The database decides, so of many simultaneous buyers only one gets the last piece. The reservation ends after 31 minutes without payment. If a payment does arrive later, the buyer gets the piece if it is still there, and otherwise the money back.

## Money

- Amounts are whole cents. Percentages are basis points (1000 = 10%).
- One `Order` for the buyer, one `SellerOrder` per maker. Commission, price, seller type and delivery are copied onto the order, so later changes don't rewrite history.
- The commission applies to the pieces and the delivery, as the maker terms say.
- woolup receives the payment. When an order completes (buyer confirms, or automatically after the period set in the administration), the maker's share is transferred. Money stays put while a dispute is open.
- Refunds reduce the commission in proportion. If the maker was already paid, their part is taken back.
- Every movement is a `Transaction`. Anything that moves money for an order holds a lock and uses an idempotency key, so a double click or repeated webhook pays once.

## People and safety

- Passwords use scrypt. Changing one ends all other sessions. Login, registration, uploads, messages and more are rate limited in the database.
- Roles are `BUYER`, `SELLER`, `ADMIN`. Every action checks the role and the ownership of the record. Administrative actions are written to an activity log.
- Uploaded photos are decoded and saved again as WebP without metadata such as GPS positions. Verification photos are private.
- Tax numbers and birth dates are encrypted (AES-256-GCM).
- The content security policy allows only scripts from the site itself.
- **Badges:** the Verified Maker badge needs both a completed identity check by Stripe and photos approved by an administrator. Registration alone never gives it, and the text on the other badges says that they are no identity check.
- Reviews need a completed order. Nobody can edit them, and administrators can only hide one for a stated reason.

## Languages

The English text is the key: `t("Add to cart")`. A missing translation shows English. To add a language:

1. `npm run i18n:extract` adds missing texts to `messages/<language>.json`, still empty, and shows how much is translated: for the pre-launch site and for everything.
2. Translate the file and let a native speaker check it. Keep `{placeholders}`.
3. Set `enabled: true` for the language in `src/i18n/config.ts`.

The language then has its own addresses (`/nl/shop`), appears in the footer and is linked with `hreflang`. Dutch, French, German, Spanish, Italian and Polish have a draft translation of everything the pre-launch site shows, emails included, so a language can go live before the marketplace does. The drafts were written by an AI and are switched off until a native speaker has read them. `npm run i18n:extract -- --check --prelaunch` fails if a switched-on language still misses a pre-launch text. For another language, add it to `config.ts` and `catalogues.ts`. The administration is in English. The legal pages are too, and need a lawyer's translation per country. What makers write is shown in their own words.

## Design

The colours, type sizes and textures are in `src/app/globals.css`. The recurring idea is the sewn-in label: cream patch, dashed stitching, set on knitting. Badges are knitting charts drawn as stitches (`src/lib/badges.ts`), and the numbers of the three steps are knitted too.
