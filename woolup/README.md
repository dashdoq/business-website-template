# woolup

**Made by hand. Loved across Europe.**

A marketplace for hand-knitted sweaters, mittens, blankets and other knitwear, for makers and buyers in the 27 countries of the European Union.

The site has two phases, switched in **Admin > Launch controls**:

1. **Pre-launch.** A landing page where makers register as Founding Makers. Everything else is closed to the public.
2. **Marketplace.** Shops, listings, search, checkout, orders, messages, reviews, payouts and moderation.

## Start it on your computer

You need Node.js 22 or newer and PostgreSQL 15 or newer (or Docker, for the database only).

```bash
npm install
cp .env.example .env
# Fill in AUTH_SECRET and DATA_ENCRYPTION_KEY, each with the output of: openssl rand -base64 32

docker compose up -d db     # or use your own PostgreSQL and change DATABASE_URL
npm run db:deploy           # create the tables
npm run db:seed             # add the categories
npm run admin:create        # create your administrator account
npm run dev                 # http://localhost:3000
```

You now see the landing page. Log in at `/login` with your administrator account to open the administration.

To see the marketplace with something in it:

```bash
npm run db:demo             # 6 example makers, 18 pieces, orders and reviews
```

Then choose **Admin > Launch controls > Open the marketplace**, or set `LAUNCH_MODE="live"` in `.env`. The example accounts are `buyer@demo.woolup.test` and `liis@demo.woolup.test` (a maker), password `knit-one-purl-two`. A banner says that the content is an example. `npm run db:demo:clear` removes exactly these records and nothing else. The command refuses to run in production.

## Working without outside accounts

Everything runs without credentials during development:

| Service | Without credentials | To switch on |
| --- | --- | --- |
| Email (Resend) | Every email becomes an HTML file in `.data/outbox`. Open it in a browser to follow its links. | `RESEND_API_KEY`, `EMAIL_FROM` |
| Payments (Stripe Connect) | A payment simulator, marked as such on every page that uses it. Never available in production unless you set `ALLOW_SIMULATED_PAYMENTS`. | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` |
| Photos (S3) | Files in `.data/uploads` | `S3_BUCKET` and the other `S3_` settings |
| Spam check (Cloudflare Turnstile) | A hidden field, a minimum time to fill in the form and rate limits still apply. | `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` |

Use Stripe **test mode** keys (`sk_test_…`) until the day you open. All settings are explained in [`.env.example`](.env.example).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build and server |
| `npm run typecheck` | Check the types |
| `npm test` | Unit and integration tests |
| `npm run e2e` | Browser tests: the whole journey from registration to refund, then accessibility and phone layout of every page |
| `npm run check` | Types, tests and build together |
| `npm run db:migrate` | Create a migration after changing `prisma/schema.prisma` |
| `npm run db:deploy` | Apply migrations |
| `npm run db:seed` | Add missing categories. Safe to repeat. |
| `npm run db:demo`, `npm run db:demo:clear` | Add or remove the example content |
| `npm run admin:create` | Create an administrator or give an existing account a new password |
| `npm run i18n:extract` | Add new texts to the translation files and show how far each language is |
| `npm run images:generate`, `npm run images:social` | Draw the knitted illustrations and the picture for shared links |

### Tests

The tests empty their databases before every run, so they need their own, with names ending in `_test` and `_e2e`:

```bash
createdb -O woolup woolup_test
createdb -O woolup woolup_e2e
npx playwright install chromium   # once, for the browser tests
```

The defaults assume user and password `woolup` on localhost. Otherwise set `TEST_DATABASE_URL` and `E2E_DATABASE_URL`.

## More

- [Putting it online](docs/deployment.md): pre-launch only, the full marketplace, Stripe, email, backups
- [How it is built](docs/architecture.md): structure, launch gate, money, security, translations
- [**Legal points to review before launch**](docs/legal-review.md): read this before collecting registrations

## Images

The knitted pictures are drawn stitch by stitch by `scripts/knit`. They are illustrations, belong to the project and are described on the site as illustrations.

To use real photographs, which will make the site warmer still:

- **Landing page:** replace `public/images/hero.webp` (2000 × 1500, subject on the right, because the text covers the lower left) and `public/images/making.webp` (1400 × 1500), and adapt the `alt` texts in `src/components/landing/landing.tsx`.
- **Marketplace homepage:** upload a picture under **Admin > Homepage**.
- **Shared links:** run `npm run images:social` afterwards.

Only use pictures you have the rights to. If people can be recognised, you need their permission too.
 The fonts are Brygada 1918 and Schibsted Grotesk, both under the SIL Open Font License (see `src/fonts`).
