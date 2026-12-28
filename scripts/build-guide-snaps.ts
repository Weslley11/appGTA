/**
 * The close-ups in the platinum guide: one picture of our own map per place an entry points to, saved
 * in public/guide-snaps/. The marker is not in the picture; the app draws it on top.
 *
 * Run it after the map's drawing or a guide place changes, with the built site being served:
 *   pnpm build && pnpm preview --port 4180   (in another terminal)
 *   node scripts/build-guide-snaps.ts http://localhost:4180/
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { SECRETS } from "../src/guide/secrets.ts";
import { CLOSE, viewOf, type Point } from "../src/guide/snap.ts";
import { TIPS } from "../src/guide/tips.ts";

const site = process.argv[2] ?? "http://localhost:4180/";
const OUT = "public/guide-snaps";
const WIDTH = 480; // CSS pixels, close to a phone's card, so names keep a readable size
const HEIGHT = WIDTH / CLOSE.aspect;

const read = (f: string) => JSON.parse(readFileSync(`public/data/${f}.json`, "utf8")) as (Point & { id: string })[];
const items = new Map([...read("locations"), ...read("places")].map((it) => [it.id, it]));
const ids = [...new Set([...Object.values(TIPS), ...SECRETS].flatMap((e) => e.pins ?? []).map((p) => p.id))];

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHANNEL });
const context = await browser.newContext({
  viewport: { width: WIDTH, height: HEIGHT },
  deviceScaleFactor: 2,
  serviceWorkers: "block",
});
const encoder = await context.newPage();
const queue = [...ids];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    const page = await context.newPage();
    for (let id = queue.shift(); id; id = queue.shift()) {
      const view = viewOf([items.get(id)!], CLOSE.width, CLOSE.aspect);
      const zoom = Math.log2(WIDTH / view.w);
      await page.goto("about:blank");
      await page.goto(`${site}?embed&kinds=&view=${zoom}/${view.x + view.w / 2}/${view.y + view.h / 2}`);
      await page.locator("#map[data-tiles]").waitFor();
      await page.addStyleTag({
        content: "body * { visibility: hidden } #map canvas { visibility: visible !important }",
      });
      await page.waitForTimeout(800); // names fade in
      const png = (await page.screenshot()).toString("base64");
      const webp = await encoder.evaluate(async (data) => {
        const img = new Image();
        img.src = `data:image/png;base64,${data}`;
        await img.decode();
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        canvas.getContext("2d")!.drawImage(img, 0, 0);
        return canvas.toDataURL("image/webp", 0.85).split(",")[1];
      }, png);
      writeFileSync(`${OUT}/${id}.webp`, Buffer.from(webp, "base64"));
    }
  }),
);
await browser.close();
for (const f of readdirSync(OUT)) if (!ids.includes(f.replace(".webp", ""))) rmSync(`${OUT}/${f}`);
console.log(`${ids.length} close-ups in ${OUT}`);
