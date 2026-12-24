import type { Tone } from "@/components/ui/layout";
import { msg } from "./errors";

type Label = { label: string; tone: Tone };

export const ORDER_STATUS: Record<string, Label> = {
  AWAITING_PAYMENT: { label: msg("Waiting for payment"), tone: "neutral" },
  NEW: { label: msg("New"), tone: "attention" },
  IN_PRODUCTION: { label: msg("Being made"), tone: "attention" },
  SHIPPED: { label: msg("On its way"), tone: "neutral" },
  COMPLETED: { label: msg("Completed"), tone: "good" },
  CANCELLED: { label: msg("Cancelled"), tone: "bad" },
};

export const PAYOUT_STATUS: Record<string, Label> = {
  NOT_DUE: { label: msg("Not paid yet"), tone: "neutral" },
  ON_HOLD: { label: msg("Held until completed"), tone: "neutral" },
  READY: { label: msg("Ready to pay out"), tone: "attention" },
  PAID: { label: msg("Paid out"), tone: "good" },
  CANCELLED: { label: msg("No payout"), tone: "neutral" },
};

export const PRODUCT_STATUS: Record<string, Label> = {
  DRAFT: { label: msg("Draft"), tone: "neutral" },
  PUBLISHED: { label: msg("For sale"), tone: "good" },
  PAUSED: { label: msg("Paused"), tone: "attention" },
  REMOVED: { label: msg("Removed by woolup"), tone: "bad" },
  ARCHIVED: { label: msg("Deleted"), tone: "neutral" },
};

export const DISPUTE_STATUS: Record<string, Label> = {
  OPEN: { label: msg("Open"), tone: "attention" },
  ESCALATED: { label: msg("With woolup"), tone: "bad" },
  RESOLVED_REFUNDED: { label: msg("Refunded"), tone: "good" },
  RESOLVED_REJECTED: { label: msg("Closed without refund"), tone: "neutral" },
};

export const DISPUTE_REASONS = [
  { value: "NOT_RECEIVED", label: msg("It didn't arrive") },
  { value: "NOT_AS_DESCRIBED", label: msg("It isn't what was described") },
  { value: "DAMAGED", label: msg("It arrived damaged") },
  { value: "WITHDRAWAL", label: msg("I changed my mind (right of withdrawal)") },
  { value: "CHARGEBACK", label: msg("The buyer's bank is taking the payment back") },
  { value: "OTHER", label: msg("Something else") },
];
/** What a buyer can choose from; the others have their own way in. */
export const PROBLEM_REASONS = DISPUTE_REASONS.filter((r) => r.value !== "WITHDRAWAL" && r.value !== "CHARGEBACK");

export const REPORT_REASONS = [
  { value: "NOT_HANDMADE", label: msg("It isn't handmade") },
  { value: "COUNTERFEIT", label: msg("It copies someone else's design or brand") },
  { value: "UNSAFE", label: msg("It could be unsafe") },
  { value: "OFFENSIVE", label: msg("It is offensive") },
  { value: "ILLEGAL", label: msg("It breaks the law") },
  { value: "OTHER", label: msg("Something else") },
];

export const EVENTS: Record<string, string> = {
  PAID: msg("Paid"),
  IN_PRODUCTION: msg("The maker started on it"),
  SHIPPED: msg("Sent"),
  RECEIVED: msg("Received by the buyer"),
  AUTO_COMPLETED: msg("Completed automatically"),
  CANCELLED: msg("Cancelled"),
  REFUNDED: msg("Refunded"),
  PROBLEM_REPORTED: msg("Problem reported"),
  PROBLEM_RESOLVED: msg("Problem settled"),
};

export const REGISTRATION_STATUS: Record<string, Label> = {
  PENDING: { label: "Email not confirmed", tone: "neutral" },
  CONFIRMED: { label: "Confirmed", tone: "good" },
  INVITED: { label: "Invited", tone: "attention" },
  ACTIVATED: { label: "Shop opened", tone: "good" },
};

export const statusProps = (map: Record<string, Label>, key: string): Label => map[key] ?? { label: key, tone: "neutral" };

export const SELLER_STATUS = { ACTIVE: { label: "Active", tone: "good" }, SUSPENDED: { label: "Suspended", tone: "bad" }, CLOSED: { label: "Closed", tone: "neutral" } } as const;
