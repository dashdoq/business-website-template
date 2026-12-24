import type { BadgeType } from "@/generated/prisma/enums";
import { msg } from "./errors";

export type BadgeRules = { topRatedMinReviews: number; topRatedMinAverage: number; experiencedMinSales: number };

type BadgeInfo = {
  name: string;
  /** Tooltip: what the badge says, and what it does not say. */
  meaning: string;
  rule: string;
  /** Knitting chart, one character per stitch. */
  chart: string[];
  ground: string;
  yarn: string;
};

/** Display order: the most informative badge first. */
export const BADGE_ORDER: BadgeType[] = [
  "VERIFIED_MAKER", "TOP_RATED_MAKER", "EXPERIENCED_MAKER", "FOUNDING_MAKER", "WOOLUP_MAKER",
];

export const BADGES: Record<BadgeType, BadgeInfo> = {
  WOOLUP_MAKER: {
    name: msg("Woolup Maker"),
    meaning: msg("Has a shop on woolup and accepted our maker terms. This badge does not mean we checked their identity."),
    rule: msg("Given to every maker when they open a shop."),
    chart: [
      ".........",
      "x...x...x",
      "xx.xxx.xx",
      ".xxx.xxx.",
      "..x...x..",
      ".........",
      "x.x.x.x.x",
      ".x.x.x.x.",
      ".........",
    ],
    ground: "#EADBC2",
    yarn: "#A8492A",
  },
  FOUNDING_MAKER: {
    name: msg("Founding Maker"),
    meaning: msg("Joined woolup before it opened. It recognises early support and is not an identity check."),
    rule: msg("For makers who confirmed their registration before launch and then opened a shop."),
    chart: [
      "x..x.x..x",
      ".xx.x.xx.",
      ".xxx.xxx.",
      "x..xxx..x",
      ".x.xxx.x.",
      "x..xxx..x",
      ".xxx.xxx.",
      ".xx.x.xx.",
      "x..x.x..x",
    ],
    ground: "#A8492A",
    yarn: "#F6E9D3",
  },
  VERIFIED_MAKER: {
    name: msg("Verified Maker"),
    meaning: msg("Our payment provider confirmed this maker's identity, and our team reviewed evidence that they knit their own work."),
    rule: msg("Complete the payment provider's identity check, then send photos of your work in progress for review."),
    chart: [
      ".........",
      "........x",
      ".......xx",
      "......xx.",
      "x....xx..",
      "xx..xx...",
      ".xxxx....",
      "..xx.....",
      ".........",
    ],
    ground: "#47533D",
    yarn: "#EFE6D2",
  },
  TOP_RATED_MAKER: {
    name: msg("Top Rated Maker"),
    meaning: msg("Buyers consistently leave this maker excellent reviews. Only people who bought a piece can review it."),
    rule: msg("At least {reviews} reviews with an average of {average} or higher. The badge is removed if the average drops."),
    chart: [
      ".........",
      ".xx...xx.",
      "xxxx.xxxx",
      "xxxxxxxxx",
      "xxxxxxxxx",
      ".xxxxxxx.",
      "..xxxxx..",
      "...xxx...",
      "....x....",
    ],
    ground: "#D9AE5C",
    yarn: "#6E2C17",
  },
  EXPERIENCED_MAKER: {
    name: msg("Experienced Maker"),
    meaning: msg("Has completed many orders on woolup."),
    rule: msg("At least {sales} completed orders."),
    chart: [
      "....x....",
      "...x.x...",
      "..x.x.x..",
      ".x.xxx.x.",
      "x.xxxxx.x",
      ".x.xxx.x.",
      "..x.x.x..",
      "...x.x...",
      "....x....",
    ],
    ground: "#2C2825",
    yarn: "#DCCBAF",
  },
};

export const ruleVars = (rules: BadgeRules) => ({
  reviews: rules.topRatedMinReviews,
  average: rules.topRatedMinAverage,
  sales: rules.experiencedMinSales,
});

export const sortBadges = (types: BadgeType[]) => BADGE_ORDER.filter((b) => types.includes(b));
