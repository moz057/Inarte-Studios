/* ==========================================================================
   tools/sync.mjs  ·  run with:  node tools/sync.mjs
   No dependencies. Run it after you change any of these:
     - partials/header.html or partials/footer.html (the ONE header/footer)
     - a link in js/config.js (order form, socials, site URL)
     - products in data/products.js (to refresh sitemap.xml)
   What it does, for every page (*.html in the site folder):
     1. copies the header/footer partials between the <!-- @header --> and
        <!-- @footer --> markers, marking the current page in the nav
     2. writes the config links into every <a data-link="…"> href
     3. points absolute URLs (tags with data-abs) at config.siteUrl
   Then it rewrites sitemap.xml and robots.txt.
   ========================================================================== */
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");

// Load config + product data the same way the browser does
const sandbox = { window: {} };
vm.runInNewContext(read("js/config.js"), sandbox);
vm.runInNewContext(read("data/products.js"), sandbox);
const { siteUrl, links } = sandbox.window.INARTE_CONFIG;
const { products } = sandbox.window.INARTE_DATA;

const header = read("partials/header.html").trim();
const footer = read("partials/footer.html").trim();
const pages = readdirSync(ROOT).filter((f) => f.endsWith(".html"));

const escAttr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

function markCurrent(html, page) {
  // aria-current="page" on links to this page (nav + menu only, not the logo)
  return html.replace(/<a ([^>]*?)href="([^"#?]+)"([^>]*)>/g, (tag, a, href, b) => {
    if (/class="(logo|btn)/.test(a + b)) return tag;
    return `<a ${a}href="${href}"${b}${href === page ? ' aria-current="page"' : ""}>`;
  });
}

function fillLinks(html) {
  return html.replace(/<a\b[^>]*\bdata-link="([a-z]+)"[^>]*>/g, (tag, key) => {
    if (!links[key]) { console.warn(`  ! no link "${key}" in js/config.js`); return tag; }
    let t = tag.replace(/\shref="[^"]*"/, ` href="${escAttr(links[key])}"`);
    if (!/\starget=/.test(t)) t = t.replace(/>$/, ' target="_blank">');
    if (!/\srel=/.test(t)) t = t.replace(/>$/, ' rel="noopener">');
    return t;
  });
}

function fillAbs(html) {
  return html.replace(/<[^>]*\bdata-abs\b[^>]*>/g, (tag) =>
    tag.replace(/(href|content)="https?:\/\/[^/"]+/, `$1="${siteUrl}`));
}
/* JSON-LD blocks: swap any absolute origin for siteUrl */
function fixLd(html) {
  return html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (m, o, body, c) =>
    o + body.replace(/https?:\/\/(?!schema\.org|www\.instagram|www\.tiktok|www\.facebook|shp\.ee|shopee)[a-z0-9.-]+\.[a-z]+/gi, siteUrl) + c);
}

for (const page of pages) {
  let html = read(page);
  html = html.replace(/<!-- @header -->[\s\S]*?<!-- \/@header -->/,
    `<!-- @header -->\n${markCurrent(header, page)}\n<!-- /@header -->`);
  html = html.replace(/<!-- @footer -->[\s\S]*?<!-- \/@footer -->/,
    `<!-- @footer -->\n${footer}\n<!-- /@footer -->`);
  html = fixLd(fillAbs(fillLinks(html)));
  writeFileSync(join(ROOT, page), html);
  console.log("✓", page);
}

// sitemap.xml + robots.txt
const today = new Date().toISOString().slice(0, 10);
const urls = ["", "catalog.html", "about.html", "how-to-order.html"]
  .concat(products.map((p) => `product.html?id=${encodeURIComponent(p.id)}`));
writeFileSync(join(ROOT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map((u) => `  <url><loc>${siteUrl}/${u.replace(/&/g, "&amp;")}</loc><lastmod>${today}</lastmod></url>`).join("\n") +
  `\n</urlset>\n`);
writeFileSync(join(ROOT, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${siteUrl}/sitemap.xml\n`);
console.log("✓ sitemap.xml, robots.txt");
