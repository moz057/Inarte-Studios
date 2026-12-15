/* PRODUCT DETAIL: product.html?id=<product id>[&color=<colorway name>]
   Gallery (swipe + dots on mobile, thumbnails on desktop, full-screen zoom),
   colorway selector, accordion, sticky order bar, "You may also like". */
(function () {
  "use strict";
  var I = window.INARTE, D = I.data, esc = I.esc;
  var params = new URLSearchParams(location.search);
  var p = D.products.filter(function (x) { return x.id === params.get("id"); })[0];
  var root = document.getElementById("pdp");

  // "← Back to catalog" keeps the last catalog filter
  var back = document.getElementById("back");
  try { back.href = "catalog.html" + (sessionStorage.getItem("inarte:catalog") || ""); } catch (e) {}

  if (!p) {
    document.title = "Product not found · inarte studios";
    root.outerHTML = '<div class="empty"><h1>We can’t find that piece</h1><p>It may have sold out or moved. Have a look at the full catalog.</p>' +
      '<a class="btn btn--primary" href="catalog.html">View all</a></div>';
    document.getElementById("obar").remove();
    document.body.classList.remove("has-obar");
    return;
  }

  var coll = I.collectionOf(p.collection);
  var slides = p.colorways.map(function (c) { return { src: c.image, alt: I.productAlt(p, c) }; })
    .concat((p.images || []).map(function (src, i) { return { src: src, alt: p.name + ", close-up detail " + (i + 1) + " (placeholder photo)" }; }));
  var cwIndex = Math.max(0, p.colorways.findIndex(function (c) { return c.name === params.get("color"); }));

  /* ---------- SEO: title, description, share tags, JSON-LD ---------- */
  var site = I.config.siteUrl;
  var desc = p.name + " by inarte studios: handmade beaded " + p.category.replace("-", " ") + " from Bohol. " +
    (p.status === "onhand" ? "On hand, ready to ship." : "Pre-order.") + " Ships nationwide.";
  document.title = p.name + " · inarte studios";
  function setMeta(sel, val) { var m = document.querySelector(sel); if (m) m.setAttribute("content", val); }
  setMeta('meta[name="description"]', desc);
  setMeta('meta[property="og:title"]', p.name + " · inarte studios");
  setMeta('meta[property="og:description"]', desc);
  setMeta('meta[property="og:url"]', site + "/product.html?id=" + p.id);
  setMeta('meta[property="og:image"]', site + "/" + slides[0].src + "-400.jpg");
  setMeta('meta[name="twitter:title"]', p.name + " · inarte studios");
  setMeta('meta[name="twitter:description"]', desc);
  setMeta('meta[name="twitter:image"]', site + "/" + slides[0].src + "-400.jpg");
  var canon = document.querySelector('link[rel="canonical"]');
  if (canon) canon.href = site + "/product.html?id=" + p.id;
  var ld = {
    "@context": "https://schema.org", "@type": "Product",
    name: p.name, description: p.description.replace(/\s*\[[^\]]+\]/g, ""),
    image: slides.map(function (s) { return site + "/" + s.src + "-400.jpg"; }),
    brand: { "@type": "Brand", name: "inarte studios" },
    category: coll.name, sku: p.id
  };
  var allPrices = [];
  p.colorways.forEach(function (c) { I.sizesOf(p, c).forEach(function (x) { if (typeof x.price === "number") allPrices.push(x.price); }); });
  if (allPrices.length) {
    ld.offers = {
      "@type": "AggregateOffer", priceCurrency: "PHP",
      lowPrice: Math.min.apply(null, allPrices), highPrice: Math.max.apply(null, allPrices),
      availability: p.status === "onhand" ? "https://schema.org/InStock" : "https://schema.org/PreOrder",
      url: site + "/product.html?id=" + p.id
    };
  }
  var s = document.createElement("script");
  s.type = "application/ld+json"; s.textContent = JSON.stringify(ld);
  document.head.appendChild(s);

  /* Detail rows: skip unfilled [PLACEHOLDER] values, or show a neutral fallback */
  function row(label, val, fallback) {
    var v = (val && !/^\s*\[/.test(val)) ? I.text(val) : (fallback ? esc(fallback) : "");
    return v ? "<dt>" + label + "</dt><dd>" + v + "</dd>" : "";
  }

  /* ---------- Markup ---------- */
  var MAIN_SIZES = "(min-width: 1280px) 620px, (min-width: 1024px) 52vw, 100vw";
  var shipping = p.status === "onhand"
    ? "<p>This piece is <strong>on hand</strong>: it ships after we confirm your order and payment.</p>"
    : "<p>This piece is <strong>made to order</strong>. Lead times vary per piece, so message us for the current schedule.</p>";
  shipping += "<p>We ship nationwide. Shipping fees depend on your location and are confirmed with your order. See <a href=\"how-to-order.html#faqs\">FAQs</a> for more.</p>";

  root.innerHTML =
    '<div class="gallery">' +
      '<div class="gallery__track" id="track" tabindex="0" role="region" aria-roledescription="carousel" aria-label="' + esc(p.name) + ' photos. Use the arrow keys to browse.">' +
        slides.map(function (sl, i) {
          return '<button class="gallery__slide" type="button" data-i="' + i + '" aria-label="View larger: ' + esc(sl.alt) + '">' +
            I.picture(sl.src, { sizes: MAIN_SIZES, alt: sl.alt, eager: i === 0 }) + "</button>";
        }).join("") +
      "</div>" +
      '<div class="gallery__dots" aria-hidden="true">' + slides.map(function () { return "<span></span>"; }).join("") + "</div>" +
      '<div class="gallery__thumbs">' + slides.map(function (sl, i) {
        return '<button type="button" data-i="' + i + '" aria-label="Show photo ' + (i + 1) + " of " + slides.length + '">' +
          I.picture(sl.src, { sizes: "72px", widths: [400], alt: "" }) + "</button>";
      }).join("") + "</div>" +
    "</div>" +
        '<div class="pdp__info">' +
      "<h1>" + esc(p.name) + "</h1>" +
      '<p class="pdp__coll">From the <a href="catalog.html?collection=' + encodeURIComponent(coll.key) + '">' + esc(coll.name) + "</a> collection.</p>" +
      '<div class="pdp__meta"><span class="pdp__price" id="pdp-price"></span><span id="pdp-badge"></span></div>' +
      '<fieldset class="flavors"><legend>Color: <span id="cw-name"></span></legend>' +
        '<div class="flavors__list" role="radiogroup" aria-label="Color">' +
        p.colorways.map(function (c, i) {
          return '<button class="flavor" type="button" role="radio" data-cw="' + i + '" aria-checked="false">' + I.bead(c) + esc(c.name) + "</button>";
        }).join("") +
      "</div></fieldset>" +
      '<fieldset class="flavors sizes" id="sizes" hidden><legend>Size: <span id="sz-name"></span></legend>' +
        '<div class="flavors__list" role="radiogroup" aria-label="Size" id="sizes-list"></div></fieldset>' +
      '<div class="prose"><p>' + I.text(p.description) + "</p></div>" +
      '<div class="slip-wrap"><div class="slip" id="order-inline">' +
        '<p class="slip__title">Your order slip <span id="slip-badge"></span></p>' +
        '<div class="slip__pick"><span class="bead js-pick-bead" aria-hidden="true"></span><span class="js-pick"></span></div>' +
        '<hr class="slip__rule">' +
        orderBlock() +
      "</div></div>" +
      I.accordion([
        { title: "Details & Size", html: "<dl>" + row("Size", p.dimensions, "Message us for exact measurements.") + row("Strap", p.strap) + "<dt>Collection</dt><dd>" + esc(coll.name) + "</dd></dl>" },
        { title: "Materials & Care", html: "<dl>" + row("Materials", p.materials, "Hand-strung beads.") + row("Care", p.care, "Handle gently and store away from water and direct heat.") + "</dl><p>Every piece is beaded by hand, so tiny differences make yours one of a kind.</p>" },
        { title: "Shipping & Lead Time", html: shipping }
      ], "pd", 2, false) +
    "</div>";

  function orderBlock() {
    return '<div class="order">' +
      '<div class="order__row">' +
        '<a class="btn btn--primary js-add" href="order.html">Add to bag</a>' +
        '<a class="icon-btn icon-btn--outline" data-link="instagram" href="#" aria-label="Questions? Send us a DM on Instagram"><svg class="i" aria-hidden="true"><use href="#i-instagram"/></svg></a>' +
      "</div>" +
      '<p class="order__note">You can add more pieces before you send your details.</p>' +
    "</div>";
  }
  I.applyLinks(root);
  I.initAccordions(root);

  /* "Copy my order": puts "Product · Color" on the clipboard so it can be pasted or checked in the form */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]"); if (!b) return;
    var pick = document.querySelector(".js-pick"); if (!pick) return;
    var txt = pick.textContent, done = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy my order"; }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () {});
    else { var t = document.createElement("textarea"); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); done(); } catch (er) {} t.remove(); }
  });

  /* ---------- Gallery ---------- */
  var track = document.getElementById("track");
  var dots = root.querySelectorAll(".gallery__dots span");
  var thumbs = root.querySelectorAll(".gallery__thumbs button");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var current = 0;
  function goTo(i, smooth) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    track.scrollTo({ left: i * track.clientWidth, behavior: smooth && !reduce ? "smooth" : "auto" });
    mark(i);
  }
  function mark(i) {
    current = i;
    dots.forEach(function (d, k) { d.classList.toggle("is-on", k === i); });
    thumbs.forEach(function (t, k) { t.setAttribute("aria-current", String(k === i)); });
  }
  var raf;
  track.addEventListener("scroll", function () {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      var i = Math.round(track.scrollLeft / track.clientWidth);
      if (i !== current) {
        mark(i);
        if (i < p.colorways.length) selectColor(i, false); // swiping to a colorway photo selects it
      }
    });
  }, { passive: true });
  track.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { e.preventDefault(); goTo(current + 1, true); }
    if (e.key === "ArrowLeft") { e.preventDefault(); goTo(current - 1, true); }
  });
  root.querySelector(".gallery__thumbs").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (b) goTo(+b.dataset.i, true);
  });

  /* ---------- Colorways ---------- */
  var swatches = root.querySelectorAll(".flavor");
  function selectColor(i, moveGallery) {
    cwIndex = i;
    swatches.forEach(function (s, k) {
      s.setAttribute("aria-checked", String(k === i));
      s.tabIndex = k === i ? 0 : -1;
    });
    var name = p.colorways[i].name;
    document.getElementById("cw-name").textContent = name;
    var b = I.badge(I.statusOf(p, p.colorways[i]));
    document.getElementById("pdp-badge").innerHTML = b;
    document.getElementById("slip-badge").innerHTML = b;
    renderSizes();
    document.querySelectorAll(".js-pick-bead").forEach(function (el) { el.style.setProperty("--c", p.colorways[i].swatch); });
    if (moveGallery) goTo(i, true);
    var q = new URLSearchParams(location.search); q.set("color", name);
    history.replaceState(null, "", location.pathname + "?" + q.toString());
  }
  root.querySelector(".flavors__list").addEventListener("click", function (e) {
    var b = e.target.closest(".flavor"); if (b) selectColor(+b.dataset.cw, true);
  });
  root.querySelector(".flavors__list").addEventListener("keydown", function (e) {
    var d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    var n = (cwIndex + d + swatches.length) % swatches.length;
    selectColor(n, true); swatches[n].focus();
  });

  /* ---------- Sizes (Regular / Mini) and price ---------- */
  var szIndex = Math.max(0, I.sizesOf(p, p.colorways[cwIndex]).findIndex(function (x) { return x.name === params.get("size"); }));
  var sizesEl = document.getElementById("sizes"), sizesList = document.getElementById("sizes-list");
  function renderSizes() {
    var sz = I.sizesOf(p, p.colorways[cwIndex]);
    if (szIndex >= sz.length) szIndex = 0;
    sizesEl.hidden = sz.length < 2;
    sizesList.innerHTML = sz.map(function (x, k) {
      return '<button class="flavor size" type="button" role="radio" data-sz="' + k + '" aria-checked="' + (k === szIndex) + '" tabindex="' + (k === szIndex ? 0 : -1) + '">' +
        I.esc(x.name) + ' <span class="size__price">' + I.price(x.price) + "</span></button>";
    }).join("");
    var cur = sz[szIndex];
    document.getElementById("sz-name").textContent = cur.name;
    document.getElementById("pdp-price").innerHTML = I.price(cur.price) + (cur.name ? ' <span class="pdp__size">' + I.esc(cur.name) + "</span>" : "");
    var label = p.name + " · " + p.colorways[cwIndex].name + (cur.name ? " · " + cur.name : "");
    document.querySelectorAll(".js-pick").forEach(function (el) { el.textContent = label; });
    var addHref = "order.html?id=" + encodeURIComponent(p.id) + "&color=" + encodeURIComponent(p.colorways[cwIndex].name) + (cur.name ? "&size=" + encodeURIComponent(cur.name) : "");
    document.querySelectorAll(".js-add").forEach(function (a) { a.setAttribute("href", addHref); });
    var q = new URLSearchParams(location.search);
    if (cur.name) q.set("size", cur.name); else q.delete("size");
    history.replaceState(null, "", location.pathname + "?" + q.toString());
  }
  sizesList.addEventListener("click", function (e) {
    var b = e.target.closest(".size"); if (!b) return;
    szIndex = +b.dataset.sz; renderSizes();
    sizesList.querySelector('[data-sz="' + szIndex + '"]').focus();
  });
  sizesList.addEventListener("keydown", function (e) {
    var d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return; e.preventDefault();
    var n = I.sizesOf(p, p.colorways[cwIndex]).length;
    szIndex = (szIndex + d + n) % n; renderSizes();
    sizesList.querySelector('[data-sz="' + szIndex + '"]').focus();
  });

  /* ---------- Full-screen zoom ---------- */
  var zoom = document.getElementById("zoom");
  var zimg = zoom.querySelector("img");
  var opener = null;
  track.addEventListener("click", function (e) {
    var b = e.target.closest(".gallery__slide"); if (!b) return;
    var sl = slides[+b.dataset.i];
    opener = b;
    zimg.src = sl.src + "-400.jpg"; zimg.alt = sl.alt;
    if (zoom.showModal) zoom.showModal(); else zoom.setAttribute("open", "");
    document.body.classList.add("is-locked");
  });
  function closeZoom() { if (zoom.open) zoom.close(); }
  zoom.addEventListener("close", function () {
    document.body.classList.remove("is-locked");
    zimg.style.transform = "";
    if (opener) opener.focus();
  });
  zoom.querySelector("[data-close]").addEventListener("click", closeZoom);
  // swipe down to close
  var y0 = null;
  zoom.addEventListener("touchstart", function (e) { if (e.touches.length === 1) y0 = e.touches[0].clientY; }, { passive: true });
  zoom.addEventListener("touchmove", function (e) {
    if (y0 === null || e.touches.length !== 1) return;
    var dy = Math.max(0, e.touches[0].clientY - y0);
    zimg.style.transform = "translateY(" + dy + "px)";
  }, { passive: true });
  zoom.addEventListener("touchend", function (e) {
    if (y0 === null) return;
    var dy = e.changedTouches[0].clientY - y0; y0 = null;
    if (dy > 90) closeZoom(); else zimg.style.transform = "";
  });

  /* ---------- Sticky order bar: hidden while the in-page button is visible ---------- */
  var obar = document.getElementById("obar");
  obar.querySelector(".order__row").innerHTML = document.querySelector("#order-inline .order__row").innerHTML;
  I.applyLinks(obar);
  if ("IntersectionObserver" in window) {
    var inlineObs = new IntersectionObserver(function (entries) {
      obar.classList.toggle("is-hidden", entries[0].isIntersecting);
    });
    inlineObs.observe(document.getElementById("order-inline"));
  }

  /* ---------- You may also like (same collection first) ---------- */
  var others = D.products.filter(function (x) { return x.id !== p.id; });
  var like = others.filter(function (x) { return x.collection === p.collection; })
    .concat(others.filter(function (x) { return x.collection !== p.collection && x.isBestSeller; }))
    .concat(others.filter(function (x) { return x.collection !== p.collection && !x.isBestSeller; }))
    .slice(0, 4);
  document.getElementById("related").innerHTML = like.map(function (x) { return I.card(x, 0); }).join("");

  selectColor(cwIndex, false);
  goTo(cwIndex, false);
})();
