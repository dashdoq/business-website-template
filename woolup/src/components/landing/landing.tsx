import { Plus } from "lucide-react";
import Image from "next/image";
import { BadgePatch, Motif } from "@/components/brand/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { countryOptions } from "@/lib/countries";
import { env } from "@/lib/env";
import { createFormToken, requestNonce } from "@/server/spam";
import { faqs } from "./faqs";
import { Blanket } from "./blanket";
import { RegistrationForm } from "./registration-form";

/** The numbers are knitted too. */
const DIGITS = [
  [".......", "...x...", "..xx...", "...x...", "...x...", "...x...", "..xxx..", "......."],
  [".......", "..xxx..", ".x...x.", "....x..", "...x...", "..x....", ".xxxxx.", "......."],
  [".......", ".xxxx..", ".....x.", "..xxx..", ".....x.", ".....x.", ".xxxx..", "......."],
];

export async function Landing() {
  const { t, locale } = await getT();
  const questions = faqs(t);

  const steps = [
    { title: t("Tell us what you knit"), text: t("Register with your first name, your country and the things you like to make. It takes about two minutes and costs nothing.") },
    { title: t("Set up your shop"), text: t("Before we open, you get a personal invitation. Add your story, your photos and your prices. The forms are written for people who knit, not for people who build websites.") },
    { title: t("Sell and send"), text: t("When someone buys a piece you pack it, send it and mark it as sent. The payment is collected for you and paid out to your bank account.") },
  ];

  const benefits = [
    { title: t("You set the price"), text: t("You know how many evenings went into it. You decide what it costs, how many you make and which countries you send to.") },
    { title: t("You pay only when you sell"), text: t("Registering and listing are free. woolup keeps a commission on each sale, and you see the exact percentage before you open your shop.") },
    { title: t("Your name is on it"), text: t("Your shop shows your face, your town and your story next to every piece. People buy from you, not from a warehouse.") },
    { title: t("Payments are taken care of"), text: t("Buyers pay through a regulated payment provider. You never handle card details or chase a transfer.") },
    { title: t("Made to order is welcome"), text: t("Sell what is finished, or offer to knit it in someone's size and colour with the time you need.") },
    { title: t("Clear for hobby and trade"), text: t("Knit for pleasure or run a registered business. We ask which one you are, show it honestly to buyers and explain what each means.") },
  ];

  const examples = [
    { src: "yoke-sweater", alt: t("Cream sweater with a terracotta and green patterned yoke"), caption: t("Sweaters that take a winter"), className: "col-span-2 md:col-span-5 md:row-span-2" },
    { src: "star-mittens", alt: t("Pair of mittens with a star pattern"), caption: t("Mittens in pairs"), className: "md:col-span-4" },
    { src: "baby-hat", alt: t("Small sage green baby hat with a pompom"), caption: t("Tiny hats"), className: "md:col-span-3" },
    { src: "house-socks", alt: t("Grey house socks with ochre heels"), caption: t("Socks with proper heels"), className: "md:col-span-3" },
    { src: "tulip-blanket", alt: t("Folded blankets with a tulip pattern"), caption: t("Blankets to hand down"), className: "md:col-span-4" },
  ];

  return (
    <>
      {/* The headline is a woven label, sewn onto the cloth. */}
      <section className="relative">
        <div className="relative h-[52svh] min-h-80 overflow-hidden md:h-[min(86svh,60rem)]">
          <Image src="/images/hero.webp" alt={t("A cream sweater with a patterned yoke lies on linen beside balls of terracotta, green and ochre yarn")} fill preload sizes="100vw" quality={85} className="object-cover object-[62%_30%] md:object-[50%_35%]" />
        </div>
        <Container className="relative z-10 -mt-28 md:absolute md:inset-x-0 md:bottom-0 md:mt-0 md:translate-y-20">
          <div className="sewn-label max-w-[46rem] rounded-sm bg-ivory px-7 pt-11 pb-10 sm:px-12 md:px-16 md:pt-16 md:pb-14">
            <h1 className="text-display">{t("Your knitting deserves to be discovered.")}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed md:text-xl">
              {t("Join a growing community of European makers and turn your handmade creations into something more.")}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <ButtonLink href="/#join" size="lg">
                {t("Join as a founding maker")}
              </ButtonLink>
              <ButtonLink href="/#how-it-works" variant="quiet" size="lg">
                {t("Discover how it works")}
              </ButtonLink>
            </div>
          </div>
        </Container>
      </section>

      <Container className="grid gap-x-16 gap-y-8 pt-24 pb-24 md:grid-cols-12 md:pt-48 md:pb-32">
        <h2 className="text-title md:col-span-7">
          {t("woolup is a marketplace for one thing only: knitwear made by hand, by people in the European Union.")}
        </h2>
        <div className="space-y-4 md:col-span-5 md:self-end md:pb-1.5">
          <p>{t("Somewhere in Tartu, Porto or Ghent, someone is finishing a sweater nobody will see. It took weeks, it's better than anything in the shops, and it will end up in a drawer because there is no good place to sell it.")}</p>
          <p>{t("We're building that place. No factory goods, no resellers. We open once enough makers have joined to fill it with work worth finding, and that is why we're starting with you.")}</p>
        </div>
      </Container>

      <section id="how-it-works" className="bg-cream">
        <Container className="grid gap-12 py-20 md:grid-cols-12 md:py-28">
          <div className="md:col-span-5">
            <Image src="/images/making.webp" alt={t("Sage green knitting on wooden needles with two balls of yarn")} width={1400} height={1500} sizes="(min-width: 768px) 40vw, 100vw" className="w-full rounded-xs md:sticky md:top-28" />
          </div>
          <div className="md:col-span-6 md:col-start-7">
            <h2 className="text-title">{t("How selling works")}</h2>
            <ol className="mt-12 space-y-14">
              {steps.map((step, i) => (
                <li key={step.title} className="flex gap-6 sm:gap-8">
                  <Motif chart={DIGITS[i]!} ground="#f0e6d5" yarn="#a8492a" className="h-20 w-auto shrink-0 sm:h-24" />
                  <div>
                    <h3 className="text-heading">{step.title}</h3>
                    <p className="mt-2 text-muted">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      <section id="why-join">
        <Container className="py-20 md:py-32">
          <h2 className="max-w-3xl text-title">{t("Your hobby can pay for the yarn, and more")}</h2>
          <dl className="mt-14 grid gap-x-16 md:grid-cols-2">
            {benefits.map((b) => (
              <div key={b.title} className="border-t border-charcoal/25 py-7">
                <dt className="font-serif text-heading font-medium">{b.title}</dt>
                <dd className="mt-2 max-w-md text-muted">{b.text}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      <section aria-labelledby="examples-title">
        <Container className="pb-24 md:pb-32">
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-3">
            <h2 id="examples-title" className="max-w-xl text-title">
              {t("The kind of thing we mean")}
            </h2>
            <p className="max-w-sm text-muted">{t("These are illustrations of the work we hope to show. The real shop windows will be yours.")}</p>
          </div>
          <ul className="mt-12 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-12 md:gap-x-7">
            {examples.map((e) => (
              <li key={e.src} className={`${e.className} flex flex-col`}>
                <div className="relative aspect-4/5 flex-1 overflow-hidden rounded-xs md:aspect-auto md:min-h-88">
                  <Image src={`/images/demo/${e.src}.webp`} alt={e.alt} fill sizes="(min-width: 768px) 40vw, 50vw" className="object-cover" />
                </div>
                <p className="mt-3 font-serif text-xl">{e.caption}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="relative overflow-hidden bg-terracotta">
        <Image src="/images/texture-colourwork.webp" alt="" fill sizes="100vw" className="object-cover" />
        <Container className="relative py-16 md:py-28">
          <div className="stitched grid items-center gap-10 rounded-sm bg-ivory p-8 shadow-[0_24px_60px_-20px_#0009] after:text-beige after:opacity-100 sm:p-12 md:ml-auto md:max-w-4xl md:grid-cols-[auto_1fr] md:gap-14 md:p-16">
            <BadgePatch type="FOUNDING_MAKER" className="w-52 -rotate-3" />
            <div>
              <h2 className="text-title">{t("The Founding Maker badge")}</h2>
              <p className="mt-5">{t("Everyone who confirms their registration before we open, and then opens a shop, gets this patch sewn onto their profile and their pieces. It stays there, and nobody can earn it after launch.")}</p>
              <p className="mt-4 text-muted">{t("It says you were here first. It is not an identity check; makers who complete one get a separate badge.")}</p>
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="europe-title">
        <Container className="py-20 md:py-32">
          <div className="grid gap-x-16 gap-y-5 md:grid-cols-12">
            <h2 id="europe-title" className="text-title md:col-span-7">
              {t("Twenty-seven squares, one blanket")}
            </h2>
            <p className="self-end text-muted md:col-span-5">
              {t("There is a square for every country in the European Union. Pick yours to start your registration.")}
            </p>
          </div>
          <Blanket countries={countryOptions(locale)} />
        </Container>
      </section>

      <section id="faq" className="bg-cream">
        <Container className="grid gap-x-16 gap-y-10 py-20 md:grid-cols-12 md:py-28">
          <h2 className="text-title md:col-span-4">{t("Questions makers ask us")}</h2>
          <div className="md:col-span-8">
            {questions.map((q) => (
              <details key={q.question} className="group border-t border-charcoal/25 last:border-b">
                <summary className="flex list-none items-baseline justify-between gap-6 py-5 font-serif text-[1.35rem] leading-snug [&::-webkit-details-marker]:hidden">
                  {q.question}
                  <Plus className="size-5 shrink-0 translate-y-0.5 transition-transform group-open:rotate-45" strokeWidth={1.6} aria-hidden />
                </summary>
                <p className="max-w-2xl pb-7 text-muted">{q.answer}</p>
              </details>
            ))}
          </div>
        </Container>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: questions.map((q) => ({ "@type": "Question", name: q.question, acceptedAnswer: { "@type": "Answer", text: q.answer } })),
            }).replace(/</g, "\\u003c"),
          }}
        />
      </section>

      <section id="join">
        <Container className="grid gap-x-16 gap-y-12 pt-20 pb-6 md:grid-cols-12 md:pt-32">
          <div className="md:col-span-5">
            <h2 className="text-title">{t("Save your place as a founding maker")}</h2>
            <p className="mt-5 max-w-md">{t("Registering is free and commits you to nothing. We'll email you a link to confirm, and then an invitation when it's time to set up your shop.")}</p>
            <p className="mt-4 max-w-md text-muted">{t("You need to be 18 or older and live in the European Union. You can remove your details at any time.")}</p>
          </div>
          <div className="md:col-span-7">
            <RegistrationForm countries={countryOptions(locale)} formToken={createFormToken()} turnstileKey={env().TURNSTILE_SITE_KEY} nonce={await requestNonce()} />
          </div>
        </Container>
      </section>
    </>
  );
}
