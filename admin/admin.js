/* ==========================================================================
   INARTE STUDIOS · SHOP ADMIN (/admin)
   One small script, no framework. Loaded only on /admin, never by the shop.
   Talks to functions/admin/api/[[path]].js, which saves to GitHub; Cloudflare
   Pages then republishes the site (about a minute).
   ========================================================================== */
(function () {
  "use strict";

  var API = "api/";
  var DRAFT_KEY = "inarte-admin-draft-v1";
  var CATEGORIES = [["bag", "Bag"], ["pouch", "Wallet or pouch"], ["card-holder", "Card holder"], ["home", "Home piece"]];
  var app = document.getElementById("app");
  var bar = document.getElementById("bar");
  var toastEl = document.getElementById("toast");

  var S = {
    me: null,        // { email, orders, sheetUrl, statuses }
    data: null,      // the whole products.js object
    sha: null,       // GitHub blob sha of data/products.js we started from
    photos: {},      // "img/uploads/x-400.jpg" -> base64 JPG, waiting to be published
    preview: {},     // "img/uploads/x" -> data: URL for showing before it's live
    changes: [],     // short notes of unpublished changes
    publishing: false,
    watch: null,     // { updatedAt, until } while waiting for the live site
    orders: null, ordersErr: "", ordersFilter: "New",
    filter: { status: "all", collection: "", q: "" },
    form: null,      // working copy for the open edit screen
    confirm: ""      // which delete is asking "are you sure?"
  };

  /* ---------- small helpers ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function slug(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "item";
  }
  function uniqueSlug(base, taken) {
    var s = slug(base), n = 2, out = s;
    while (taken.indexOf(out) >= 0) out = s + "-" + n++;
    return out;
  }
  function peso(n) { return typeof n === "number" ? "₱" + n.toLocaleString("en-PH") : "no price"; }
  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function niceDate(iso) {
    if (!iso) return "";
    var p = iso.split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
  }
  function when(e) { return e.end && e.end !== e.start ? niceDate(e.start) + " to " + niceDate(e.end) : niceDate(e.start); }
  function num(v) { var n = parseFloat(String(v).replace(/[^0-9.]/g, "")); return isFinite(n) ? Math.round(n) : null; }
  function thumbSrc(image) { return image ? (S.preview[image] || "../" + image + "-400.jpg") : ""; }
  function thumb(image, cls) {
    return image ? '<img class="' + (cls || "thumb") + '" src="' + esc(thumbSrc(image)) + '" alt="" loading="lazy">'
      : '<span class="' + (cls || "thumb") + ' thumb--empty">No photo</span>';
  }
  function icon(d) { return '<span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg></span>'; }
  function coll(key) { return (S.data.collections.filter(function (c) { return c.key === key; })[0]) || { key: key, name: key }; }
  function prices(p) {
    var list = [];
    if (p.sizes) p.sizes.forEach(function (s) { list.push(s.price); });
    else list.push(p.price);
    (p.colorways || []).forEach(function (c) {
      if (c.sizes) c.sizes.forEach(function (s) { list.push(s.price); });
      else if (typeof c.price === "number") list.push(c.price);
    });
    return list;
  }
  function priceText(p) {
    var l = prices(p), nums = l.filter(function (x) { return typeof x === "number"; });
    if (!nums.length) return "no price yet";
    var lo = Math.min.apply(null, nums), hi = Math.max.apply(null, nums);
    return lo === hi ? peso(lo) : peso(lo) + "–" + peso(hi).slice(1);
  }
  function missingPrice(p) { return prices(p).some(function (x) { return typeof x !== "number"; }); }

  function toast(msg, isErr) {
    toastEl.textContent = msg;
    toastEl.className = "toast" + (isErr ? " toast--err" : "");
    toastEl.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { toastEl.hidden = true; }, isErr ? 7000 : 3500);
  }

  function api(path, body) {
    return fetch(API + path, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
      credentials: "same-origin",
      cache: "no-store"
    }).catch(function () {
      throw new Error("Couldn't reach the shop. Check your internet, or reload the page to sign in again.");
    }).then(function (r) {
      // Access sends an HTML sign-in page when the session has run out.
      var type = r.headers.get("Content-Type") || "";
      if (type.indexOf("application/json") < 0) {
        var e = new Error("Your sign-in ran out. Reload the page to sign in again."); e.status = 401; throw e;
      }
      return r.json().then(function (j) {
        if (!r.ok) { var err = new Error(j.error || "Something went wrong."); err.status = r.status; throw err; }
        return j;
      });
    });
  }

  /* ---------- unpublished changes (kept on this phone until published) ---------- */
  function saveDraft() {
    try {
      if (!S.changes.length) { localStorage.removeItem(DRAFT_KEY); return; }
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ sha: S.sha, data: S.data, photos: S.photos, preview: S.preview, changes: S.changes }));
    } catch (e) { /* storage full or blocked: changes still live in memory until the page closes */ }
  }
  function loadDraft() {
    try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch (e) { return null; }
  }
  function changed(note) {
    if (S.changes.indexOf(note) < 0) S.changes.push(note);
    saveDraft();
  }

  function publish() {
    if (S.publishing || !S.changes.length) return Promise.resolve();
    S.publishing = true; renderBar();
    var photos = Object.keys(S.photos).map(function (path) { return { path: path, base64: S.photos[path] }; });
    var msg = S.changes.slice(0, 4).join("; ") + (S.changes.length > 4 ? " and " + (S.changes.length - 4) + " more" : "");
    return api("save", { data: S.data, sha: S.sha, photos: photos, message: msg }).then(function (res) {
      S.sha = res.sha; S.photos = {}; S.changes = []; S.data.updatedAt = res.updatedAt;
      saveDraft();
      S.watch = { updatedAt: res.updatedAt, until: Date.now() + 4 * 60 * 1000 };
      watchLive();
      toast("Saved. It'll be on the site in about a minute.");
    }).catch(function (e) {
      toast(e.message, true);
      if (e.status === 409) S.conflict = true;
    }).then(function () { S.publishing = false; renderBar(); render(); });
  }

  // After a save, check the live site until the new data is there.
  function watchLive() {
    if (!S.watch) return;
    fetch("../data/products.js?check=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.text(); }).then(function (t) {
      if (!S.watch) return;
      if (t.indexOf(S.watch.updatedAt) >= 0) { S.watch = null; S.live = new Date(); toast("Live on the site now."); renderBar(); if (route().name === "home") render(); return; }
      if (Date.now() > S.watch.until) { S.watch = null; renderBar(); return; }
      setTimeout(watchLive, 10000);
    }).catch(function () { setTimeout(watchLive, 15000); });
  }

  function renderBar() {
    var n = S.changes.length;
    document.body.classList.toggle("has-bar", Boolean(n || S.watch || S.conflict));
    if (S.conflict) {
      bar.hidden = false;
      bar.innerHTML = "<span>Someone else saved. Reload to get their changes.</span>" +
        '<button class="btn btn--sm" data-act="reload">Reload</button>';
      return;
    }
    if (n) {
      bar.hidden = false;
      bar.innerHTML = "<span>" + n + " change" + (n > 1 ? "s" : "") + " not on the site yet</span>" +
        '<span><button class="link" data-act="discard">Undo all</button> ' +
        '<button class="btn btn--sm" data-act="publish"' + (S.publishing ? " disabled" : "") + ">" + (S.publishing ? "Publishing…" : "Publish") + "</button></span>";
      return;
    }
    if (S.watch) {
      bar.hidden = false;
      bar.innerHTML = "<span>Publishing to the site… usually about a minute.</span>";
      return;
    }
    bar.hidden = true; bar.innerHTML = "";
  }

  /* ---------- photos: crop square, 400 + 800 px JPG, on the phone ---------- */
  function makePhoto(file, base) {
    return new Promise(function (resolve, reject) {
      if (!/^image\//.test(file.type)) return reject(new Error("That file isn't a photo."));
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var side = Math.min(img.naturalWidth, img.naturalHeight);
          var sx = (img.naturalWidth - side) / 2, sy = (img.naturalHeight - side) / 2;
          var out = {};
          [800, 400].forEach(function (w) {
            var c = document.createElement("canvas");
            c.width = c.height = w;
            var g = c.getContext("2d");
            g.imageSmoothingQuality = "high";
            g.fillStyle = "#fff"; g.fillRect(0, 0, w, w);
            g.drawImage(img, sx, sy, side, side, 0, 0, w, w);
            out[w] = c.toDataURL("image/jpeg", w === 800 ? 0.8 : 0.82);
          });
          URL.revokeObjectURL(url);
          S.photos[base + "-800.jpg"] = out[800].split(",")[1];
          S.photos[base + "-400.jpg"] = out[400].split(",")[1];
          S.preview[base] = out[400];
          resolve(base);
        } catch (e) { reject(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("Couldn't open that photo. Try a JPG or a screenshot.")); };
      img.src = url;
    });
  }
  function dropPhoto(base) {
    if (!base || base.indexOf("img/uploads/") !== 0) return;
    delete S.photos[base + "-800.jpg"]; delete S.photos[base + "-400.jpg"];
  }

  /* ---------- routing: #home, #products, #product/<id>, #collections, #events … ---------- */
  function route() {
    var h = decodeURIComponent(location.hash.replace(/^#/, "")) || "home";
    var i = h.indexOf("/");
    return { name: i < 0 ? h : h.slice(0, i), arg: i < 0 ? "" : h.slice(i + 1) };
  }
  function go(hash) { if (location.hash === "#" + hash) render(); else location.hash = hash; }

  var VIEWS = {};
  function render() {
    if (!S.data) return;
    var r = route();
    var view = VIEWS[r.name] || VIEWS.home;
    var tab = { home: "home", products: "products", product: "products", collections: "products", collection: "products", events: "events", event: "events", stockist: "events", orders: "orders" }[r.name] || "home";
    Array.prototype.forEach.call(document.querySelectorAll(".tabs a"), function (a) {
      if (a.getAttribute("data-tab") === tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    app.innerHTML = '<div class="page">' + view(r.arg) + "</div>";
    renderBar();
    if (view.after) view.after(r.arg);
  }

  /* ---------- Home ---------- */
  VIEWS.home = function () {
    var noPrice = S.data.products.filter(missingPrice);
    var noPhoto = S.data.products.filter(function (p) { return !(p.colorways || []).some(function (c) { return c.image; }); });
    var next = upcoming()[0];
    var newOrders = S.orders ? S.orders.filter(function (o) { return o.status === "New"; }).length : 0;
    var live = S.live ? "Updated on the site at " + S.live.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" })
      : S.data.updatedAt ? "Last saved " + new Date(S.data.updatedAt).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "Site is live";
    return '<div class="top"><div><h1>Hi, bestie!</h1><p class="muted ok">' + esc(live) + "</p></div>" +
      '<a class="btn btn--ghost btn--sm" href="../" target="_blank" rel="noopener">View site</a></div>' +
      '<div class="acts">' +
      '<a class="act" href="#product/new">' + icon("M12 5v14M5 12h14") + "<b>Add a product</b><span>Photos, colors, price</span></a>" +
      '<a class="act" href="#products" data-act="restock">' + icon("M4 7h16v13H4zM8 7V4h8v3") + "<b>Restock</b><span>Switch items to On hand</span></a>" +
      '<a class="act" href="#collection/new">' + icon("M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7z") + "<b>New drop</b><span>A collection or collab</span></a>" +
      '<a class="act" href="#event/new">' + icon("M4 6h16v14H4zM4 10h16M9 3v5M15 3v5") + "<b>Add a pop-up</b><span>Date, venue, hours</span></a>" +
      "</div>" +
      ((newOrders || noPrice.length || noPhoto.length) ? '<h2>Needs you</h2><div class="list">' +
        (newOrders ? '<a class="row-link" href="#orders"><span>' + newOrders + " new order" + (newOrders > 1 ? "s" : "") + '</span><span class="btn btn--sm">Open</span></a>' : "") +
        (noPrice.length ? '<a class="row-link" href="#product/' + esc(noPrice[0].id) + '"><span>' + noPrice.length + " product" + (noPrice.length > 1 ? "s have" : " has") + " no price yet</span><span>Fix</span></a>" : "") +
        (noPhoto.length ? '<a class="row-link" href="#product/' + esc(noPhoto[0].id) + '"><span>' + noPhoto.length + " product" + (noPhoto.length > 1 ? "s have" : " has") + " no photo</span><span>Fix</span></a>" : "") +
        "</div>" : "") +
      (next ? '<a class="band" href="#event/' + S.data.events.indexOf(next) + '" style="text-decoration:none;color:inherit"><span class="small">Next pop-up on the site</span><b style="font-family:var(--serif);font-size:18px">' +
        esc(next.name) + " · " + esc(when(next)) + '</b><span class="small">' + esc([next.venue, next.city].filter(Boolean).join(", ")) + "</span></a>"
        : '<a class="row-link" href="#event/new"><span>No upcoming pop-up on the site</span><span>Add one</span></a>') +
      '<div class="list"><a class="row-link" href="#collections"><span>Collections and drops</span><span>›</span></a>' +
      '<a class="row-link" href="#stockist"><span>Stockists</span><span>›</span></a></div>' +
      '<p class="small">Signed in as ' + esc(S.me.email) + ' · <a href="/cdn-cgi/access/logout">Sign out</a></p>';
  };

  /* ---------- Products list ---------- */
  VIEWS.products = function () {
    var f = S.filter;
    var counts = { all: S.data.products.length, onhand: 0, preorder: 0, hidden: 0 };
    S.data.products.forEach(function (p) { if (p.hidden) counts.hidden++; else counts[p.status]++; });
    var q = f.q.trim().toLowerCase();
    var list = S.data.products.filter(function (p) {
      if (f.status === "hidden" ? !p.hidden : (f.status !== "all" && (p.hidden || p.status !== f.status))) return false;
      if (f.collection && p.collection !== f.collection) return false;
      if (q) {
        var hay = [p.name, coll(p.collection).name].concat((p.colorways || []).map(function (c) { return c.name; })).join(" ").toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    function chip(k, label) { return '<button class="chip" data-act="fstatus" data-v="' + k + '" aria-pressed="' + (f.status === k) + '">' + label + " " + counts[k] + "</button>"; }
    return '<div class="top"><h1>Products</h1><a class="btn btn--sm" href="#product/new">+ Add</a></div>' +
      '<label class="lb" for="q" hidden>Search</label><input id="q" type="search" placeholder="Search bags, pouches, colors…" value="' + esc(f.q) + '" autocomplete="off">' +
      '<div class="chips">' + chip("all", "All") + chip("onhand", "On hand") + chip("preorder", "Pre-order") + (counts.hidden ? chip("hidden", "Hidden") : "") + "</div>" +
      '<select id="fcoll" aria-label="Collection"><option value="">All collections</option>' +
      S.data.collections.map(function (c) { return '<option value="' + esc(c.key) + '"' + (f.collection === c.key ? " selected" : "") + ">" + esc(c.name) + "</option>"; }).join("") + "</select>" +
      '<div class="list">' + (list.length ? list.map(function (p) {
        var img = ((p.colorways || []).filter(function (c) { return c.image; })[0] || {}).image;
        return '<div class="item"><a href="#product/' + esc(p.id) + '">' + thumb(img) + "<span><b>" + esc(p.name) + "</b>" +
          '<span class="meta">' + esc(coll(p.collection).name) + " · " + (p.colorways || []).length + " colors · " + esc(priceText(p)) + "</span>" +
          (p.hidden ? ' <span class="tag">Hidden</span>' : "") + "</span></a>" +
          '<button class="st st--' + esc(p.status) + '" data-act="flip" data-id="' + esc(p.id) + '" aria-label="' + esc(p.name) + ": " + (p.status === "onhand" ? "On hand" : "Pre-order") + '. Tap to switch.">' +
          (p.status === "onhand" ? "On hand" : "Pre-order") + "</button></div>";
      }).join("") : '<p class="muted">Nothing matches.</p>') + "</div>" +
      '<p class="small">Tap On hand / Pre-order to switch it, then Publish.</p>' +
      '<a class="row-link" href="#collections"><span>Collections and drops</span><span>›</span></a>';
  };
  VIEWS.products.after = function () {
    var q = document.getElementById("q");
    q.addEventListener("input", function () {
      S.filter.q = q.value;
      var pos = q.selectionStart;
      render();
      var q2 = document.getElementById("q"); q2.focus(); try { q2.setSelectionRange(pos, pos); } catch (e) {}
    });
    document.getElementById("fcoll").addEventListener("change", function (e) { S.filter.collection = e.target.value; render(); });
  };

  /* ---------- Product edit ---------- */
  function blankProduct() {
    var c = S.data.collections[0];
    return { id: "", name: "", collection: c ? c.key : "", category: "bag", price: null, status: "preorder",
      colorways: [{ name: "", swatch: "#F4B6C5", image: "" }], description: "", materials: "", dimensions: "", strap: "", care: "", isBestSeller: false };
  }
  VIEWS.product = function (id) {
    var isNew = id === "new";
    var src = isNew ? null : S.data.products.filter(function (p) { return p.id === id; })[0];
    if (!isNew && !src) return '<p>That product isn\'t here any more. <a href="#products">Back to products</a></p>';
    if (!S.form || S.form.kind !== "product" || S.form.id !== id) S.form = { kind: "product", id: id, p: isNew ? blankProduct() : clone(src) };
    var p = S.form.p;
    var mode = p.sizes ? "sizes" : "one";
    var confirm = S.confirm === "product";
    return '<div class="top top--back"><a class="link" href="#products">‹ Products</a><b class="small">' + (isNew ? "New product" : esc(p.name)) + "</b></div>" +
      '<form id="pf" class="page" style="padding:0" novalidate>' +
      '<div class="card"><div class="field"><label for="p-name">Name</label><input id="p-name" name="name" type="text" required value="' + esc(p.name) + '" placeholder="e.g. Tea Party Bag"></div>' +
      '<div class="grid2"><div class="field"><label for="p-coll">Collection</label><select id="p-coll" name="collection">' +
      S.data.collections.map(function (c) { return '<option value="' + esc(c.key) + '"' + (c.key === p.collection ? " selected" : "") + ">" + esc(c.name) + "</option>"; }).join("") +
      '</select></div><div class="field"><label for="p-cat">Type</label><select id="p-cat" name="category">' +
      CATEGORIES.map(function (c) { return '<option value="' + c[0] + '"' + (c[0] === p.category ? " selected" : "") + ">" + c[1] + "</option>"; }).join("") +
      "</select></div></div></div>" +

      '<fieldset class="card" style="margin:0"><legend class="lb" style="padding:0"><h2>Is it ready to ship?</h2></legend><div class="seg">' +
      '<label><input type="radio" name="status" value="onhand"' + (p.status === "onhand" ? " checked" : "") + "><span>On hand</span><small>ready to ship</small></label>" +
      '<label><input type="radio" name="status" value="preorder"' + (p.status === "preorder" ? " checked" : "") + "><span>Pre-order</span><small>made in 3–4 weeks</small></label></div></fieldset>" +

      '<fieldset class="card" style="margin:0"><legend class="lb" style="padding:0"><h2>Price</h2></legend><div class="seg">' +
      '<label><input type="radio" name="pmode" value="one"' + (mode === "one" ? " checked" : "") + "><span>One price</span></label>" +
      '<label><input type="radio" name="pmode" value="sizes"' + (mode === "sizes" ? " checked" : "") + "><span>Sizes</span><small>e.g. Regular + Mini</small></label></div>" +
      (mode === "one"
        ? '<div class="field"><label for="p-price">Price in pesos</label><input id="p-price" name="price" type="number" inputmode="numeric" min="0" step="1" value="' + (typeof p.price === "number" ? p.price : "") + '" placeholder="e.g. 1800"></div>'
        : p.sizes.map(function (s, i) {
          return '<div class="sz"><div class="field"><label for="sz-n' + i + '">Size</label><input id="sz-n' + i + '" data-size="' + i + '" data-k="name" type="text" value="' + esc(s.name) + '"></div>' +
            '<div class="field"><label for="sz-p' + i + '">Price ₱</label><input id="sz-p' + i + '" data-size="' + i + '" data-k="price" type="number" inputmode="numeric" min="0" value="' + (typeof s.price === "number" ? s.price : "") + '"></div>' +
            '<button type="button" class="x" data-act="sz-del" data-i="' + i + '" aria-label="Remove size ' + esc(s.name) + '">×</button></div>';
        }).join("") + '<button type="button" class="btn btn--ghost btn--sm" data-act="sz-add">+ Add a size</button>') +
      "</fieldset>" +

      '<div class="card"><h2>Colorways and photos</h2>' +
      p.colorways.map(function (c, i) {
        var own = c.status || "";
        return '<div class="cw"><label class="cw__photo">' + (c.image ? '<img src="' + esc(thumbSrc(c.image)) + '" alt="">' : "+ Photo") +
          '<input type="file" accept="image/*" data-photo="' + i + '" aria-label="' + (c.image ? "Change" : "Add") + " photo for " + esc(c.name || "this color") + '"></label>' +
          '<div class="cw__fields"><div class="cw__line"><input type="color" data-cw="' + i + '" data-k="swatch" value="' + esc(/^#[0-9a-f]{6}$/i.test(c.swatch || "") ? c.swatch : "#F4B6C5") + '" aria-label="Color dot">' +
          '<input type="text" data-cw="' + i + '" data-k="name" value="' + esc(c.name) + '" placeholder="Color name" aria-label="Color name"></div>' +
          '<select data-cw="' + i + '" data-k="status" aria-label="Status for this color"><option value="">Same as product</option>' +
          '<option value="onhand"' + (own === "onhand" ? " selected" : "") + '>This color: On hand</option><option value="preorder"' + (own === "preorder" ? " selected" : "") + ">This color: Pre-order</option></select>" +
          '<div class="cw__tools">' + (i > 0 ? '<button type="button" class="link" data-act="cw-up" data-i="' + i + '">Move up</button>' : "") +
          (p.colorways.length > 1 ? '<button type="button" class="link link--danger" data-act="cw-del" data-i="' + i + '">Remove</button>' : "") + "</div></div></div>";
      }).join("") +
      '<button type="button" class="btn btn--ghost" data-act="cw-add">+ Add a color</button>' +
      '<p class="small">The first color\'s photo is the main photo. Photos are cropped square.</p></div>' +

      '<div class="card"><h2>Details</h2>' +
      '<div class="field"><label for="p-desc">Description</label><textarea id="p-desc" name="description" rows="3">' + esc(p.description) + "</textarea></div>" +
      '<div class="field"><label for="p-mat">Materials</label><input id="p-mat" name="materials" type="text" value="' + esc(p.materials) + '"></div>' +
      '<div class="field"><label for="p-dim">Size</label><input id="p-dim" name="dimensions" type="text" value="' + esc(p.dimensions) + '"></div>' +
      '<div class="field"><label for="p-strap">Strap</label><input id="p-strap" name="strap" type="text" value="' + esc(p.strap) + '"></div>' +
      '<div class="field"><label for="p-care">Care</label><input id="p-care" name="care" type="text" value="' + esc(p.care) + '"></div></div>' +

      '<div class="card"><label class="check" for="p-best"><span><b style="font-family:var(--serif);color:var(--ink)">Besties\' fave</b><br><span class="small">Use it as the photo for its collection on the Home page</span></span>' +
      '<input id="p-best" name="isBestSeller" type="checkbox" class="switch"' + (p.isBestSeller ? " checked" : "") + "></label>" +
      '<label class="check" for="p-hide"><span><b style="font-family:var(--serif);color:var(--ink)">Hide from the shop</b><br><span class="small">Keeps it here so you can bring it back</span></span>' +
      '<input id="p-hide" name="hidden" type="checkbox" class="switch"' + (p.hidden ? " checked" : "") + "></label></div>" +

      '<button type="submit" class="btn btn--wide">Save and publish</button>' +
      '<button type="button" class="btn btn--ghost btn--wide" data-act="p-later">Save, publish later</button>' +
      (isNew ? "" : confirm
        ? '<div class="confirm"><b>Delete ' + esc(p.name) + ' for good?</b><span class="small">To take it off the shop for now, use Hide instead.</span><div><button type="button" class="btn btn--sm" data-act="p-del-yes">Delete</button><button type="button" class="btn btn--ghost btn--sm" data-act="confirm-no">Keep it</button></div></div>'
        : '<button type="button" class="link link--danger" data-act="p-del">Delete this product</button>') +
      "</form>";
  };
  VIEWS.product.after = function () {
    var f = document.getElementById("pf");
    if (!f) return;
    f.addEventListener("input", readProductForm);
    f.addEventListener("change", function (e) {
      readProductForm();
      var t = e.target;
      if (t.name === "pmode") {
        var p = S.form.p;
        if (t.value === "sizes" && !p.sizes) { p.sizes = [{ name: "Regular", price: p.price }, { name: "Mini", price: null }]; delete p.price; }
        if (t.value === "one" && p.sizes) { p.price = p.sizes[0] ? p.sizes[0].price : null; delete p.sizes; }
        render();
      }
      if (t.hasAttribute("data-photo")) {
        var i = +t.getAttribute("data-photo"), file = t.files && t.files[0];
        if (!file) return;
        var pr = S.form.p, cw = pr.colorways[i];
        var base = "img/uploads/" + slug(pr.name || "product") + "-" + slug(cw.name || "color") + "-" + Date.now().toString(36);
        toast("Getting the photo ready…");
        makePhoto(file, base).then(function () {
          if (cw.image && cw.image !== base) dropPhoto(cw.image);
          cw.image = base; render(); toast("Photo added.");
        }).catch(function (err) { toast(err.message || "Couldn't use that photo.", true); });
      }
    });
    f.addEventListener("submit", function (e) { e.preventDefault(); saveProduct(true); });
  };
  function readProductForm() {
    var f = document.getElementById("pf"), p = S.form.p;
    ["name", "collection", "category", "description", "materials", "dimensions", "strap", "care"].forEach(function (k) { if (f.elements[k]) p[k] = f.elements[k].value; });
    var st = f.querySelector("input[name=status]:checked"); if (st) p.status = st.value;
    if (f.elements.price) p.price = num(f.elements.price.value);
    p.isBestSeller = f.elements.isBestSeller.checked;
    if (f.elements.hidden.checked) p.hidden = true; else delete p.hidden;
    Array.prototype.forEach.call(f.querySelectorAll("[data-size]"), function (el) {
      var s = p.sizes[+el.getAttribute("data-size")];
      if (el.getAttribute("data-k") === "price") s.price = num(el.value); else s.name = el.value;
    });
    Array.prototype.forEach.call(f.querySelectorAll("[data-cw]"), function (el) {
      var c = p.colorways[+el.getAttribute("data-cw")], k = el.getAttribute("data-k");
      if (k === "status") { if (el.value) c.status = el.value; else delete c.status; }
      else c[k] = el.value;
    });
  }
  function saveProduct(now) {
    readProductForm();
    var p = S.form.p;
    p.name = p.name.trim();
    if (!p.name) { toast("Give the product a name first.", true); document.getElementById("p-name").focus(); return; }
    p.colorways = p.colorways.filter(function (c, i) { return c.name.trim() || c.image || i === 0; });
    p.colorways.forEach(function (c, i) { c.name = c.name.trim() || "Color " + (i + 1); });
    if (S.form.id === "new") {
      p.id = uniqueSlug(p.name, S.data.products.map(function (x) { return x.id; }));
      S.data.products.unshift(p);
      changed("Add " + p.name);
    } else {
      var i = S.data.products.map(function (x) { return x.id; }).indexOf(S.form.id);
      S.data.products[i] = p;
      changed("Edit " + p.name);
    }
    S.form = null;
    go("products");
    if (now) publish();
  }

  /* ---------- Collections ---------- */
  VIEWS.collections = function () {
    return '<div class="top top--back"><a class="link" href="#products">‹ Products</a><a class="btn btn--sm" href="#collection/new">+ New drop</a></div>' +
      "<h1>Collections</h1><p class=\"muted\">The order here is the order on the site.</p><div class=\"list\">" +
      S.data.collections.map(function (c, i) {
        var n = S.data.products.filter(function (p) { return p.collection === c.key; }).length;
        return '<div class="item"><a href="#collection/' + esc(c.key) + '"><span><b>' + esc(c.name) + '</b><span class="meta">' + n + " product" + (n === 1 ? "" : "s") + " · " + esc(c.blurb || "") + "</span></span></a>" +
          (i > 0 ? '<button class="link" data-act="c-up" data-i="' + i + '" aria-label="Move ' + esc(c.name) + ' up">Up</button>' : "") + "</div>";
      }).join("") + "</div>";
  };
  VIEWS.collection = function (key) {
    var isNew = key === "new";
    var src = isNew ? null : S.data.collections.filter(function (c) { return c.key === key; })[0];
    if (!isNew && !src) return '<p>Not found. <a href="#collections">Back</a></p>';
    if (!S.form || S.form.kind !== "collection" || S.form.id !== key) S.form = { kind: "collection", id: key, c: isNew ? { key: "", name: "", blurb: "" } : clone(src) };
    var c = S.form.c;
    var count = isNew ? 0 : S.data.products.filter(function (p) { return p.collection === key; }).length;
    return '<div class="top top--back"><a class="link" href="#collections">‹ Collections</a></div>' +
      "<h1>" + (isNew ? "New drop" : esc(c.name)) + "</h1>" +
      '<form id="cf" class="card" novalidate><div class="field"><label for="c-name">Name</label><input id="c-name" name="name" type="text" value="' + esc(c.name) + '" placeholder="e.g. Cake blind box"></div>' +
      '<div class="field"><label for="c-blurb">One line about it</label><input id="c-blurb" name="blurb" type="text" value="' + esc(c.blurb) + '" placeholder="Shown under the name on the site"></div>' +
      '<button type="submit" class="btn btn--wide">' + (isNew ? "Add, then add its products" : "Save and publish") + "</button></form>" +
      (isNew ? '<p class="small">After this, add products and pick this collection for them.</p>' : count
        ? '<p class="small">' + count + " product" + (count === 1 ? " is" : "s are") + " in this collection, so it can't be deleted. Hide or move them first.</p>"
        : S.confirm === "collection"
          ? '<div class="confirm"><b>Delete ' + esc(c.name) + '?</b><div><button class="btn btn--sm" data-act="c-del-yes">Delete</button><button class="btn btn--ghost btn--sm" data-act="confirm-no">Keep it</button></div></div>'
          : '<button class="link link--danger" data-act="c-del">Delete this collection</button>');
  };
  VIEWS.collection.after = function () {
    var f = document.getElementById("cf");
    if (!f) return;
    f.addEventListener("input", function () { S.form.c.name = f.elements.name.value; S.form.c.blurb = f.elements.blurb.value; });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var c = S.form.c; c.name = c.name.trim(); c.blurb = c.blurb.trim();
      if (!c.name) { toast("Give it a name first.", true); return; }
      if (S.form.id === "new") {
        c.key = uniqueSlug(c.name, S.data.collections.map(function (x) { return x.key; }));
        S.data.collections.unshift(c);
        changed("Add collection " + c.name);
        S.form = null;
        go("product/new");
        S.form = { kind: "product", id: "new", p: Object.assign(blankProduct(), { collection: c.key }) };
        render();
        toast("Collection added. Now add its first product.");
        return;
      }
      var i = S.data.collections.map(function (x) { return x.key; }).indexOf(S.form.id);
      S.data.collections[i] = c;
      changed("Edit collection " + c.name);
      S.form = null; go("collections"); publish();
    });
  };

  /* ---------- Pop-ups and stockists ---------- */
  function upcoming() {
    var t = today();
    return (S.data.events || []).filter(function (e) { return (e.end || e.start) >= t; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
  }
  VIEWS.events = function () {
    var t = today(), ev = S.data.events || [];
    var up = upcoming();
    var past = ev.filter(function (e) { return (e.end || e.start) < t; }).sort(function (a, b) { return a.start < b.start ? 1 : -1; });
    function row(e) {
      var d = e.start.split("-");
      var mon = new Date(+d[0], +d[1] - 1, +d[2]).toLocaleDateString("en-PH", { month: "short" }).toUpperCase();
      return '<div class="item"><a href="#event/' + ev.indexOf(e) + '"><span class="thumb thumb--empty" style="background:var(--pink);color:var(--rose7);font-size:12px">' + esc(mon) + '<b style="font-size:20px;color:var(--ink)">' + +d[2] + "</b></span>" +
        "<span><b>" + esc(e.name) + '</b><span class="meta">' + esc(when(e)) + " · " + esc([e.venue, e.city].filter(Boolean).join(", ")) + "</span></span></a></div>";
    }
    return '<div class="top"><h1>Pop-ups</h1><a class="btn btn--sm" href="#event/new">+ Add</a></div>' +
      '<div class="chips"><a class="chip" aria-pressed="true" href="#events" style="display:flex;align-items:center;text-decoration:none">Pop-ups</a><a class="chip" href="#stockist" style="display:flex;align-items:center;text-decoration:none;color:inherit">Stockists</a></div>' +
      '<h2 class="lb">Coming up' + (up.length ? " (the first " + Math.min(3, up.length) + " show on the Home page)" : "") + "</h2>" +
      '<div class="list">' + (up.length ? up.map(row).join("") : '<p class="muted">Nothing coming up. Add your next pop-up and it shows on the site.</p>') + "</div>" +
      (past.length ? '<h2 class="lb">Past</h2><div class="list" style="opacity:.8">' + past.slice(0, 12).map(row).join("") + "</div>" : "");
  };
  VIEWS.event = function (idx) {
    S.data.events = S.data.events || [];
    var isNew = idx === "new";
    var src = isNew ? null : S.data.events[+idx];
    if (!isNew && !src) return '<p>Not found. <a href="#events">Back</a></p>';
    if (!S.form || S.form.kind !== "event" || S.form.id !== idx) S.form = { kind: "event", id: idx, e: isNew ? { name: "", start: "", end: "", venue: "", city: "", hours: "", link: "" } : clone(src) };
    var e = S.form.e;
    return '<div class="top top--back"><a class="link" href="#events">‹ Pop-ups</a></div><h1>' + (isNew ? "New pop-up" : esc(e.name)) + "</h1>" +
      '<form id="ef" class="card" novalidate>' + fld("name", "Name", e.name, "text", "e.g. Christmas Bazaar") +
      '<div class="grid2">' + fld("start", "First day", e.start, "date") + fld("end", "Last day (if more than one)", e.end, "date") + "</div>" +
      fld("venue", "Venue", e.venue, "text", "e.g. Alturas Mall, 2nd floor") + fld("city", "City", e.city, "text", "e.g. Tagbilaran") +
      fld("hours", "Hours", e.hours, "text", "e.g. 10am to 8pm") + fld("link", "Link (optional)", e.link, "url", "https://…") +
      '<button type="submit" class="btn btn--wide">Save and publish</button></form>' + delBlock(isNew, "event", e.name);
  };
  VIEWS.stockist = function (idx) {
    S.data.stockists = S.data.stockists || [];
    if (!idx) {
      return '<div class="top"><h1>Stockists</h1><a class="btn btn--sm" href="#stockist/new">+ Add</a></div>' +
        '<div class="chips"><a class="chip" href="#events" style="display:flex;align-items:center;text-decoration:none;color:inherit">Pop-ups</a><a class="chip" aria-pressed="true" href="#stockist" style="display:flex;align-items:center;text-decoration:none">Stockists</a></div>' +
        '<p class="muted">Shops that always carry inarte. They show on the Home page.</p><div class="list">' +
        (S.data.stockists.length ? S.data.stockists.map(function (s, i) {
          return '<div class="item"><a href="#stockist/' + i + '"><span><b>' + esc(s.name) + '</b><span class="meta">' + esc([s.address, s.city].filter(Boolean).join(", ")) + "</span></span></a></div>";
        }).join("") : '<p class="muted">No stockists yet.</p>') + "</div>";
    }
    var isNew = idx === "new";
    var src = isNew ? null : S.data.stockists[+idx];
    if (!isNew && !src) return '<p>Not found. <a href="#stockist">Back</a></p>';
    if (!S.form || S.form.kind !== "stockist" || S.form.id !== idx) S.form = { kind: "stockist", id: idx, e: isNew ? { name: "", address: "", city: "", link: "" } : clone(src) };
    var s = S.form.e;
    return '<div class="top top--back"><a class="link" href="#stockist">‹ Stockists</a></div><h1>' + (isNew ? "New stockist" : esc(s.name)) + "</h1>" +
      '<form id="ef" class="card" novalidate>' + fld("name", "Shop name", s.name, "text") + fld("address", "Address", s.address, "text") +
      fld("city", "City", s.city, "text") + fld("link", "Link (optional)", s.link, "url", "https://…") +
      '<button type="submit" class="btn btn--wide">Save and publish</button></form>' + delBlock(isNew, "stockist", s.name);
  };
  function fld(name, label, value, type, ph) {
    return '<div class="field"><label for="f-' + name + '">' + label + '</label><input id="f-' + name + '" name="' + name + '" type="' + type + '" value="' + esc(value || "") + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : "") + "></div>";
  }
  function delBlock(isNew, what, name) {
    if (isNew) return "";
    return S.confirm === what
      ? '<div class="confirm"><b>Delete ' + esc(name) + '?</b><div><button class="btn btn--sm" data-act="e-del-yes">Delete</button><button class="btn btn--ghost btn--sm" data-act="confirm-no">Keep it</button></div></div>'
      : '<button class="link link--danger" data-act="e-del" data-v="' + what + '">Delete</button>';
  }
  function eventFormAfter() {
    var f = document.getElementById("ef");
    if (!f) return;
    f.addEventListener("input", function () {
      Array.prototype.forEach.call(f.elements, function (el) { if (el.name) S.form.e[el.name] = el.value; });
    });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var e = S.form.e, kind = S.form.kind, list = kind === "event" ? S.data.events : S.data.stockists;
      Object.keys(e).forEach(function (k) { e[k] = String(e[k] || "").trim(); });
      if (!e.name) { toast("Give it a name first.", true); return; }
      if (kind === "event" && !e.start) { toast("Pick the first day.", true); return; }
      if (kind === "event" && e.end && e.end < e.start) { toast("The last day is before the first day.", true); return; }
      if (e.link && !/^https:\/\//.test(e.link)) { toast("Links need to start with https://", true); return; }
      Object.keys(e).forEach(function (k) { if (!e[k]) delete e[k]; });
      if (S.form.id === "new") list.push(e); else list[+S.form.id] = e;
      changed((S.form.id === "new" ? "Add " : "Edit ") + (kind === "event" ? "pop-up " : "stockist ") + e.name);
      S.form = null; go(kind === "event" ? "events" : "stockist"); publish();
    });
  }
  VIEWS.event.after = eventFormAfter;
  VIEWS.stockist.after = eventFormAfter;

  /* ---------- Orders ---------- */
  VIEWS.orders = function () {
    var head = '<div class="top"><h1>Orders</h1>' + (S.me.sheetUrl ? '<a class="btn btn--ghost btn--sm" href="' + esc(S.me.sheetUrl) + '" target="_blank" rel="noopener">Open sheet</a>' : "") + "</div>";
    if (!S.me.orders) return head + '<div class="card"><p>Orders aren\'t connected here yet. New orders still arrive by email and in the Google Sheet.</p></div>';
    if (S.ordersErr) return head + '<div class="card"><p>' + esc(S.ordersErr) + '</p><button class="btn btn--ghost" data-act="orders-reload">Try again</button></div>';
    if (!S.orders) return head + '<p class="muted">Loading orders…</p>';
    var counts = {};
    S.orders.forEach(function (o) { counts[o.status] = (counts[o.status] || 0) + 1; });
    var list = S.orders.filter(function (o) { return S.ordersFilter === "All" || o.status === S.ordersFilter; });
    return head + '<div class="chips">' + ["New", "Confirmed", "Paid", "Shipped", "All"].map(function (k) {
      return '<button class="chip" data-act="ofilter" data-v="' + k + '" aria-pressed="' + (S.ordersFilter === k) + '">' + k + (k !== "All" && counts[k] ? " " + counts[k] : "") + "</button>";
    }).join("") + "</div>" +
      '<div class="list">' + (list.length ? list.map(function (o) {
        var d = new Date(o.received);
        return '<div class="order"><div class="order__top"><b style="font-family:var(--serif)">' + esc(o.name) + '</b><span class="small">' + esc(isNaN(d) ? "" : d.toLocaleString("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })) + "</span></div>" +
          '<span style="white-space:pre-line;font-size:14px">' + esc(o.items) + "</span>" +
          '<div class="order__top" style="align-items:center"><span class="small">' + esc(o.total) + " · " + esc(o.ref) + "</span>" +
          '<select data-act="ostatus" data-ref="' + esc(o.ref) + '" aria-label="Status for ' + esc(o.ref) + '">' +
          S.me.statuses.map(function (s) { return "<option" + (s === o.status ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></div>" +
          "<details><summary>Contact and address</summary>" + esc(o.phone) + " · " + esc(o.email) + (o.social ? " · " + esc(o.social) : "") + "<br>" + esc(o.address) + (o.notes ? "<br>Note: " + esc(o.notes) : "") + "</details></div>";
      }).join("") : '<p class="muted">No ' + esc(S.ordersFilter.toLowerCase()) + " orders.</p>") + "</div>";
  };
  VIEWS.orders.after = function () { if (S.me.orders && !S.orders && !S.ordersErr && !S.ordersLoading) loadOrders(); };
  function loadOrders() {
    S.ordersLoading = true;
    api("orders").then(function (r) { S.orders = r.orders; S.ordersErr = ""; })
      .catch(function (e) { S.ordersErr = e.message; })
      .then(function () { S.ordersLoading = false; var n = route().name; if (n === "orders" || n === "home") render(); });
  }

  /* ---------- taps ---------- */
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]");
    if (!el) return;
    var act = el.getAttribute("data-act"), p;
    if (act === "publish") return publish();
    if (act === "retry") { location.reload(); return; }
    if (act === "reload") { try { localStorage.removeItem(DRAFT_KEY); } catch (x) {} location.reload(); return; }
    if (act === "discard") {
      if (S.confirm !== "discard") { S.confirm = "discard"; bar.querySelector("[data-act=discard]").textContent = "Tap again to undo all"; return; }
      try { localStorage.removeItem(DRAFT_KEY); } catch (x) {}
      location.reload(); return;
    }
    if (act === "restock") { S.filter = { status: "preorder", collection: "", q: "" }; return; }
    if (act === "fstatus") { S.filter.status = el.getAttribute("data-v"); return render(); }
    if (act === "flip") {
      p = S.data.products.filter(function (x) { return x.id === el.getAttribute("data-id"); })[0];
      p.status = p.status === "onhand" ? "preorder" : "onhand";
      changed(p.name + ": " + (p.status === "onhand" ? "On hand" : "Pre-order"));
      return render();
    }
    if (act === "confirm-no") { S.confirm = ""; return render(); }
    // product form
    if (act === "p-later") { e.preventDefault(); return saveProduct(false); }
    if (act === "sz-add" || act === "sz-del" || act === "cw-add" || act === "cw-up" || act === "cw-del") {
      readProductForm(); p = S.form.p;
      var i = +el.getAttribute("data-i");
      if (act === "sz-add") p.sizes.push({ name: "", price: null });
      if (act === "sz-del") { p.sizes.splice(i, 1); if (!p.sizes.length) { p.price = null; delete p.sizes; } }
      if (act === "cw-add") p.colorways.push({ name: "", swatch: "#F4B6C5", image: "" });
      if (act === "cw-up") p.colorways.splice(i - 1, 0, p.colorways.splice(i, 1)[0]);
      if (act === "cw-del") dropPhoto(p.colorways.splice(i, 1)[0].image);
      return render();
    }
    if (act === "p-del") { S.confirm = "product"; return render(); }
    if (act === "p-del-yes") {
      var gone = S.data.products.filter(function (x) { return x.id === S.form.id; })[0];
      S.data.products = S.data.products.filter(function (x) { return x.id !== S.form.id; });
      changed("Delete " + gone.name);
      S.form = null; S.confirm = ""; go("products"); return publish();
    }
    // collections
    if (act === "c-up") { var ci = +el.getAttribute("data-i"), cs = S.data.collections; cs.splice(ci - 1, 0, cs.splice(ci, 1)[0]); changed("Reorder collections"); return render(); }
    if (act === "c-del") { S.confirm = "collection"; return render(); }
    if (act === "c-del-yes") {
      var c = S.form.c;
      S.data.collections = S.data.collections.filter(function (x) { return x.key !== S.form.id; });
      changed("Delete collection " + c.name);
      S.form = null; S.confirm = ""; go("collections"); return publish();
    }
    // events and stockists
    if (act === "e-del") { S.confirm = el.getAttribute("data-v"); return render(); }
    if (act === "e-del-yes") {
      var kind = S.form.kind, list = kind === "event" ? S.data.events : S.data.stockists;
      var name = list[+S.form.id].name;
      list.splice(+S.form.id, 1);
      changed("Delete " + (kind === "event" ? "pop-up " : "stockist ") + name);
      S.form = null; S.confirm = ""; go(kind === "event" ? "events" : "stockist"); return publish();
    }
    if (act === "ofilter") { S.ordersFilter = el.getAttribute("data-v"); return render(); }
    if (act === "orders-reload") { S.ordersErr = ""; S.orders = null; return loadOrders(); }
  });
  document.addEventListener("change", function (e) {
    var el = e.target;
    if (el.getAttribute("data-act") !== "ostatus") return;
    var ref = el.getAttribute("data-ref"), status = el.value;
    var o = S.orders.filter(function (x) { return x.ref === ref; })[0], before = o.status;
    o.status = status;
    api("orders/status", { ref: ref, status: status }).then(function () { toast(ref + " is now " + status + "."); })
      .catch(function (err) { o.status = before; toast(err.message, true); render(); });
  });

  window.addEventListener("hashchange", function () {
    var r = route();
    if (!S.form || S.form.id !== r.arg) { S.form = null; }
    S.confirm = "";
    render();
    window.scrollTo(0, 0);
  });
  window.addEventListener("beforeunload", function (e) {
    if (S.changes.length && Object.keys(S.photos).length) { e.preventDefault(); e.returnValue = ""; }
  });

  /* ---------- start ---------- */
  Promise.all([api("me"), api("data")]).then(function (res) {
    S.me = res[0];
    S.data = res[1].data; S.sha = res[1].sha;
    S.data.events = S.data.events || [];
    S.data.stockists = S.data.stockists || [];
    var d = loadDraft();
    if (d && d.changes && d.changes.length) {
      if (d.sha === S.sha) {
        S.data = d.data; S.photos = d.photos || {}; S.preview = d.preview || {}; S.changes = d.changes;
        toast("You have changes that aren't published yet.");
      } else {
        try { localStorage.removeItem(DRAFT_KEY); } catch (x) {}
        toast("The shop changed since your last visit, so your unpublished changes were cleared.", true);
      }
    }
    render();
    if (S.me.orders) loadOrders();
  }).catch(function (e) {
    app.innerHTML = '<div class="page"><h1>Can\'t open the admin</h1><p>' + esc(e.message) + '</p><button class="btn" data-act="retry">Try again</button></div>';
  });
})();
