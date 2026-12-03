// Text interference check (Amir, 2026-10-02: "always make sure that the texts don't have any interfere").
//   node text_overlap.cjs <reel>/public [step seconds, default 0.25] [min overlap px, default 300]
// Loads the built page in headless Chrome, seeks the timeline every `step` seconds and, for every VISIBLE piece of text, takes the tight box of the text itself. It reports every pair of different
// texts whose boxes overlap, with the first and last time and the size of the overlap, and every text that leaves the 1080 x 1920 frame. A pair that is meant to overlap (a number on its own ring, a
// word behind his head) shows up too: read the list, fix what is an accident. Exit code 1 when anything is found.
const base = "C:/Users/Amir/AppData/Local/Microsoft/WinGet/Packages/";
const nm = "C:/Users/Amir/AppData/Roaming/npm/node_modules/hyperframes/node_modules/";
let pp;
for (const n of ["puppeteer-core", "puppeteer"]) { try { pp = require(nm + n); break; } catch (e) {} }
if (!pp) { console.log("puppeteer not found next to hyperframes"); process.exit(2); }
const dir = process.argv[2].replace(/\\/g, "/");
const step = parseFloat(process.argv[3] || "0.25");
const minArea = parseFloat(process.argv[4] || "300");
(async () => {
  const b = await pp.launch({ executablePath: "C:/Users/Amir/.cache/puppeteer/chrome-headless-shell/win64-149.0.7827.22/chrome-headless-shell-win64/chrome-headless-shell.exe", headless: "shell", args: ["--allow-file-access-from-files", "--disable-gpu"] });
  const pg = await b.newPage();
  await pg.setViewport({ width: 1080, height: 1920 });
  await pg.goto("file:///" + dir + "/index.html");
  await new Promise((r) => setTimeout(r, 2000));
  const total = await pg.evaluate(() => { const k = Object.keys(window.__timelines)[0]; return window.__timelines[k].duration(); });
  const pairs = new Map(), outside = new Map();
  for (let t = 0.1; t < total - 0.05; t += step) {
    const boxes = await pg.evaluate((t) => {
      const k = Object.keys(window.__timelines)[0];
      window.__timelines[k].seek(t);
      const closed = (cp) => /circle\(\s*0(px|%)/.test(cp) || /inset\([^)]*100%[^)]*\)/.test(cp) || /inset\(0px 1080px/.test(cp);
      const open = (e) => { const cs = getComputedStyle(e); if (cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.5) return false; const cp = cs.clipPath; if (cp === "none") return true; if (closed(cp)) return false; const m = cp.match(/circle\(\s*([\d.]+)%/); if (m) return parseFloat(m[1]) >= 60; return /inset\(0px( 0px){0,3}\)/.test(cp); };
      const coverOpen = [...document.querySelectorAll(".k-full")].some(open);
      const out = [];
      const walker = document.createTreeWalker(document.getElementById("stage"), NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        const txt = n.textContent.trim();
        if (!txt) continue;
        const el = n.parentElement;
        if (!el || el.closest("svg") || el.closest("script,style") || el.closest(".k-rcol")) continue; // odometer digit columns: their windows are added below
        let op = 1, hidden = false;
        for (let e = el; e && e.id !== "stage"; e = e.parentElement) {
          const cs = getComputedStyle(e);
          if (cs.visibility === "hidden" || cs.display === "none") { hidden = true; break; }
          if (cs.clipPath !== "none" && closed(cs.clipPath)) { hidden = true; break; }
          op *= parseFloat(cs.opacity);
        }
        if (hidden || op < 0.35) continue;
        const insideCard = !!el.closest(".k-full");
        const isCaption = !!el.closest(".k-capw");
        if (coverOpen && !insideCard && !isCaption) continue; // covered by a full-screen card
        const r = document.createRange();
        r.selectNodeContents(n);
        const q = r.getBoundingClientRect();
        let L = q.left, T = q.top, R = q.right, B = q.bottom, gone = false;
        for (let e = el; e && e.id !== "stage"; e = e.parentElement) {
          const cs = getComputedStyle(e);
          if (cs.overflow === "hidden") { const w = e.getBoundingClientRect(); L = Math.max(L, w.left); T = Math.max(T, w.top); R = Math.min(R, w.right); B = Math.min(B, w.bottom); }
        }
        if (R - L < 4 || B - T < 4) gone = true;
        if (gone) continue;
        const cls = (el.className && el.className.toString().split(" ")[0]) || el.tagName;
        const fs = parseFloat(getComputedStyle(el).fontSize) || 0;
        const sh = (B - T) * (fs >= 300 ? 0.28 : 0.12); // the text range box is taller than the ink (a giant glyph has a lot of empty box): shrink it
        out.push({ cls, txt: txt.slice(0, 14), l: L, t: T + sh, r: R, b: B - sh });
      }
      // an odometer reel is one box (its window), counted only when it is visible and not covered
      document.querySelectorAll(".k-reel").forEach((rl) => {
        let hidden = false, op = 1;
        for (let e = rl; e && e.id !== "stage"; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none" || (cs.clipPath !== "none" && closed(cs.clipPath))) { hidden = true; break; } op *= parseFloat(cs.opacity); }
        if (hidden || op < 0.35) return;
        if (coverOpen && !rl.closest(".k-full")) return;
        const q = rl.getBoundingClientRect();
        if (q.width > 4) out.push({ cls: "digits", txt: "reel", l: q.left, t: q.top + q.height * 0.12, r: q.right, b: q.bottom - q.height * 0.12 });
      });
      return out;
    }, t);
    for (let i = 0; i < boxes.length; i++) {
      const a = boxes[i];
      if (a.l < -2 || a.r > 1082 || a.t < -2 || a.b > 1922) {
        const key = a.cls + "|" + a.txt;
        const o = outside.get(key) || { t0: t, t1: t, n: 0 };
        o.t1 = t; o.n++; outside.set(key, o);
      }
      for (let j = i + 1; j < boxes.length; j++) {
        const c = boxes[j];
        const w = Math.min(a.r, c.r) - Math.max(a.l, c.l), h = Math.min(a.b, c.b) - Math.max(a.t, c.t);
        if (w > 0 && h > 0 && w * h >= minArea) {
          const key = a.cls + " '" + a.txt + "'  x  " + c.cls + " '" + c.txt + "'";
          const o = pairs.get(key) || { t0: t, t1: t, area: 0, n: 0 };
          o.t1 = t; o.n++; o.area = Math.max(o.area, Math.round(w * h)); pairs.set(key, o);
        }
      }
    }
  }
  for (const m of [pairs, outside]) for (const [k, v] of [...m.entries()]) if (v.n < 2) m.delete(k); // one sample = a wipe or a drop-in passing through
  console.log("text_overlap: " + total.toFixed(1) + " s sampled every " + step + " s");
  [...pairs.entries()].sort((x, y) => x[1].t0 - y[1].t0).forEach(([k, v]) => console.log("  OVERLAP " + v.t0.toFixed(2) + "-" + v.t1.toFixed(2) + " s  (" + v.area + " px2)  " + k));
  [...outside.entries()].forEach(([k, v]) => console.log("  OUTSIDE FRAME " + v.t0.toFixed(2) + "-" + v.t1.toFixed(2) + " s  " + k));
  console.log(pairs.size + outside.size === 0 ? "RESULT: PASS no text touches another text" : "RESULT: " + (pairs.size + outside.size) + " finding(s): read each, fix the accidents");
  await b.close();
  process.exit(pairs.size + outside.size ? 1 : 0);
})();
