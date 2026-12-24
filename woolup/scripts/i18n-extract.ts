/**
 * Collects every English text the public site can show and adds the missing ones to messages/<language>.json.
 *   npm run i18n:extract            update the files (existing translations are kept)
 *   npm run i18n:extract -- --check             only report; fails when a switched-on language is incomplete
 *   npm run i18n:extract -- --check --prelaunch the same, but only for the texts the pre-launch site shows
 */
import { globSync, readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";
import { DEFAULT_LOCALE, LOCALES } from "../src/i18n/config";

const lists = new Map<string, ts.Expression>();
let texts = new Set<string>();
let pluralForms = new Set<string>();
let listsInUse = new Set<string>();

const isText = (node: ts.Node | undefined): node is ts.StringLiteralLike => !!node && ts.isStringLiteralLike(node);
/** Rules out status names such as "IN_PRODUCTION" and the drawings of the badge patterns. */
const isWords = (text: string) => /[a-z]/i.test(text) && !/^[A-Z_]{4,}$|^[.x]+$/.test(text);
const LIST_NAME = /^[A-Z][A-Z_]+$/;
/** Properties that hold technical values rather than words. */
const TECHNICAL = new Set(["value", "slug", "hex", "tone", "href", "ground", "yarn", "motif", "image", "key", "code", "pattern"]);

function collectText(node: ts.Expression) {
  if (isText(node)) return void (isWords(node.text) && texts.add(node.text));
  if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) return collectText(node.expression);
  if (ts.isConditionalExpression(node)) return [node.whenTrue, node.whenFalse].forEach(collectText);
  // `known[key] ?? "text"`, but not the comparison in `status === "SENT"`
  if (ts.isBinaryExpression(node)) return node.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken ? undefined : [node.left, node.right].forEach(collectText);
  if (ts.isArrayLiteralExpression(node)) return node.elements.forEach(collectText);
  if (ts.isCallExpression(node) && node.expression.getText() === "msg" && node.arguments[0]) return collectText(node.arguments[0]);
  if (ts.isObjectLiteralExpression(node)) {
    for (const p of node.properties) if (ts.isPropertyAssignment(p) && !TECHNICAL.has(p.name.getText().replace(/"/g, ""))) collectText(p.initializer);
  }
}

/** Names of lists mentioned anywhere in an expression, such as LIST in `t(LIST[status].label)`. */
function noteLists(node: ts.Node) {
  if (ts.isIdentifier(node) && LIST_NAME.test(node.text)) listsInUse.add(node.text);
  ts.forEachChild(node, noteLists);
}

function visit(node: ts.Node) {
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && LIST_NAME.test(node.name.text) && node.initializer) lists.set(node.name.text, node.initializer);
  if (ts.isCallExpression(node)) {
    const [first, second] = node.arguments;
    const name = node.expression.getText();
    if ((name === "t" || name === "msg") && first) {
      collectText(first);
      noteLists(first);
      // LIST.map((item) => t(item.label))
      for (let up: ts.Node = node; up.parent; up = up.parent) {
        if (ts.isCallExpression(up.parent) && ts.isPropertyAccessExpression(up.parent.expression) && up.parent.expression.name.text === "map") noteLists(up.parent.expression.expression);
      }
    }
    if (name === "tn" && second && ts.isObjectLiteralExpression(second)) {
      collectText(second);
      const other = second.properties.find((p) => p.name?.getText() === "other");
      if (other && ts.isPropertyAssignment(other) && isText(other.initializer)) pluralForms.add(other.initializer.text);
    }
  }
  if (ts.isNewExpression(node) && node.expression.getText() === "UserError" && node.arguments?.[0]) collectText(node.arguments[0]);
  // `return { message: "…" }` in a server action
  if (ts.isReturnStatement(node) && node.expression && ts.isObjectLiteralExpression(node.expression)) {
    for (const p of node.expression.properties) if (ts.isPropertyAssignment(p) && p.name.getText() === "message") collectText(p.initializer);
  }
  ts.forEachChild(node, visit);
}

/** `known` are lists that reach `t()` through data from the database, so the code alone doesn't show the link. */
function collect(patterns: string[], known: string[]) {
  texts = new Set();
  pluralForms = new Set();
  listsInUse = new Set(known);
  for (const file of globSync(patterns, { exclude: ["src/generated/**", "src/app/admin/**"] })) {
    visit(ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true));
  }
  for (const name of listsInUse) {
    const list = lists.get(name);
    if (list) collectText(list);
  }
  return { texts, pluralForms };
}

// The administration and the legal pages are English only.
const everything = collect(["src/**/*.{ts,tsx}"], ["SIZES", "DEFAULT_CATEGORIES"]);
/** What a visitor or an administrator logging in can meet before the marketplace opens. */
const prelaunch = collect(
  [
    "src/app/{layout,error,not-found}.tsx", "src/app/(public)/page.tsx", "src/app/(public)/{join,contact}/**/*.{ts,tsx}", "src/app/(public)/(auth)/{login,forgot-password,reset-password}/page.tsx",
    "src/components/{landing,brand,site}/**/*.{ts,tsx}", "src/components/ui/{form,action-button}.tsx", "src/lib/{fields,badges}.ts", "src/server/{preregistration,spam,rate-limit,run-action}.ts",
  ],
  ["DEFAULT_CATEGORIES"],
);

const check = process.argv.includes("--check");
let incomplete = false;
for (const { code, name, enabled } of LOCALES) {
  if (code === DEFAULT_LOCALE) continue;
  const file = `messages/${code}.json`;
  const current = JSON.parse(readFileSync(file, "utf8")) as Record<string, string>;
  // Polish, for example, has separate forms for 2 and for 5 pieces.
  const extra = new Intl.PluralRules(code).resolvedOptions().pluralCategories.filter((rule) => rule !== "one" && rule !== "other");
  const keysOf = (part: typeof everything) =>
    [...part.texts, ...[...part.pluralForms].flatMap((form) => extra.map((rule) => `${form}|${rule}`))].filter(Boolean).sort((a, b) => a.localeCompare(b, "en"));
  const [keys, early] = [keysOf(everything), keysOf(prelaunch)];
  const missing = (list: string[]) => list.filter((key) => !current[key]).length;
  if (enabled && missing(process.argv.includes("--prelaunch") ? early : keys)) incomplete = true;
  console.log(`${name.padEnd(12)} pre-launch ${early.length - missing(early)} of ${early.length}, everything ${keys.length - missing(keys)} of ${keys.length}${enabled ? "" : " (language is off)"}`);
  if (!check) writeFileSync(file, `${JSON.stringify(Object.fromEntries(keys.map((key) => [key, current[key] ?? ""])), null, 2)}\n`);
}
if (check && incomplete) process.exitCode = 1;
