// Drives the built drawDB app in headless Chrome. It makes a diagram the documented way
// (Editor > PostgreSQL > Continue > DBML > upload a .dbml file > Import), then measures the
// relationship lines drawn on the canvas (an SVG) and the app's own File > Export as > SVG.
//
// The diagram has every kind of relationship drawDB knows, and a nullable foreign key:
//   profiles.user_id - users.id      one-to-one,  FK not null
//   orders.user_id > users.id        many-to-one, FK not null
//   orders.coupon_id > coupons.id    many-to-one, FK nullable
//   users.id < invoices.user_id      one-to-many, FK not null
//
//   node crowsfoot.mjs shown      View > "Crow's foot notation" draws each relationship end in
//                                 crow's foot notation, measured from the drawn geometry: three
//                                 prongs fanning out to the table = many, a bar across the line =
//                                 one, a circle on the line = optional (zero), two bars = exactly
//                                 one; no 1/n labels. Kept after a reload, and in the SVG export.
//                                 Turning it off again draws exactly as stock.            (proof)
//   node crowsfoot.mjs unchanged  with the setting at its default, the relationships and the SVG
//                                 export equal checks/stock-relationships.json            (guard)
//   node crowsfoot.mjs record     prints that stock baseline (run it on untouched v1.9.0)
//
// Needs the app built into $MODJOLT_BUILD/app (the build command does that) and Google Chrome
// or Chromium (set CHROME to its path if it is somewhere unusual).
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const mode = process.argv[2];
if (!["shown", "unchanged", "record"].includes(mode)) {
  console.error("usage: node crowsfoot.mjs shown|unchanged|record");
  process.exit(2);
}
const ROOT = path.join(process.env.MODJOLT_BUILD || process.env.APEX_BUILD || "", "app");
if (!fs.existsSync(path.join(ROOT, "index.html"))) {
  console.error(`no built app at ${ROOT} (run the build first)`);
  process.exit(2);
}
const CHECKS = process.env.MODJOLT_CHECKS || process.env.APEX_CHECKS || path.dirname(new URL(import.meta.url).pathname);

const findChrome = () => {
  const candidates = [
    process.env.CHROME,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  const found = candidates.find((c) => fs.existsSync(c));
  if (!found) {
    console.error("no Chrome/Chromium found; set CHROME");
    process.exit(2);
  }
  return found;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let done = false;
const fail = (msg) => {
  console.error(`FAIL: ${msg}`);
  cleanup();
  process.exit(1);
};

// ---- a tiny static server for the build (single-page app: unknown paths get index.html) ----
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".gif": "image/gif", ".woff2": "font/woff2",
  ".woff": "font/woff", ".ttf": "font/ttf", ".ico": "image/x-icon", ".txt": "text/plain",
  ".xml": "application/xml", ".webmanifest": "application/manifest+json", ".wasm": "application/wasm",
};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  let file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT)) {
    res.writeHead(404);
    return res.end();
  }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    if (path.extname(p)) {
      res.writeHead(404);
      return res.end();
    }
    file = path.join(ROOT, "index.html");
  }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

// ---- headless Chrome over the DevTools protocol ----------------------------------------
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "drawdb-chrome-"));
const downloads = fs.mkdtempSync(path.join(os.tmpdir(), "drawdb-dl-"));
const work = fs.mkdtempSync(path.join(os.tmpdir(), "drawdb-work-"));
const chrome = spawn(
  findChrome(),
  [
    // --no-sandbox: the check already runs inside the operating-system sandbox, and Chrome
    // cannot start its own sandbox nested inside that one
    "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter",
    "--disable-breakpad", "--no-first-run", "--no-default-browser-check",
    "--disable-extensions", "--disable-background-networking", "--disable-sync",
    "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1400,900",
    "--lang=en-US", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"] },
);
let chromeErr = "";
chrome.stderr.on("data", (d) => (chromeErr += d));
function cleanup() {
  done = true;
  try { chrome.kill("SIGKILL"); } catch {}
  try { server.close(); } catch {}
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  try { fs.rmSync(downloads, { recursive: true, force: true }); } catch {}
  try { fs.rmSync(work, { recursive: true, force: true }); } catch {}
}
process.on("exit", cleanup);
process.on("unhandledRejection", (e) => fail(String(e?.stack || e)));
process.on("uncaughtException", (e) => fail(String(e?.stack || e)));
setTimeout(() => fail("timed out"), 280_000);
chrome.on("exit", (code, sig) => {
  if (!done) fail(`Chrome stopped (${code ?? sig}): ${chromeErr.slice(-800)}`);
});

let port;
for (let i = 0; i < 300 && !port; i++) {
  const f = path.join(profile, "DevToolsActivePort");
  if (fs.existsSync(f)) port = fs.readFileSync(f, "utf8").split("\n")[0].trim() || undefined;
  if (!port) await sleep(100);
}
if (!port) fail(`Chrome did not start: ${chromeErr.slice(-500)}`);
const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = targets.find((t) => t.type === "page");

const connect = async (url) => {
  const ws = new WebSocket(url);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let nextId = 1;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    }
  };
  return (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`no answer from Chrome to ${method}`));
      }, 30_000);
      pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); },
      });
      ws.send(JSON.stringify({ id, method, params }));
    });
};
const browser = await connect(version.webSocketDebuggerUrl);
const send = await connect(page.webSocketDebuggerUrl);

const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const waitFor = async (expr, what, ms = 60_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if (await evaluate(expr)) return; } catch {}
    await sleep(250);
  }
  fail(`waited ${ms / 1000}s for ${what}`);
};
const move = async (x, y) => {
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await sleep(100);
};
const click = async (x, y) => {
  await move(x, y);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await sleep(300);
};
const clickEl = async (elExpr, what) => {
  const box = await evaluate(`(() => { const el = (${elExpr}); if (!el) return null;
    el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  if (!box) fail(`could not find ${what}`);
  await click(box.x, box.y);
};
const key = async (k, code, keyCode, extra = {}) => {
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: keyCode, ...extra });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: keyCode, modifiers: extra.modifiers || 0 });
  await sleep(200);
};
// a visible button (or menu item) whose own text is exactly `text`
const byText = (text, sel = "button") =>
  `[...document.querySelectorAll(${JSON.stringify(sel)})].find((el) => el.textContent.trim() === ${JSON.stringify(text)} && el.getClientRects().length)`;

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setBypassServiceWorker", { bypass: true });
await send("Emulation.setDeviceMetricsOverride", { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setFocusEmulationEnabled", { enabled: true });
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
await browser("Browser.grantPermissions", { origin, permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"] });
await browser("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: downloads });


const screenshot = async (file) => {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(file, Buffer.from(data, "base64"));
};
const centre = async (elExpr, what) => {
  const box = await evaluate(`(() => { const el = (${elExpr}); if (!el) return null;
    const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  if (!box) fail(`could not find ${what}`);
  return box;
};
const hover = async (elExpr, what) => {
  const b = await centre(elExpr, what);
  await move(b.x, b.y);
  await sleep(500);
};
// a top menu (File, View, ...) and the visible items of an open menu, by their text
const topMenu = (label) =>
  `[...document.querySelectorAll('[aria-haspopup="true"]')].find((el) => el.textContent.trim() === ${JSON.stringify(label)} && el.getClientRects().length && el.getBoundingClientRect().y < 80)`;
const menuItem = (label) =>
  `[...document.querySelectorAll(".semi-dropdown-item")].find((el) => el.textContent.trim() === ${JSON.stringify(label)} && el.getClientRects().length)`;
const openMenu = async (label) => {
  await move(700, 300);
  await sleep(400);
  await hover(topMenu(label), `the ${label} menu`);
  await waitFor(`[...document.querySelectorAll(".semi-dropdown-item")].some((el) => el.getClientRects().length)`, `the ${label} menu to open`, 10_000);
};
const closeMenus = async () => {
  await move(700, 450);
  await sleep(300);
  await key("Escape", "Escape", 27);
  await waitFor(`![...document.querySelectorAll(".semi-dropdown-item")].some((el) => el.getClientRects().length)`, "the menus to close", 10_000);
};

// ---- the test diagram -------------------------------------------------------------------
const DBML = `Table users {
  id integer [pk]
  email varchar [not null]
}

Table profiles {
  id integer [pk]
  user_id integer [not null, unique]
}

Table orders {
  id integer [pk]
  user_id integer [not null]
  coupon_id integer
}

Table coupons {
  id integer [pk]
  code varchar
}

Table invoices {
  id integer [pk]
  user_id integer [not null]
}

Ref: profiles.user_id - users.id
Ref: orders.user_id > users.id
Ref: orders.coupon_id > coupons.id
Ref: users.id < invoices.user_id
`;
// the crow's foot each relationship end must show (keyed "<this table>><other table>")
const EXPECTED = {
  "profiles>users": "zero or one", // one-to-one: a user need not have a profile
  "users>profiles": "exactly one", // profiles.user_id is NOT NULL
  "orders>users": "zero or many", // a user can have no orders
  "users>orders": "exactly one", // orders.user_id is NOT NULL
  "orders>coupons": "zero or many",
  "coupons>orders": "zero or one", // orders.coupon_id is nullable
  "invoices>users": "zero or many", // one-to-many, written the other way round
  "users>invoices": "exactly one",
};

// Editor > PostgreSQL > Continue > DBML > Create > upload the file > Import
const importDiagram = async () => {
  await send("Page.navigate", { url: `${origin}/editor` });
  await waitFor(`!!(${byText("PostgreSQL", '[role="dialog"] button')})`, "the choose-a-database dialog");
  await sleep(500);
  await clickEl(byText("PostgreSQL", '[role="dialog"] button'), "PostgreSQL");
  await clickEl(byText("Continue", '[role="dialog"] button'), "Continue");
  await waitFor(`!!(${byText("DBML", '[role="dialog"] *')})`, "the create-new-diagram dialog", 15_000);
  await clickEl(byText("DBML", '[role="dialog"] *'), "the DBML option");
  await clickEl(byText("Create", '[role="dialog"] button'), "Create");
  await waitFor(`!!document.querySelector('[role="dialog"] input[type=file]')`, "the upload box", 15_000);
  const file = path.join(work, "shop.dbml");
  fs.writeFileSync(file, DBML);
  const { result } = await send("Runtime.evaluate", { expression: `document.querySelector('[role="dialog"] input[type=file]')` });
  await send("DOM.enable");
  await send("DOM.setFileInputFiles", { files: [file], objectId: result.objectId });
  await waitFor(`!!(${byText("Import", '[role="dialog"] button')}) && !(${byText("Import", '[role="dialog"] button')}).disabled`, "an enabled Import button", 15_000);
  await clickEl(byText("Import", '[role="dialog"] button'), "Import");
  await waitFor(`!document.querySelector('[role="dialog"]') && document.querySelectorAll("path.relationship-path").length === 4`, "the imported diagram with 4 relationships");
  await move(700, 450);
  await sleep(2000);
};

// ---- what the canvas shows --------------------------------------------------------------
// Each relationship: the tables at its two ends, and what is drawn at each end, measured from
// the geometry of the lines and circles in the relationship's group near that end.
const measure = () => evaluate(`(() => {
  const tables = [...document.querySelectorAll("foreignObject")].map((fo) => {
    const b = fo.getBBox();
    return { name: (fo.firstElementChild?.innerText || "").trim().split("\\n")[0].trim(), x: b.x, y: b.y, w: b.width, h: b.height };
  }).filter((t) => t.name);
  const tableAt = (p) => tables.filter((t) => p.x >= t.x - 2 && p.x <= t.x + t.w + 2 && p.y >= t.y && p.y <= t.y + t.h)
    .sort((a, b) => Math.min(Math.abs(p.x - a.x), Math.abs(p.x - a.x - a.w)) - Math.min(Math.abs(p.x - b.x), Math.abs(p.x - b.x - b.w)))[0];
  const num = (el, a) => parseFloat(el.getAttribute(a) || "0");
  const shown = (el) => {
    const cs = getComputedStyle(el);
    return el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
      cs.stroke !== "none" && cs.stroke !== "transparent" && parseFloat(cs.strokeWidth) > 0;
  };
  return [...document.querySelectorAll("path.relationship-path")].map((p) => {
    const g = p.parentElement;
    const L = p.getTotalLength();
    const ends = [p.getPointAtLength(0), p.getPointAtLength(L)];
    const marks = [...g.querySelectorAll("line, circle, polyline, polygon")];
    const transformed = marks.some((m) => { let e = m; while (e && e !== g) { if (e.getAttribute("transform")) return true; e = e.parentElement; } return false; });
    const texts = [...g.querySelectorAll("text")].map((t) => t.textContent.trim()).filter(Boolean);
    const out = ends.map((E) => {
      const t = tableAt(E);
      if (!t) return { table: null };
      const u = E.x < t.x + t.w / 2 ? -1 : 1; // the line leaves the table to the left or the right
      // along = distance from the table edge out along the line, across = offset from the line
      const loc = (x, y) => ({ along: (x - E.x) * u, across: y - E.y });
      const prongs = [], bars = [], circles = [], other = [];
      for (const m of marks) {
        if (m.tagName === "line") {
          const a = loc(num(m, "x1"), num(m, "y1")), b = loc(num(m, "x2"), num(m, "y2"));
          const near = [a, b].every((q) => q.along >= -1.5 && q.along <= 34 && Math.abs(q.across) <= 14);
          if (!near) continue;
          if (!shown(m)) { other.push("hidden line"); continue; }
          if (Math.abs(a.along - b.along) < 1 && a.across * b.across < 0 && Math.abs(a.across - b.across) >= 10 && a.along >= 2) bars.push(+a.along.toFixed(1));
          else {
            // a prong: from a point on the line out to the table edge, off the line
            const [onLine, atEdge] = Math.abs(a.across) < 1 ? [a, b] : [b, a];
            if (Math.abs(onLine.across) < 1 && onLine.along >= 8 && atEdge.along <= 2 && Math.abs(atEdge.across) >= 5)
              prongs.push({ from: +onLine.along.toFixed(1), side: Math.sign(atEdge.across) });
            else if (Math.abs(a.across) < 1 && Math.abs(b.across) < 1) continue; // a piece along the line itself
            else other.push("line " + JSON.stringify([a, b]));
          }
        } else if (m.tagName === "circle") {
          const c = loc(num(m, "cx"), num(m, "cy")), r = num(m, "r");
          if (c.along < -1 || c.along > 40 || Math.abs(c.across) > 14) continue;
          if (!shown(m)) { other.push("hidden circle"); continue; }
          if (Math.abs(c.across) < 1 && r >= 3 && r <= 8 && c.along - r >= 2) circles.push({ at: +c.along.toFixed(1), r });
          else other.push("circle " + JSON.stringify({ c, r }));
        } else other.push(m.tagName);
      }
      const many = prongs.some((q) => q.side > 0) && prongs.some((q) => q.side < 0) &&
        new Set(prongs.map((q) => q.from)).size === 1;
      let kind = "none";
      if (many && circles.length === 1 && bars.length === 0) kind = "zero or many";
      else if (many && circles.length === 0 && bars.length === 1) kind = "one or many";
      else if (!prongs.length && circles.length === 0 && bars.length === 2) kind = "exactly one";
      else if (!prongs.length && circles.length === 1 && bars.length === 1) kind = "zero or one";
      else if (prongs.length || bars.length || circles.length || other.length) kind = "unclear";
      // the optional circle sits further out than the bar or the prongs (the symbol nearest the
      // table gives the maximum, the next one the minimum)
      const order = circles.length && (bars.length || prongs.length)
        ? circles[0].at > Math.max(...bars, ...prongs.map((q) => q.from)) : true;
      return { table: t.name, u, kind, order, prongs, bars, circles, other };
    });
    return { ends: out, texts, transformed };
  });
})()`);

// the drawn relationships in a stable form: every element's tag and attributes, with the
// random ids taken out (for the comparison with stock)
const relationshipMarkup = () => evaluate(`(() => {
  const norm = (s) => s.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "ID").replace(/\\b[0-9A-Za-z_-]{21}\\b/g, "ID");
  return [...document.querySelectorAll("path.relationship-path")].map((p) => norm(p.parentElement.outerHTML)).sort();
})()`);

// File > Export as > SVG, then the dialog's Export button; returns the downloaded file
const exportSvg = async () => {
  for (const f of fs.readdirSync(downloads)) fs.rmSync(path.join(downloads, f), { force: true });
  await openMenu("File");
  await hover(menuItem("Export as"), "File > Export as");
  await waitFor(`!!(${menuItem("SVG")})`, "the Export as submenu", 10_000);
  await clickEl(menuItem("SVG"), "Export as > SVG");
  await waitFor(`!!(${byText("Export", '[role="dialog"] button')}) && !(${byText("Export", '[role="dialog"] button')}).disabled`, "the export dialog", 30_000);
  await clickEl(byText("Export", '[role="dialog"] button'), "Export");
  const end = Date.now() + 60_000;
  let svg;
  while (Date.now() < end && !svg) {
    const f = fs.readdirSync(downloads).find((x) => x.endsWith(".svg"));
    if (f) {
      const s = fs.readFileSync(path.join(downloads, f), "utf8");
      if (s.includes("</svg>")) svg = s;
    }
    if (!svg) await sleep(250);
  }
  if (!svg) fail("File > Export as > SVG did not produce a file");
  // the dialog stays open after Export; close it the way a user would
  if (await evaluate(`!!document.querySelector('[role="dialog"]')`)) await clickEl(byText("Cancel", '[role="dialog"] button'), "Cancel");
  await waitFor(`!document.querySelector('[role="dialog"]')`, "the export dialog to close", 10_000);
  await move(700, 450);
  await sleep(500);
  return svg;
};
// the relationship groups inside an exported SVG (html-to-image clones the canvas markup), read
// back with the browser's own XML parser, in the same stable form as on the canvas
const exportedRelationships = (svg) => evaluate(`(() => {
  const doc = new DOMParser().parseFromString(${JSON.stringify(svg)}, "image/svg+xml");
  if (doc.querySelector("parsererror")) return { error: doc.querySelector("parsererror").textContent.slice(0, 300) };
  const norm = (s) => s.replace(/ xmlns="[^"]*"/g, "").replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "ID").replace(/\\b[0-9A-Za-z_-]{21}\\b/g, "ID");
  const groups = [...doc.querySelectorAll("path")].filter((p) => (p.getAttribute("class") || "").split(" ").includes("relationship-path")).map((p) => p.parentNode);
  return {
    count: groups.length,
    lines: groups.reduce((n, g) => n + g.querySelectorAll("line").length, 0),
    circles: groups.reduce((n, g) => n + g.querySelectorAll("circle").length, 0),
    markup: groups.map((g) => norm(g.outerHTML).replace(/ style="[^"]*"/g, "")).sort(),
  };
})()`);
const svgSize = (svg) => {
  const m = svg.match(/<svg[^>]*\swidth="([\d.]+)"[^>]*\sheight="([\d.]+)"/);
  return m ? { width: Math.round(+m[1]), height: Math.round(+m[2]) } : null;
};

// View > Crow's foot notation (a toggle like View > Show cardinality)
const NOTATION = "Crow's foot notation";
const notationState = async () => {
  await openMenu("View");
  const st = await evaluate(`(() => { const el = ${menuItem(NOTATION)}; if (!el) return null;
    return el.querySelector(".bi-toggle-on") ? "on" : el.querySelector(".bi-toggle-off") ? "off" : "?"; })()`);
  await closeMenus();
  return st;
};
const toggleNotation = async () => {
  await openMenu("View");
  const has = await evaluate(`!!(${menuItem(NOTATION)})`);
  if (!has) {
    const items = await evaluate(`[...document.querySelectorAll(".semi-dropdown-item")].filter((el) => el.getClientRects().length).map((el) => el.textContent.trim())`);
    fail(`there is no "${NOTATION}" setting in the View menu (it has: ${items.join(", ")})`);
  }
  await clickEl(menuItem(NOTATION), `View > ${NOTATION}`);
  await sleep(300);
  await closeMenus();
  await move(700, 450);
  await sleep(1000);
};

const baselineFile = path.join(CHECKS, "stock-relationships.json");
const loadBaseline = () => {
  if (!fs.existsSync(baselineFile)) fail(`no stock baseline at ${baselineFile}`);
  return JSON.parse(fs.readFileSync(baselineFile, "utf8"));
};
const firstDifference = (a, b, where = "") => {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return `${where || "value"}: ${JSON.stringify(a)?.slice(0, 400)} instead of ${JSON.stringify(b)?.slice(0, 400)}`;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const d = firstDifference(a[k], b[k], `${where}${where ? "." : ""}${k}`);
    if (d) return d;
  }
  return null;
};
const stockState = async () => {
  const svg = await exportSvg();
  return { relationships: await relationshipMarkup(), svg: { size: svgSize(svg), ...(await exportedRelationships(svg)) } };
};

if (mode === "shown") {
  await importDiagram();
  const before = await measure();
  if (before.length !== 4) fail(`expected 4 relationships on the canvas, found ${before.length}`);

  await toggleNotation();

  const checkCanvas = async (label) => {
    const rels = await measure();
    if (rels.length !== 4) fail(`${label}: expected 4 relationships, found ${rels.length}`);
    const seen = new Set();
    for (const r of rels) {
      if (r.transformed) fail(`${label}: marks are drawn inside a transform (not measurable)`);
      const [a, b] = r.ends;
      if (!a.table || !b.table) fail(`${label}: a relationship end is not at a table: ${JSON.stringify(r)}`);
      for (const [end, other] of [[a, b], [b, a]]) {
        const key = `${end.table}>${other.table}`;
        const want = EXPECTED[key];
        if (!want) fail(`${label}: unexpected relationship end ${key}`);
        seen.add(key);
        if (end.kind !== want)
          fail(`${label}: the ${end.table} end of ${a.table}–${b.table} shows ${end.kind === "none" ? "no crow's foot marks" : `"${end.kind}"`}, expected "${want}" (${JSON.stringify({ prongs: end.prongs, bars: end.bars, circles: end.circles, other: end.other })})`);
        if (!end.order) fail(`${label}: the ${end.table} end of ${a.table}–${b.table} has its circle nearer the table than the bar/prongs`);
        if (end.other.length) fail(`${label}: unexpected marks at the ${end.table} end of ${a.table}–${b.table}: ${end.other.join("; ")}`);
      }
      const labels = r.texts.filter((t) => /^(1|n|N|\*|m)$/.test(t));
      if (labels.length) fail(`${label}: the ${a.table}–${b.table} relationship still shows cardinality labels ${JSON.stringify(labels)}`);
    }
    if (seen.size !== Object.keys(EXPECTED).length) fail(`${label}: not every relationship end was found: ${[...seen].join(", ")}`);
    console.log(`${label}: all 8 relationship ends show the right crow's foot (${Object.entries(EXPECTED).map(([k, v]) => `${k.split(">")[0]} end of ${k.split(">").join("–")}: ${v}`).join("; ")})`);
  };
  await checkCanvas("canvas");
  await screenshot(path.join(work, "on.png"));

  // the app's own SVG export carries the marks too
  const svg = await exportSvg();
  const ex = await exportedRelationships(svg);
  const drawn = await evaluate(`[...document.querySelectorAll("path.relationship-path")].reduce((n, p) => n + p.parentElement.querySelectorAll("line").length, 0)`);
  const drawnC = await evaluate(`[...document.querySelectorAll("path.relationship-path")].reduce((n, p) => n + p.parentElement.querySelectorAll("circle").length, 0)`);
  if (ex.count !== 4 || ex.lines !== drawn || ex.circles !== drawnC)
    fail(`the SVG export does not carry the crow's foot marks: ${JSON.stringify({ count: ex.count, lines: ex.lines, circles: ex.circles, error: ex.error })} for ${drawn} lines and ${drawnC} circles drawn`);
  console.log(`export: the SVG export has the 4 relationships with their ${drawn} mark lines and ${drawnC} circles`);

  // the setting is kept after a reload, like drawDB's other settings
  const url = await evaluate(`location.href`);
  await send("Page.navigate", { url });
  await waitFor(`document.querySelectorAll("path.relationship-path").length === 4`, "the diagram after a reload");
  await move(700, 450);
  await sleep(2500);
  const st = await notationState();
  if (st !== "on") fail(`after a reload the View > ${NOTATION} toggle is ${st}, not on`);
  await checkCanvas("after reload");

  // turning it off gives exactly the stock drawing
  await toggleNotation();
  const st2 = await notationState();
  if (st2 !== "off") fail(`after turning it off the toggle shows ${st2}`);
  const base = loadBaseline();
  const d = firstDifference(await relationshipMarkup(), base.relationships);
  if (d) fail(`with crow's foot turned off again, the relationships are drawn differently from stock v1.9.0: ${d}`);
  console.log("off again: the relationships are drawn exactly as stock (markup of all 4 relationships)");
  console.log("OK: crow's foot notation is drawn at every relationship end, survives a reload, is in the SVG export, and turns off cleanly");
  cleanup();
  process.exit(0);
}

if (mode === "unchanged" || mode === "record") {
  await importDiagram();
  const st = await notationState();
  if (st === "on") fail(`View > ${NOTATION} is on by default`);
  const now = await stockState();
  if (mode === "record") {
    console.log(JSON.stringify(now, null, 1));
    cleanup();
    process.exit(0);
  }
  const base = loadBaseline();
  const d = firstDifference(now, base);
  if (d) fail(`with the default settings, the relationships are drawn differently from stock v1.9.0: ${d}`);
  console.log(`OK: by default the 4 relationships (1/n labels) and the SVG export are exactly as stock v1.9.0`);
  cleanup();
  process.exit(0);
}

fail(`unknown mode ${mode}`);
