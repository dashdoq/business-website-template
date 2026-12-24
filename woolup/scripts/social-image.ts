/** Draws the picture shown when someone shares a link, and the icon for phone home screens. Run with `npm run images:social`. */
import { readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const data = async (path: string, type: string) => `data:${type};base64,${(await readFile(path)).toString("base64")}`;
const STRAND = "M5 15C6.5 24 9 34 13.5 34S19.5 24 21 18.5C22.5 24 24 34 28.5 34S36.5 22 38 6";
const mark = (height: number, yarn: string, twist: string) =>
  `<svg viewBox="0 0 43 40" height="${height}" fill="none" stroke-linecap="round"><path d="${STRAND}" stroke="${yarn}" stroke-width="8"/><path d="${STRAND}" stroke="${twist}" stroke-opacity=".75" stroke-width="5" stroke-dasharray="1.1 4.4" stroke-linecap="butt"/></svg>`;

const [photo, font] = await Promise.all([data("public/images/hero.webp", "image/webp"), data("src/fonts/brygada-1918-latin-wght-normal.woff2", "font/woff2")]);
const browser = await chromium.launch();
const page = await browser.newPage();

await page.setViewportSize({ width: 1200, height: 630 });
await page.setContent(`<style>
  @font-face { font-family: Brygada; src: url(${font}); font-weight: 400 700 }
  body { margin: 0; height: 630px; background: url(${photo}) center/cover; font-family: Brygada; color: #2c2825 }
  div { position: absolute; left: 60px; top: 125px; width: 520px; box-sizing: border-box; padding: 58px 56px; background: #f9f4ea; outline: 3px dashed #a8492a; outline-offset: -16px }
  p { margin: 0; display: flex; align-items: center; gap: 18px; font-size: 76px; font-weight: 600; letter-spacing: -.03em; line-height: 1 }
  h1 { margin: 34px 0 0; font-size: 58px; font-weight: 400; line-height: 1.08 }
</style><div><p>${mark(76, "#a8492a", "#f9f4ea")}woolup</p><h1>Made by hand.<br>Loved across Europe.</h1></div>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "src/app/opengraph-image.jpg", type: "jpeg", quality: 84 });

await page.setViewportSize({ width: 180, height: 180 });
await page.setContent(`<style>body { margin: 0; height: 180px; display: grid; place-items: center; background: #f9f4ea }</style>${mark(108, "#a8492a", "#f9f4ea")}`);
await page.screenshot({ path: "src/app/apple-icon.png" });
await browser.close();
