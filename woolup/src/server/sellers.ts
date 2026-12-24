import { z } from "zod";
import { UserError, msg } from "@/lib/errors";
import { checkbox, countryField, emailField, intField, mustAccept, optionalText, passwordField, requiredText } from "@/lib/fields";
import { slugify } from "@/lib/slug";
import { createUser } from "./accounts";
import { audit } from "./audit";
import { refreshSellerStanding } from "./badges";
import { decrypt, encrypt } from "./crypto";
import { db, type Tx } from "./db";
import { env } from "@/lib/env";
import { sendEmail } from "./email";
import { INVITE_DAYS, findInvitation } from "./preregistration";

export const shopNameField = requiredText(msg("Give your shop a name."), 50).refine((v) => slugify(v).length >= 3, msg("Use at least 3 letters or numbers."));
const sellerTypeField = z.enum(["PRIVATE", "TRADER"], { error: msg("Choose how you sell.") });

export const openShopSchema = z.object({
  shopName: shopNameField,
  sellerType: sellerTypeField,
  adult: mustAccept(msg("Confirm that you are 18 or older.")),
  terms: mustAccept(msg("Accept the maker terms to open your shop.")),
});
export const activateSchema = openShopSchema.extend({ password: passwordField });

async function freeSlug(name: string, tx: Tx): Promise<string> {
  const base = slugify(name);
  for (let n = 1; n < 100; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (!(await tx.sellerProfile.findUnique({ where: { slug }, select: { id: true } }))) return slug;
  }
  throw new UserError("Choose a slightly different shop name.", undefined, "shopName");
}

type NewShop = { userId: string; shopName: string; country: string; sellerType: "PRIVATE" | "TRADER"; founding: boolean; story?: string | null };

async function createShop(input: NewShop, tx: Tx) {
  const seller = await tx.sellerProfile.create({
    data: {
      userId: input.userId,
      shopName: input.shopName,
      slug: await freeSlug(input.shopName, tx),
      country: input.country,
      story: input.story,
      sellerType: input.sellerType,
      sellerTypeDeclaredAt: new Date(),
      isFounding: input.founding,
    },
  });
  await tx.user.updateMany({ where: { id: input.userId, role: "BUYER" }, data: { role: "SELLER" } });
  return seller;
}

/** Turns an invited pre-registration into an account with a shop, exactly once. */
export async function activateInvitation(token: string, input: z.output<typeof activateSchema>) {
  const invitation = await findInvitation(token);
  if (!invitation) throw new UserError("This invitation has expired or was already used. Contact us for a new one. Invitations work for {days} days.", { days: INVITE_DAYS });
  const result = await db.$transaction(async (tx) => {
    const { count } = await tx.preRegistration.updateMany({
      where: { id: invitation.id, status: "INVITED", inviteTokenHash: invitation.inviteTokenHash },
      data: { status: "ACTIVATED", activatedAt: new Date(), inviteTokenHash: null },
    });
    if (!count) throw new UserError("This invitation was already used. Log in instead.");
    const user = await createUser({ name: invitation.firstName, email: invitation.email, password: input.password, country: invitation.country, locale: invitation.locale, verified: true }, tx);
    await tx.preRegistration.update({ where: { id: invitation.id }, data: { activatedUserId: user.id, marketingConsentAt: null } });
    // From now on this choice lives in the account settings, and moves along if the address changes.
    if (invitation.marketingConsentAt) await tx.user.update({ where: { id: user.id }, data: { marketingConsentAt: invitation.marketingConsentAt } });
    const seller = await createShop({ userId: user.id, shopName: input.shopName, country: invitation.country, sellerType: input.sellerType, founding: true, story: invitation.introduction }, tx);
    return { user, seller };
  });
  await refreshSellerStanding(result.seller.id);
  return result.user;
}

/** For people who already have an account. A confirmed pre-registration still earns the founding badge. */
export async function openShop(user: { id: string; email: string; country: string | null }, input: z.output<typeof openShopSchema>, country: string) {
  if (await db.sellerProfile.findUnique({ where: { userId: user.id } })) throw new UserError("You already have a shop.");
  const seller = await db.$transaction(async (tx) => {
    const { count } = await tx.preRegistration.updateMany({
      where: { email: user.email, status: { in: ["CONFIRMED", "INVITED"] } },
      data: { status: "ACTIVATED", activatedAt: new Date(), activatedUserId: user.id, inviteTokenHash: null },
    });
    return createShop({ userId: user.id, shopName: input.shopName, country, sellerType: input.sellerType, founding: count > 0 }, tx);
  });
  await refreshSellerStanding(seller.id);
  return seller;
}

export const profileSchema = z.object({
  shopName: shopNameField,
  tagline: optionalText(100),
  city: optionalText(80),
  country: countryField,
  story: optionalText(4000),
  experienceYears: z.union([z.literal("").transform(() => null), intField(0, 90, msg("Enter a number of years between 0 and 90."))]),
  avatarKey: optionalText(200),
  coverKey: optionalText(200),
  onVacation: checkbox,
});

/** Image keys come from the browser, so check they belong to this shop. */
export function assertOwnImage(key: string | null, sellerId: string, visibility: "public" | "private" = "public"): void {
  const demo = key?.startsWith("/images/demo/");
  if (key && !demo && !key.startsWith(`${visibility}/${sellerId}/`)) throw new UserError("One of the photos couldn't be used. Upload it again.");
}

export async function updateProfile(sellerId: string, input: z.output<typeof profileSchema>) {
  assertOwnImage(input.avatarKey, sellerId);
  assertOwnImage(input.coverKey, sellerId);
  // The web address stays the same when the name changes, so shared links keep working.
  await db.sellerProfile.update({ where: { id: sellerId }, data: input });
}

export const legalSchema = z
  .object({
    sellerType: sellerTypeField,
    legalName: requiredText(msg("Enter your full legal name or business name."), 150),
    addressLine1: requiredText(msg("Enter a street and house number."), 120),
    addressLine2: optionalText(120),
    postalCode: requiredText(msg("Enter a postal code."), 16),
    city: requiredText(msg("Enter a town or city."), 80),
    country: countryField,
    contactEmail: emailField,
    contactPhone: optionalText(30),
    registrationNumber: optionalText(60),
    vatId: optionalText(20).transform((v) => v?.replace(/[\s.-]/g, "").toUpperCase() ?? null),
    tin: optionalText(40),
    birthDate: optionalText(10),
    selfCertified: checkbox,
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (v.vatId && !/^[A-Z]{2}[A-Z0-9+*]{2,12}$/.test(v.vatId)) issue("vatId", msg("A VAT number starts with two country letters, like NL123456789B01."));
    if (v.birthDate && !isAdultBirthDate(v.birthDate)) issue("birthDate", msg("Enter a valid birth date. You need to be 18 or older."));
    if (v.sellerType === "TRADER") {
      if (!v.contactPhone) issue("contactPhone", msg("Traders must give a phone number."));
      if (!v.registrationNumber) issue("registrationNumber", msg("Enter your business registration number. If your country doesn't issue one, write “none”."));
      if (!v.selfCertified) issue("selfCertified", msg("Traders must confirm that they only offer products that follow EU law."));
    }
  });

export function isAdultBirthDate(value: string, now = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const born = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(born.getTime()) || born.toISOString().slice(0, 10) !== value || born.getUTCFullYear() < 1900) return false;
  return born <= new Date(Date.UTC(now.getUTCFullYear() - 18, now.getUTCMonth(), now.getUTCDate()));
}

export async function updateLegal(sellerId: string, input: z.output<typeof legalSchema>) {
  const { sellerType, tin, birthDate, selfCertified, ...details } = input;
  const existing = await db.sellerLegal.findUnique({ where: { sellerId } });
  const data = {
    ...details,
    // Left empty means "keep what you have": stored values are never sent back to the browser.
    tinEnc: tin ? encrypt(tin) : (existing?.tinEnc ?? null),
    tinCountry: tin ? details.country : (existing?.tinCountry ?? null),
    birthDateEnc: birthDate ? encrypt(birthDate) : (existing?.birthDateEnc ?? null),
    selfCertifiedAt: sellerType === "TRADER" && selfCertified ? (existing?.selfCertifiedAt ?? new Date()) : null,
  };
  await db.$transaction([
    db.sellerLegal.upsert({ where: { sellerId }, create: { sellerId, ...data }, update: data }),
    db.sellerProfile.update({ where: { id: sellerId }, data: { sellerType, sellerTypeDeclaredAt: new Date() } }),
  ]);
}

export const readSecret = (value: string | null | undefined) => (value ? decrypt(value) : null);

export async function requestVerification(sellerId: string, statement: string, evidenceKeys: string[]) {
  evidenceKeys.forEach((key) => assertOwnImage(key, sellerId, "private"));
  const seller = await db.sellerProfile.findUniqueOrThrow({ where: { id: sellerId }, include: { verifications: true } });
  if (seller.verifications.some((v) => v.status === "PENDING")) throw new UserError("Your request is already being reviewed.");
  if (seller.verifications.some((v) => v.status === "APPROVED")) throw new UserError("You are already verified.");
  if (!seller.stripeDetailsSubmitted) throw new UserError("Complete the identity check with our payment provider first. You'll find it under Earnings.");
  if (evidenceKeys.length < 2) throw new UserError("Add at least two photos of work in progress.");
  await db.verificationRequest.create({ data: { sellerId, statement, evidenceKeys } });
  await sendEmail(env().SUPPORT_EMAIL, {
    locale: "en",
    subject: `Verification request: ${seller.shopName}`,
    heading: "A maker asked to be verified",
    paragraphs: [`${seller.shopName} sent evidence for review.`],
    button: { label: "Review it", url: `${env().APP_URL}/admin/verification` },
  });
}

/** The identity half comes from Stripe, so approval is refused until Stripe has done its part. */
export async function decideVerification(id: string, approve: boolean, note: string | null, actorId: string) {
  const request = await db.verificationRequest.findUniqueOrThrow({ where: { id }, include: { seller: { include: { user: true } } } });
  if (approve && !request.seller.stripeDetailsSubmitted) throw new UserError("Stripe hasn't received this maker's identity details yet, so the request can't be approved.");
  const { count } = await db.verificationRequest.updateMany({
    where: { id, status: "PENDING" },
    data: { status: approve ? "APPROVED" : "REJECTED", decisionNote: note, decidedAt: new Date() },
  });
  if (!count) throw new UserError("Someone already decided on this request.");
  await refreshSellerStanding(request.sellerId);
  await audit({ actorId, action: approve ? "verification.approved" : "verification.rejected", target: ["seller", request.sellerId], details: { note } });
  await sendEmail(request.seller.user.email, {
    locale: "en",
    subject: approve ? "You're a Verified Maker" : "About your verification request",
    heading: approve ? "The Verified Maker badge is yours" : "We couldn't verify your shop yet",
    paragraphs: [
      approve ? "We reviewed your photos and our payment provider confirmed your identity. The badge now shows on your shop and your pieces." : "We looked at your request but need something more before we can approve it. You're welcome to send a new one.",
      ...(note ? [note] : []),
    ],
    button: { label: "Go to my badges", url: `${env().APP_URL}/dashboard/badges` },
  });
}
