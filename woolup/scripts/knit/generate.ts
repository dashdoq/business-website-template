/**
 * Renders the site's imagery into public/images.
 *   npm run images:generate                 everything
 *   npm run images:generate -- hero maple   only files whose path contains one of the words
 */
import { fork } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { availableParallelism } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "./render";
import { SCENES } from "./scenes";

const OUT = path.join(process.cwd(), "public", "images");
const job = process.env.KNIT_JOB?.split(",");

if (job) {
  for (const name of job) {
    const scene = SCENES[name]!();
    const file = path.join(OUT, `${name}.webp`);
    await mkdir(path.dirname(file), { recursive: true });
    await (await render(scene)).webp({ quality: 80, effort: 5 }).toFile(file);
  }
} else {
  const words = process.argv.slice(2);
  const names = Object.keys(SCENES).filter((n) => !words.length || words.some((w) => n.includes(w)));
  const workers = Math.min(availableParallelism(), names.length);
  const started = Date.now();
  await Promise.all(
    Array.from({ length: workers }, (_, i) => {
      const share = names.filter((_n, k) => k % workers === i).join(",");
      return new Promise<void>((resolve, reject) => {
        const child = fork(fileURLToPath(import.meta.url), { env: { ...process.env, KNIT_JOB: share }, execArgv: process.execArgv });
        child.on("exit", (code) => (code ? reject(new Error(`Rendering failed: ${share}`)) : resolve()));
      });
    }),
  );
  console.log(`Rendered ${names.length} images in ${((Date.now() - started) / 1000).toFixed(0)} s`);
}
