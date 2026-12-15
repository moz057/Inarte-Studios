/* ==========================================================================
   INARTE STUDIOS · SHARED SCRIPT (loaded on every page)
   - fills external links from js/config.js
   - mobile menu (✕, Escape, tap outside, scroll lock, focus trap)
   - accordion (FAQ and product details)
   - render helpers used by home.js, catalog.js and product.js:
     picture(), card(), badge(), price(), text()
   ========================================================================== */
(function () {
  "use strict";
  var CONFIG = window.INARTE_CONFIG || { links: {} };
  var DATA = window.INARTE_DATA || { collections: [], products: [] };
  // Products the owners hid in /admin stay in the file but never show on the site.
  DATA.products = (DATA.products || []).filter(function (p) { return !p.hidden; });

  /* ---------- Text helpers ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* Escapes text and marks any [PLACEHOLDER] so it is easy to spot and replace. */
  function text(s) {
    return esc(s).replace(/\[[^\]]+\]/g, function (m) { return '<span class="ph">' + m + "</span>"; });
  }
  /* 1299 → "₱1,299"; null → "₱[PRICE]" (placeholder) */
  function price(n) {
    if (typeof n !== "number") return '₱<span class="ph">[PRICE]</span>';
    return "₱" + n.toLocaleString("en-PH", { maximumFractionDigits: 0 });
  }
  function priceText(n) { return typeof n === "number" ? "₱" + n.toLocaleString("en-PH") : "₱[PRICE]"; }

  var STATUS = {
    onhand: { label: "On hand", cls: "badge--onhand" },
    preorder: { label: 'Pre-order', cls: "badge--preorder" }
  };
  function badge(status, short) {
    if (short && status === "preorder") return '<span class="badge badge--preorder">Pre-order</span>';
    var s = STATUS[status] || STATUS.preorder;
    return '<span class="badge ' + s.cls + '">' + s.label + "</span>";
  }

  /* <picture> with WebP + JPG fallback, srcset/sizes and fixed aspect ratio.
     base: "img/products/wood-bag-natural" → -400/-800 .webp/.jpg
     opts: { ratio: "square"|"portrait"|"wide", sizes, alt, eager, widths } */
  function picture(base, opts) {
    opts = opts || {};
    // Product photos come from catalog screenshots, so only a 400px size exists for now
    var widths = opts.widths || (/^img\/products\//.test(base) ? [400] : [400, 800]);
    // Photos added in /admin (img/uploads/) come as 400 and 800px JPG only: phones can't all make WebP.
    var jpgOnly = /^img\/uploads\//.test(base);
    var ratio = opts.ratio || "square";
    var h = { square: 1, portrait: 1.25, wide: 0.5625 }[ratio];
    var set = function (ext) { return widths.map(function (w) { return esc(base) + "-" + w + "." + ext + " " + w + "w"; }).join(", "); };
    var w0 = widths[widths.length - 1];
    return '<div class="media media--' + ratio + '"><picture>' +
      (jpgOnly ? "" : '<source type="image/webp" srcset="' + set("webp") + '" sizes="' + esc(opts.sizes || "100vw") + '">') +
      '<img src="' + esc(base) + "-" + w0 + '.jpg" srcset="' + set("jpg") + '" sizes="' + esc(opts.sizes || "100vw") + '"' +
      ' width="' + w0 + '" height="' + Math.round(w0 * h) + '" alt="' + esc(opts.alt || "") + '"' +
      (opts.eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">' +
      "</picture>" + (opts.extra || "") + "</div>";
  }

  function collectionOf(key) {
    for (var i = 0; i < DATA.collections.length; i++) if (DATA.collections[i].key === key) return DATA.collections[i];
    return { key: key, name: key };
  }
  function productAlt(p, cw) {
    return p.name + (cw ? " in " + cw.name : "") + ", handmade beaded " + (p.category === "home" ? "piece" : p.category.replace("-", " "));
  }
  /* Sizes for a colorway: [{name, price}]. One-price products give one entry named "". */
  function sizesOf(p, cw) {
    var s = (cw && cw.sizes) || p.sizes;
    if (s) return s;
    return [{ name: "", price: cw && typeof cw.price === "number" ? cw.price : p.price }];
  }
  function statusOf(p, cw) { return (cw && cw.status) || p.status; }

  /* A glossy bead in a colorway's real colour. */
  function bead(c, size) {
    return '<span class="bead" style="--c:' + esc(c.swatch) + (size ? ";--size:" + size + "px" : "") + '" aria-hidden="true"></span>';
  }

  /* The ONE product card used everywhere. */
  var GRID_SIZES = "(min-width: 1280px) 282px, (min-width: 1024px) calc((100vw - 120px) / 4), (min-width: 640px) calc((100vw - 80px) / 3), calc((100vw - 44px) / 2)";
  /* One card per colorway: frameless photo, quick "Add to bag", name, line, price(s).
     On hand / Pre-order is NOT shown here, only on the product page.
     opts.tag: a small label on the photo, e.g. "Best seller". */
  function card(p, k, opts) {
    k = k || 0; opts = opts || {};
    var cw = p.colorways[k];
    var sz = sizesOf(p, cw);
    var href = "product.html?id=" + encodeURIComponent(p.id) + "&amp;color=" + encodeURIComponent(cw.name);
    var prices = '<span class="card__prices"><span class="card__price">' + price(sz[0].price) + "</span>" +
      sz.slice(1).map(function (x) { return '<span class="card__alt">' + esc(x.name) + " " + price(x.price) + "</span>"; }).join("") + "</span>";
    var tag = opts.tag ? '<span class="card__tag">' + esc(opts.tag) + "</span>" : "";
    if (opts.lite) { prices = ""; }
    return '<article class="card' + (opts.lite ? " card--lite" : "") + '">' +
      '<div class="card__top">' +
        '<a class="card__img" href="' + href + '" tabindex="-1" aria-hidden="true">' + picture(cw.image, { sizes: GRID_SIZES, alt: "" }) + "</a>" + tag + (opts.lite ? "" :
        '<button class="card__add" type="button" data-add="' + esc(p.id) + '" data-color="' + esc(cw.name) + '" data-size="' + esc(sz[0].name) + '">' +
          '<svg class="i" aria-hidden="true"><use href="#i-cart"/></svg><span>Add to bag</span>' +
          '<span class="sr-only"> ' + esc(cw.name + " " + p.name + (sz[0].name ? ", " + sz[0].name : "")) + "</span></button>") +
      "</div>" +
      '<a class="card__text" href="' + href + '"><span class="card__name">' + esc(cw.name) + "</span>" +
        '<span class="card__line">' + esc(p.name) + "</span>" + prices + "</a>" +
    "</article>";
  }

  /* ---------- Quick "Add to bag" from any card (same storage as order.js) ---------- */
  function addToBag(id, color, size) {
    var list = [];
    try { list = JSON.parse(localStorage.getItem("inarte:order")) || []; } catch (e) {}
    var same = list.filter(function (x) { return x.id === id && x.color === color && (x.size || "") === (size || ""); })[0];
    if (same) same.qty = Math.min(20, (same.qty || 1) + 1); else list.push({ id: id, color: color, size: size || "", qty: 1 });
    try { localStorage.setItem("inarte:order", JSON.stringify(list)); } catch (e) {}
    document.dispatchEvent(new Event("inarte:cart"));
  }
  var toastT;
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) {
      t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status");
      document.body.appendChild(t);
    }
    t.innerHTML = msg; t.classList.add("is-on");
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("is-on"); }, 2600);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".card__add"); if (!b) return;
    addToBag(b.dataset.add, b.dataset.color, b.dataset.size);
    b.classList.add("is-added"); setTimeout(function () { b.classList.remove("is-added"); }, 1200);
    toast("Added to your bag <a href=\"order.html\">View bag</a>");
  });

  /* ---------- Header: soft border + blur once the page scrolls ---------- */
  function initHeader() {
    var h = document.querySelector(".hdr"); if (!h) return;
    var on = function () { h.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", on, { passive: true }); on();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initHeader); else initHeader();

  /* ---------- Header search: a slim bar under the header, sends ?q= to the catalog ---------- */
  function initSearch() {
    var btn = document.querySelector(".search-btn"), form = document.getElementById("hsearch");
    if (!btn || !form) return;
    var input = form.querySelector("input");
    function set(open) {
      form.hidden = !open; btn.setAttribute("aria-expanded", String(open));
      if (open) { input.focus(); } else { btn.focus(); }
    }
    btn.addEventListener("click", function () { set(form.hidden); });
    form.querySelector(".hsearch__close").addEventListener("click", function () { set(false); });
    form.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
    form.addEventListener("submit", function (e) { if (!input.value.trim()) { e.preventDefault(); input.focus(); } });
    var q = new URLSearchParams(location.search).get("q");
    if (q) input.value = q;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initSearch); else initSearch();

  /* ---------- Cart count in the header (pieces saved by order.js) ---------- */
  function updateCart() {
    var n = 0;
    try { (JSON.parse(localStorage.getItem("inarte:order")) || []).forEach(function (x) { n += x.qty || 1; }); } catch (e) {}
    document.querySelectorAll(".cart").forEach(function (a) {
      var b = a.querySelector(".cart__n");
      b.textContent = n > 99 ? "99+" : String(n); b.hidden = !n;
      a.setAttribute("aria-label", n ? "Bag, " + n + (n === 1 ? " piece" : " pieces") : "Bag");
    });
  }
  window.addEventListener("storage", updateCart);
  document.addEventListener("inarte:cart", updateCart);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", updateCart); else updateCart();

  /* ---------- Links from config (target=_blank + rel=noopener) ---------- */
  function applyLinks(root) {
    var els = (root || document).querySelectorAll("[data-link]");
    for (var i = 0; i < els.length; i++) {
      var url = CONFIG.links[els[i].getAttribute("data-link")];
      if (url) els[i].setAttribute("href", url);
      els[i].setAttribute("target", "_blank");
      els[i].setAttribute("rel", "noopener");
    }
  }

  /* ---------- Mobile menu ---------- */
  function initMenu() {
    var btn = document.querySelector(".menu-btn");
    var menu = document.getElementById("menu");
    if (!btn || !menu) return;
    var lastFocus = null;
    function focusables() { return menu.querySelectorAll("a[href], button:not([disabled])"); }
    function open() {
      lastFocus = document.activeElement;
      menu.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      document.body.classList.add("is-locked");
      var f = menu.querySelector(".menu__top button");
      if (f) f.focus();
      document.addEventListener("keydown", onKey);
    }
    function close() {
      menu.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      document.body.classList.remove("is-locked");
      document.removeEventListener("keydown", onKey);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function onKey(e) {
      if (e.key === "Escape") { close(); return; }
      if (e.key === "Tab") { // keep focus inside the panel
        var f = focusables(), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    btn.addEventListener("click", open);
    menu.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) close(); });
    // close if the window grows to desktop size while open
    var mq = window.matchMedia("(min-width: 1024px)");
    var onMq = function () { if (mq.matches && !menu.hidden) close(); };
    if (mq.addEventListener) mq.addEventListener("change", onMq);
  }

  /* ---------- Accordion ----------
     <div class="acc" data-single> … <button class="acc__btn" aria-expanded aria-controls> …
     data-single: only one item open at a time (FAQ). */
  function initAccordions(root) {
    var accs = (root || document).querySelectorAll(".acc");
    for (var i = 0; i < accs.length; i++) {
      if (accs[i].dataset.ready) continue;
      accs[i].dataset.ready = "1";
      accs[i].addEventListener("click", function (e) {
        var b = e.target.closest(".acc__btn");
        if (!b) return;
        var acc = e.currentTarget;
        var willOpen = b.getAttribute("aria-expanded") !== "true";
        if (willOpen && acc.hasAttribute("data-single")) {
          acc.querySelectorAll('.acc__btn[aria-expanded="true"]').forEach(function (o) {
            o.setAttribute("aria-expanded", "false");
            document.getElementById(o.getAttribute("aria-controls")).hidden = true;
          });
        }
        b.setAttribute("aria-expanded", String(willOpen));
        document.getElementById(b.getAttribute("aria-controls")).hidden = !willOpen;
      });
    }
  }
  /* Builds accordion markup. items: [{ title, html }]; level: heading level */
  function accordion(items, prefix, level, single) {
    var h = "h" + (level || 3);
    return '<div class="acc"' + (single ? " data-single" : "") + ">" + items.map(function (it, i) {
      var id = prefix + "-" + i;
      return '<div class="acc__item"><' + h + ' class="acc__h"><button class="acc__btn" type="button" id="' + id + '-b" aria-expanded="false" aria-controls="' + id + '">' +
        esc(it.title) + '<svg class="i" aria-hidden="true"><use href="#i-chevron-down"/></svg></button></' + h + ">" +
        '<div class="acc__panel" id="' + id + '" role="region" aria-labelledby="' + id + '-b" hidden><div class="acc__body">' + it.html + "</div></div></div>";
    }).join("") + "</div>";
  }

  /* ---------- Soft fade-in as sections scroll into view ---------- */
  function initIntro() {
    var el = document.querySelector(".intro");
    var root = document.documentElement;
    if (!el || !root.classList.contains("intro-on")) return;
    try { sessionStorage.setItem("inarte:intro", "1"); } catch (e) {}
    function done() {
      el.classList.add("is-done"); root.classList.remove("intro-on");
      document.removeEventListener("keydown", done); el.removeEventListener("click", done);
    }
    var tiles = el.querySelectorAll(".intro__tiles i"), last = tiles[tiles.length - 1];
    if (last) last.addEventListener("animationend", done);
    el.addEventListener("click", done);
    document.addEventListener("keydown", done);
    setTimeout(done, 2600); // safety net
  }

  function initReveal() {
    var els = document.querySelectorAll(".rv");
    if (!els.length || !("IntersectionObserver" in window) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.documentElement.classList.add("rv-on");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    for (var i = 0; i < els.length; i++) io.observe(els[i]);
  }

  /* ---------- Boot ---------- */
  applyLinks();
  initMenu();
  initAccordions();
  initIntro();
  initReveal();
  var y = document.querySelectorAll("[data-year]");
  for (var i = 0; i < y.length; i++) y[i].textContent = new Date().getFullYear();

  window.INARTE = {
    config: CONFIG, data: DATA,
    esc: esc, text: text, price: price, priceText: priceText, badge: badge, status: STATUS,
    picture: picture, card: card, sizesOf: sizesOf, statusOf: statusOf, bead: bead, collectionOf: collectionOf, productAlt: productAlt,
    applyLinks: applyLinks, accordion: accordion, initAccordions: initAccordions
  };
})();

/* Page transitions fallback: for browsers without cross-page view transitions,
   fade the page in on load and out when following a link to another page here. */
(function () {
  "use strict";
  if (window.CSSViewTransitionRule) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var root = document.documentElement;
  root.classList.add("page-anim");
  window.addEventListener("pageshow", function (e) { if (e.persisted) root.classList.remove("is-leaving"); });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== "_self") return;
    if (a.hasAttribute("download")) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.hash) return;
    e.preventDefault();
    root.classList.add("is-leaving");
    setTimeout(function () { location.href = url.href; }, 180);
  });
})();
