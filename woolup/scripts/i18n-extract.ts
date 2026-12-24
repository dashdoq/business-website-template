/**
 * Collects every English text the public site can show and adds the missing ones to messages/<language>.json.
 *   npm run i18n:extract            update the files (existing translations are kept)
 *   npm run i18n:extract -- --check only report; fails when a switched-on language is incomplete
 */
import { globSync, readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";
import { DEFAULT_LOCALE, LOCALES } from "../src/i18n/config";

const texts = new Set<string>();
const pluralForms = new Set<string>();
const lists = new Map<string, ts.Expression>();
const listsInUse = new Set<string>();
/** Lists that reach `t()` through data from the database, so the code alone doesn't show the link. */
for (const name of ["SIZES", "DEFAULT_CATEGORIES"]) listsInUse.add(name);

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

// The administration and the legal pages are English only.
for (const file of globSync("src/**/*.{ts,tsx}", { exclude: ["src/generated/**", "src/app/admin/**"] })) {
  visit(ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true));
}
for (const name of listsInUse) {
  const list = lists.get(name);
  if (list) collectText(list);
}

const check = process.argv.includes("--check");
let incomplete = false;
for (const { code, name, enabled } of LOCALES) {
  if (code === DEFAULT_LOCALE) continue;
  const file = `messages/${code}.json`;
  const current = JSON.parse(readFileSync(file, "utf8")) as Record<string, string>;
  // Polish, for example, has separate forms for 2 and for 5 pieces.
  const extra = new Intl.PluralRules(code).resolvedOptions().pluralCategories.filter((rule) => rule !== "one" && rule !== "other");
  const keys = [...texts, ...[...pluralForms].flatMap((form) => extra.map((rule) => `${form}|${rule}`))].filter(Boolean).sort((a, b) => a.localeCompare(b, "en"));
  const missing = keys.filter((key) => !current[key]).length;
  if (enabled && missing) incomplete = true;
  console.log(`${name.padEnd(12)} ${keys.length - missing} of ${keys.length} texts translated${enabled ? "" : " (language is off)"}`);
  if (!check) writeFileSync(file, `${JSON.stringify(Object.fromEntries(keys.map((key) => [key, current[key] ?? ""])), null, 2)}\n`);
}
if (check && incomplete) process.exitCode = 1;
