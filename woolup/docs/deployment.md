# Putting woolup online

You can go online with the landing page first and add the rest later. It is the same application, so nothing has to be moved.

## What you need

| | Pre-launch | Marketplace |
| --- | --- | --- |
| A server with Docker, or a Node.js 22 host | yes | yes |
| PostgreSQL 15+ | yes | yes |
| A domain with HTTPS | yes | yes |
| Resend account with a verified domain | yes | yes |
| Company details and a reviewed privacy policy | yes | yes |
| Something that calls the maintenance address | yes | yes |
| S3-compatible storage, preferably in the EU | | yes |
| Stripe account with Connect | | yes |
| Everything in [legal-review.md](legal-review.md) | first part | yes |

## Option A: one server with Docker

```bash
cp .env.example .env    # fill it in, see below
docker compose up -d --build
docker compose run --rm tools npm run admin:create
```

This starts the database, applies migrations, serves the site on `127.0.0.1:3000` and calls the maintenance address every five minutes. Put a web server with HTTPS in front. With [Caddy](https://caddyserver.com) that is:

```
woolup.example {
    reverse_proxy 127.0.0.1:3000 {
        header_up X-Forwarded-For {remote_host}
    }
}
```

To update: `git pull && docker compose up -d --build`.

## Option B: a Node.js host with a managed database

1. Build command: `npm ci && npm run build`
2. Release command, before each new version starts: `npm run db:deploy && npm run db:seed`
3. Start command: `npm start`
4. Create a scheduled job that runs every five to ten minutes:
   `curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" https://your-domain/api/cron/maintenance`
5. Run `npm run admin:create` once.

The host must keep `S3_BUCKET` set if its disk is not permanent, otherwise photos disappear with each update. Pages, uploads and actions need a normal Node.js server; a static host is not enough.

## Settings that matter in production

- `APP_URL`: the public address with `https://`. Links in emails use it.
- `AUTH_SECRET`, `DATA_ENCRYPTION_KEY`, `CRON_SECRET`: a different random value each. **Back up `DATA_ENCRYPTION_KEY` somewhere safe**: without it, stored tax numbers can't be read anymore.
- `POSTGRES_PASSWORD`: choose your own before the first start. It is used inside a web address, so use only letters and digits.
- `TRUST_PROXY="true"`: only when a proxy you control sets `X-Forwarded-For`, as in the Caddy example. Without it, all visitors share one rate limit. With it but without a proxy, visitors can dodge the limits.
- `COMPANY_…` and `SUPPORT_EMAIL`: shown on the legal notice and in the terms.
- `ALLOW_SIMULATED_PAYMENTS`: leave it at `false`. With `true`, anyone can "pay" without paying.

The overview page of the administration warns about missing settings.

## Phase 1: open the registration

Leave `LAUNCH_MODE` empty. A new installation starts in pre-launch: only the landing page, the registration, the legal pages and the login are public.

Check before you announce it:

- [ ] Register with your own address. The confirmation email arrives, not in the spam folder.
- [ ] `/shop` leads back to the landing page.
- [ ] The legal notice and the privacy policy show your real details.
- [ ] `https://your-domain/api/health` answers `ok`.
- [ ] The database is backed up daily, and you have restored a backup once.

You find the registrations under **Admin > Maker registrations**, with CSV export.

## Phase 2: prepare the marketplace

**1. Storage.** Create a private bucket. The site serves the photos itself, so the bucket needs no public access. Fill in the `S3_` settings.

**2. Stripe.** In the Stripe dashboard, activate Connect and complete the platform profile. woolup creates Express accounts and uses separate charges and transfers: the buyer pays woolup once, also for pieces from several makers, and each maker receives their share after delivery. Your platform must be allowed to use this for makers in all countries you serve; ask Stripe before launch, because cross-border transfers have conditions.

Add **two webhooks**, both pointing to `https://your-domain/api/stripe/webhook`:

| Listen to | Events |
| --- | --- |
| Your account | `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.dispute.created`, `charge.dispute.closed` |
| Connected accounts | `account.updated` |

Put both signing secrets in `STRIPE_WEBHOOK_SECRET`, separated by a comma. On your own computer use the Stripe CLI: `stripe listen --forward-to localhost:3000/api/stripe/webhook --forward-connect-to localhost:3000/api/stripe/webhook`.

**3. Try everything with test keys** on a separate installation: connect a maker, buy two pieces from two makers, ship, confirm, refund. Use Stripe's test cards.

**4. Commission.** Set it under **Admin > Commission**. It applies to new orders only.

**5. Let the makers in first.** Under **Admin > Launch controls** switch on access for invited makers, then invite them from the registration list. They can fill their shops while the public still sees the landing page.

**6. Open.** Switch to live Stripe keys and live webhook secrets, then choose **Open the marketplace**. You can go back to pre-launch the same way.

Before opening, make sure there is no example content: `npm run db:demo:clear`. The site shows a banner as long as there is.

## Running it

- **Backups**: the database, and the bucket (or the `files` volume). The encryption key separately.
- **Several servers**: possible. Sessions and rate limits don't live in memory. A change of the launch phase reaches every server within five seconds.
- **Monitoring**: watch `/api/health`, and the answer of the maintenance call. `errors` should be 0; details are in the log.
- **Chargebacks**: when a buyer's bank takes a payment back, the order gets a problem report, the maker's payout waits and `SUPPORT_EMAIL` gets a message. Answer it in the Stripe dashboard before the deadline. The bank's decision is booked by itself. Stripe's dispute fee is yours.
- **Payments that look stuck**: compare **Admin > Orders and payouts** with the Stripe dashboard. Stripe repeats failed webhooks for days and every event can safely arrive twice.
