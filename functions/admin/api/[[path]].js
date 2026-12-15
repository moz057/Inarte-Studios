/* ==========================================================================
   INARTE STUDIOS · ADMIN API (Cloudflare Pages Function)
   Runs only for /admin/api/*. The public pages never call it, so it adds
   nothing to what shoppers download.

   GET  /admin/api/me              who is signed in, and which extras are on
   GET  /admin/api/data            the latest data/products.js from GitHub
   POST /admin/api/save            commit data/products.js + new photos in one commit
   GET  /admin/api/orders          recent orders from the Google Sheet
   POST /admin/api/orders/status   change one order's Status in the sheet

   Sign-in is Cloudflare Access (email one-time code) on /admin/*. This file
   checks the Access token again on every call, so the API is safe even if
   the Access rule is ever switched off by mistake.

   Settings (Cloudflare Pages → Settings → Variables and secrets):
     ACCESS_TEAM_DOMAIN  e.g. inarte.cloudflareaccess.com
     ACCESS_AUD          the Access application's "Application Audience (AUD) Tag"
     ALLOWED_EMAILS      optional, comma separated; empty = whoever Access lets in
     GITHUB_TOKEN        secret: fine-grained token, this repo only, Contents read/write
     GITHUB_REPO         e.g. moz057/inarte-studios
     GITHUB_BRANCH       optional, default "main"
     ORDERS_URL          optional: the Apps Script web app URL (ends in /exec)
     ORDERS_KEY          optional secret: the same ADMIN_KEY as in the Apps Script
     ORDERS_SHEET_URL    optional: link to the orders Google Sheet, shown in /admin
   ========================================================================== */

const DATA_PATH = "data/products.js";
const MAX_PHOTO_BYTES = 1.5 * 1024 * 1024;
const MAX_PHOTOS = 40;
const MAX_BODY_BYTES = 40 * 1024 * 1024;
const ORDER_STATUSES = ["New", "Confirmed", "Paid", "Shipped", "Cancelled"];

export async function onRequest(ctx) {
  const { request, env, params } = ctx;
  const route = [].concat(params.path || []).join("/");
  const method = request.method;

  // Writes must come from the admin page itself: JSON only, same origin, not too big.
  if (method !== "GET" && method !== "HEAD") {
    const origin = request.headers.get("Origin");
    const site = request.headers.get("Sec-Fetch-Site");
    const type = request.headers.get("Content-Type") || "";
    const size = Number(request.headers.get("Content-Length") || 0);
    if ((origin && origin !== new URL(request.url).origin) || (site && site !== "same-origin")) return json({ error: "Not allowed." }, 403);
    if (!type.startsWith("application/json")) return json({ error: "Not allowed." }, 415);
    if (size > MAX_BODY_BYTES) return json({ error: "Too much at once. Save a few photos at a time." }, 413);
  } else if (method !== "GET") {
    return json({ error: "Not allowed." }, 405);
  }

  let user;
  try {
    user = await authenticate(request, env);
  } catch (e) {
    return json({ error: e.message || "Please sign in again." }, e.status === 403 ? 403 : 401);
  }

  try {
    if (method === "GET" && route === "me") return json(me(user, env));
    if (method === "GET" && route === "data") return json(await loadData(env));
    if (method === "POST" && route === "save") return json(await save(await readJson(request), env));
    if (method === "GET" && route === "orders") return json(await listOrders(env));
    if (method === "POST" && route === "orders/status") return json(await setOrderStatus(await readJson(request), env));
    return json({ error: "Not found" }, 404);
  } catch (e) {
    return json({ error: e.expose ? e.message : "Something went wrong. Please try again." , detail: e.expose ? undefined : String(e.message || e) }, e.status || 500);
  }
}

/* ---------- Sign-in check (Cloudflare Access JWT) ---------- */

async function authenticate(request, env) {
  const host = new URL(request.url).hostname;
  // Local testing only (wrangler pages dev): never honoured on a real domain.
  if (env.DEV_NO_AUTH === "1" && (host === "localhost" || host === "127.0.0.1")) {
    return { email: env.DEV_EMAIL || "owner@localhost" };
  }
  const team = String(env.ACCESS_TEAM_DOMAIN || "").replace(/^https?:\/\//, "").replace(/\/+$/, "");
  if (!team || !env.ACCESS_AUD) throw fail("The admin isn't set up yet (ACCESS_TEAM_DOMAIN and ACCESS_AUD are missing).", 401);

  const token = request.headers.get("Cf-Access-Jwt-Assertion") || cookie(request, "CF_Authorization");
  if (!token) throw fail("Please sign in again.", 401);
  const parts = token.split(".");
  if (parts.length !== 3) throw fail("Please sign in again.", 401);

  const header = JSON.parse(b64urlText(parts[0]));
  const payload = JSON.parse(b64urlText(parts[1]));
  if (header.alg !== "RS256") throw fail("Please sign in again.", 401);

  const certs = await fetch(`https://${team}/cdn-cgi/access/certs`, { cf: { cacheTtl: 3600, cacheEverything: true } }).then((r) => r.json());
  const jwk = (certs.keys || []).find((k) => k.kid === header.kid);
  if (!jwk) throw fail("Please sign in again.", 401);
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlBytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!ok) throw fail("Please sign in again.", 401);

  const now = Math.floor(Date.now() / 1000);
  const aud = [].concat(payload.aud || []);
  if (!aud.includes(env.ACCESS_AUD)) throw fail("Please sign in again.", 401);
  if (payload.iss !== `https://${team}`) throw fail("Please sign in again.", 401);
  if (!payload.exp || payload.exp < now) throw fail("Your sign-in expired. Please sign in again.", 401);

  const email = String(payload.email || "").toLowerCase();
  const allowed = String(env.ALLOWED_EMAILS || "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
  if (!email || (allowed.length && !allowed.includes(email))) throw fail("This email isn't allowed to edit the shop.", 403);
  return { email };
}

function me(user, env) {
  return {
    email: user.email,
    orders: Boolean(env.ORDERS_URL && env.ORDERS_KEY),
    sheetUrl: /^https:\/\/docs\.google\.com\//.test(env.ORDERS_SHEET_URL || "") ? env.ORDERS_SHEET_URL : "",
    statuses: ORDER_STATUSES
  };
}

/* ---------- Load and save the product data in GitHub ---------- */

async function loadData(env) {
  const file = await gh(env, `contents/${DATA_PATH}?ref=${encodeURIComponent(branch(env))}`);
  const text = utf8(b64Bytes(file.content.replace(/\s/g, "")));
  return { data: parseDataFile(text), sha: file.sha };
}

async function save(body, env) {
  const data = validateData(body && body.data);
  const photos = validatePhotos((body && body.photos) || []);
  const note = String((body && body.message) || "Update the shop").replace(/[\r\n]+/g, " ").slice(0, 120);

  // Someone else saved since this page loaded? Don't overwrite their work.
  const current = await gh(env, `contents/${DATA_PATH}?ref=${encodeURIComponent(branch(env))}`);
  if (body.sha && current.sha !== body.sha) {
    throw fail("Someone else saved changes a moment ago. Tap Reload to get them, then make your change again.", 409);
  }

  data.updatedAt = new Date().toISOString();
  const fileText = renderDataFile(data);

  const ref = await gh(env, `git/ref/heads/${encodeURIComponent(branch(env))}`);
  const parent = await gh(env, `git/commits/${ref.object.sha}`);
  const entries = [];
  const dataBlob = await gh(env, "git/blobs", { method: "POST", body: { content: fileText, encoding: "utf-8" } });
  entries.push({ path: DATA_PATH, mode: "100644", type: "blob", sha: dataBlob.sha });
  for (const p of photos) {
    const blob = await gh(env, "git/blobs", { method: "POST", body: { content: p.base64, encoding: "base64" } });
    entries.push({ path: p.path, mode: "100644", type: "blob", sha: blob.sha });
  }
  const tree = await gh(env, "git/trees", { method: "POST", body: { base_tree: parent.tree.sha, tree: entries } });
  const commit = await gh(env, "git/commits", {
    method: "POST",
    body: { message: `Admin: ${note}\n\nSaved from the shop admin (/admin).`, tree: tree.sha, parents: [ref.object.sha] }
  });
  await gh(env, `git/refs/heads/${encodeURIComponent(branch(env))}`, { method: "PATCH", body: { sha: commit.sha } });
  return { ok: true, sha: dataBlob.sha, updatedAt: data.updatedAt, commit: commit.sha };
}

/* Rebuild the data from known fields only, with types and lengths checked, so a
   bad or tampered save can't put script, odd CSS or foreign links into the shop. */
const CATEGORY = ["bag", "pouch", "card-holder", "home"];
const STATUS = ["onhand", "preorder"];
const IMAGE_RE = /^img\/(products|uploads)\/[a-z0-9-]{1,140}$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validateData(d) {
  if (!d || typeof d !== "object") throw fail("Nothing to save.", 400);
  if (!Array.isArray(d.collections) || !Array.isArray(d.products)) throw fail("The product list looks broken, so nothing was saved.", 400);
  if (d.collections.length > 100 || d.products.length > 1000) throw fail("That's more products than the admin can save at once.", 400);
  const out = { collections: [], products: [], events: [], stockists: [] };

  for (const c of d.collections) {
    const key = str(c && c.key, 60);
    if (!/^[a-z0-9-]{1,60}$/.test(key) || out.collections.some((x) => x.key === key)) throw fail(`A collection has a missing or repeated key (${key}).`, 400);
    const name = str(c.name, 80, true);
    if (!name) throw fail("Every collection needs a name.", 400);
    out.collections.push(pick({ key, name, blurb: str(c.blurb, 200) }));
  }
  const keys = new Set(out.collections.map((c) => c.key));

  for (const p of d.products) {
    const id = str(p && p.id, 80);
    if (!/^[a-z0-9-]{1,80}$/.test(id) || out.products.some((x) => x.id === id)) throw fail(`A product has a missing or repeated id (${id}).`, 400);
    const name = str(p.name, 100, true);
    if (!name) throw fail("Every product needs a name.", 400);
    if (!keys.has(p.collection)) throw fail(`"${name}" is in a collection that doesn't exist.`, 400);
    if (!STATUS.includes(p.status)) throw fail(`"${name}" needs On hand or Pre-order.`, 400);
    if (!CATEGORY.includes(p.category)) throw fail(`"${name}" has an unknown type.`, 400);
    if (!Array.isArray(p.colorways) || !p.colorways.length || p.colorways.length > 40) throw fail(`"${name}" needs at least one color.`, 400);
    const colorways = p.colorways.map((c) => {
      const cname = str(c && c.name, 60, true);
      if (!cname) throw fail(`A color on "${name}" has no name.`, 400);
      if (c.swatch && !HEX_RE.test(c.swatch)) throw fail(`The color dot for "${cname}" isn't a color.`, 400);
      if (c.image && !IMAGE_RE.test(c.image)) throw fail(`A photo path on "${name}" looks wrong.`, 400);
      if (c.status != null && !STATUS.includes(c.status)) throw fail(`"${cname}" has an unknown status.`, 400);
      return pick({ name: cname, swatch: c.swatch || undefined, image: c.image || undefined,
        price: c.price === undefined ? undefined : price(c.price, name), sizes: sizes(c.sizes, name), status: c.status || undefined });
    });
    const images = Array.isArray(p.images) ? p.images.slice(0, 10).map((src) => {
      if (!IMAGE_RE.test(src)) throw fail(`A photo path on "${name}" looks wrong.`, 400);
      return src;
    }) : undefined;
    out.products.push(pick({
      id, name, collection: p.collection, category: p.category,
      price: p.sizes ? undefined : price(p.price, name), sizes: sizes(p.sizes, name),
      status: p.status, colorways, images,
      description: str(p.description, 1500), materials: str(p.materials, 300), dimensions: str(p.dimensions, 300),
      strap: str(p.strap, 300), care: str(p.care, 500),
      isBestSeller: Boolean(p.isBestSeller), hidden: p.hidden ? true : undefined
    }));
  }

  for (const e of [].concat(d.events || []).slice(0, 300)) {
    const name = str(e && e.name, 100, true);
    if (!name || !DATE_RE.test(e.start || "") || (e.end && (!DATE_RE.test(e.end) || e.end < e.start))) throw fail(`The pop-up "${name}" needs a name and valid dates.`, 400);
    out.events.push(pick({ name, start: e.start, end: e.end || undefined, venue: str(e.venue, 120), city: str(e.city, 80), hours: str(e.hours, 80), link: link(e.link, name) }));
  }
  for (const st of [].concat(d.stockists || []).slice(0, 100)) {
    const name = str(st && st.name, 100, true);
    if (!name) throw fail("Every stockist needs a name.", 400);
    out.stockists.push(pick({ name, address: str(st.address, 200), city: str(st.city, 80), link: link(st.link, name) }));
  }
  return out;
}

function str(v, max, required) {
  if (v == null || v === "") return required ? "" : undefined;
  if (typeof v !== "string") throw fail("Some text in the save isn't text.", 400);
  // Drop control characters (keeps normal line breaks in descriptions).
  const s = v.replace(/[\u0000-\u0009\u000B-\u001F\u007F\u2028\u2029]/g, "").trim();
  if (s.length > max) throw fail(`"${s.slice(0, 30)}…" is too long (max ${max} characters).`, 400);
  return s || (required ? "" : undefined);
}
function price(v, name) {
  if (v == null || v === "") return null;
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 1000000) throw fail(`A price on "${name}" isn't a number.`, 400);
  return Math.round(v);
}
function sizes(list, name) {
  if (list == null) return undefined;
  if (!Array.isArray(list) || !list.length || list.length > 10) throw fail(`The sizes on "${name}" look wrong.`, 400);
  return list.map((s) => ({ name: str(s && s.name, 40) || "", price: price(s && s.price, name) }));
}
function link(v, name) {
  if (!v) return undefined;
  if (typeof v !== "string" || v.length > 300 || !/^https:\/\/[^\s"'<>]+$/.test(v)) throw fail(`The link for "${name}" must start with https://`, 400);
  return v;
}
function pick(o) { Object.keys(o).forEach((k) => o[k] === undefined && delete o[k]); return o; }

function validatePhotos(list) {
  if (!Array.isArray(list) || list.length > MAX_PHOTOS) throw fail("Too many photos in one save. Save a few at a time.", 400);
  return list.map((p) => {
    if (!p || !/^img\/uploads\/[a-z0-9-]{1,120}-(400|800)\.jpg$/.test(p.path || "")) throw fail("A photo has a bad file name.", 400);
    const b64 = String(p.base64 || "");
    if (!/^[A-Za-z0-9+/=]+$/.test(b64) || b64.length * 0.75 > MAX_PHOTO_BYTES) throw fail("A photo is too big.", 400);
    if (!b64.startsWith("/9j/")) throw fail("Photos must be JPG.", 400); // JPEG magic bytes FF D8 FF
    return { path: p.path, base64: b64 };
  });
}

/* data/products.js is plain JavaScript: a comment, then window.INARTE_DATA = {…}; */
function parseDataFile(text) {
  const at = text.indexOf("window.INARTE_DATA");
  if (at < 0) throw fail("data/products.js doesn't look right.", 500);
  const json = text.slice(text.indexOf("=", at) + 1).trim().replace(/;\s*$/, "");
  return JSON.parse(json);
}

function renderDataFile(data) {
  return `/* ==========================================================================
   INARTE STUDIOS · PRODUCT DATA
   --------------------------------------------------------------------------
   Edited from the shop admin (/admin). You can still edit it by hand: keep
   it valid JSON after the "=" (double quotes, no trailing commas).

   collections  [{ key, name, blurb }]           order = order on the site
   products     [{ id, name, collection, category ("bag" | "pouch" |
                  "card-holder" | "home"), price or sizes [{ name, price }],
                  status ("onhand" | "preorder"), colorways [{ name, swatch,
                  image, and optional price, sizes, status }], description,
                  materials, dimensions, strap, care, isBestSeller, hidden }]
   events       [{ name, start "YYYY-MM-DD", end, venue, city, hours, link }]
   stockists    [{ name, address, city, link }]
   updatedAt    set by the admin on every save

   An "image" is a path without size or extension, e.g.
   "img/products/wood-bourbon". Admin photos live in img/uploads/ as
   -400.jpg and -800.jpg.
   ========================================================================== */

window.INARTE_DATA = ${JSON.stringify(data, null, 2)};
`;
}

/* ---------- Orders (Google Sheet via the Apps Script) ---------- */

async function listOrders(env) {
  if (!env.ORDERS_URL || !env.ORDERS_KEY) return { orders: [], configured: false };
  const url = new URL(env.ORDERS_URL);
  url.searchParams.set("action", "orders");
  url.searchParams.set("key", env.ORDERS_KEY);
  const r = await fetch(url.toString(), { redirect: "follow" });
  const out = await r.json().catch(() => null);
  if (!out || !out.ok) throw fail("Couldn't read the orders sheet. Check the Apps Script setup.", 502);
  return { orders: out.orders || [], configured: true };
}

async function setOrderStatus(body, env) {
  if (!env.ORDERS_URL || !env.ORDERS_KEY) throw fail("Orders aren't connected yet.", 400);
  const ref = String((body && body.ref) || "").slice(0, 40);
  const status = String((body && body.status) || "");
  if (!ref || !ORDER_STATUSES.includes(status)) throw fail("Pick a status.", 400);
  const form = new URLSearchParams({ action: "status", key: env.ORDERS_KEY, ref, status });
  const r = await fetch(env.ORDERS_URL, { method: "POST", body: form, redirect: "follow" });
  const out = await r.json().catch(() => null);
  if (!out || !out.ok) throw fail("Couldn't update the sheet. Try again.", 502);
  return { ok: true };
}

/* ---------- Helpers ---------- */

function branch(env) { return env.GITHUB_BRANCH || "main"; }

async function gh(env, path, opts = {}) {
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) throw fail("The admin isn't connected to GitHub yet (GITHUB_TOKEN and GITHUB_REPO).", 500);
  const base = env.GITHUB_API || "https://api.github.com";
  const r = await fetch(`${base}/repos/${env.GITHUB_REPO}/${path}`, {
    method: opts.method || "GET",
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "inarte-admin",
      ...(opts.body ? { "Content-Type": "application/json" } : {})
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  if (!r.ok) {
    const text = await r.text().catch(() => "");
    const e = new Error(`GitHub ${r.status} on ${path}: ${text.slice(0, 200)}`);
    e.status = 502;
    throw e;
  }
  return r.json();
}

function fail(message, status) { const e = new Error(message); e.status = status; e.expose = true; return e; }

async function readJson(request) {
  try { return await request.json(); } catch { throw fail("Nothing to save.", 400); }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
  });
}

function cookie(request, name) {
  const m = (request.headers.get("Cookie") || "").match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return m ? m[1] : "";
}

function b64Bytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function b64urlBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return b64Bytes(s);
}
function b64urlText(s) { return utf8(b64urlBytes(s)); }
function utf8(bytes) { return new TextDecoder().decode(bytes); }
