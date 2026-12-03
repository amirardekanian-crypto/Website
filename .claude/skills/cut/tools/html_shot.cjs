// Screenshot of a local HTML page in headless Chrome (the same Chrome the renders use), after its fonts have loaded.
//   node html_shot.cjs <page.html> <out.png> [width 1080] [height 1920] [full page: 1|0, default 1] [scale, default 1] [extra wait ms, default 600]
// Used for font sheets and design sheets (2026-10-02). Local files only: pass an absolute path.
const nm = "C:/Users/Amir/AppData/Roaming/npm/node_modules/hyperframes/node_modules/";
let pp;
for (const n of ["puppeteer-core", "puppeteer"]) { try { pp = require(nm + n); break; } catch (e) {} }
if (!pp) { console.log("puppeteer not found next to hyperframes"); process.exit(2); }
const [, , page, out, w = "1080", h = "1920", full = "1", scale = "1", wait = "600"] = process.argv;
(async () => {
  const b = await pp.launch({ executablePath: "C:/Users/Amir/.cache/puppeteer/chrome-headless-shell/win64-149.0.7827.22/chrome-headless-shell-win64/chrome-headless-shell.exe", headless: "shell", args: ["--allow-file-access-from-files", "--disable-gpu"] });
  const pg = await b.newPage();
  await pg.setViewport({ width: +w, height: +h, deviceScaleFactor: +scale });
  await pg.goto("file:///" + page.replace(/\\/g, "/").replace(/^\/+/, ""), { waitUntil: "load" });
  await pg.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, +wait));
  const missing = await pg.evaluate(() => [...document.fonts].filter((f) => f.status !== "loaded").map((f) => f.family + " " + f.weight + " [" + f.status + "]"));
  if (missing.length) console.log("fonts not loaded: " + missing.join(", "));
  await pg.screenshot({ path: out, fullPage: full === "1" });
  await b.close();
  console.log("saved " + out);
})();
