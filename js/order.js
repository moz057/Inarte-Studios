/* ORDER PAGE: order.html[?id=<product>&color=<name>&size=<name>]
   - keeps the order list in localStorage ("inarte:order") so it survives
     going back to the catalog to add more pieces
   - sends the order to INARTE_CONFIG.orderEndpoint (a Google Apps Script web
     app, see tools/order-apps-script.gs), which adds a row to a Google Sheet
     and emails the shop. If no endpoint is set, it runs in preview mode.
   ========================================================================== */
(function () {
  "use strict";
  var I = window.INARTE, D = I.data, esc = I.esc;
  var KEY = "inarte:order";
  var endpoint = (window.INARTE_CONFIG || {}).orderEndpoint || "";

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} document.dispatchEvent(new Event("inarte:cart")); }
  function product(id) { return D.products.filter(function (p) { return p.id === id; })[0]; }
  function colorway(p, name) { return p.colorways.filter(function (c) { return c.name === name; })[0] || p.colorways[0]; }
  function sizeOf(p, cw, name) { var s = I.sizesOf(p, cw); return s.filter(function (x) { return x.name === name; })[0] || s[0]; }
  function resolve(it) {
    var p = product(it.id); if (!p) return null;
    var cw = colorway(p, it.color), sz = sizeOf(p, cw, it.size);
    return { p: p, cw: cw, sz: sz, qty: Math.max(1, Math.min(20, it.qty | 0 || 1)) };
  }
  function label(r) { return r.p.name + " · " + r.cw.name + (r.sz.name ? " · " + r.sz.name : ""); }

  var items = load().filter(resolve);

  /* ---------- Add from a product page link ---------- */
  function add(id, color, size) {
    var p = product(id); if (!p) return;
    var cw = colorway(p, color), sz = sizeOf(p, cw, size);
    var same = items.filter(function (x) { return x.id === id && x.color === cw.name && (x.size || "") === sz.name; })[0];
    if (same) same.qty = Math.min(20, (same.qty || 1) + 1);
    else items.push({ id: id, color: cw.name, size: sz.name, qty: 1 });
    save(items);
  }
  var q = new URLSearchParams(location.search);
  if (q.get("id")) { add(q.get("id"), q.get("color"), q.get("size") || ""); history.replaceState(null, "", location.pathname); }

  /* ---------- List ---------- */
  var listEl = document.getElementById("ord-list");
  var dlg;
  var totalEl = document.getElementById("ord-total");
  function total() { return items.reduce(function (s, it) { var r = resolve(it); return s + (r && typeof r.sz.price === "number" ? r.sz.price * r.qty : 0); }, 0); }
  function render() {
    if (!items.length) {
      listEl.innerHTML = '<div class="empty"><h2>Your bag is empty</h2><p>Tap <strong>Add to bag</strong> on any piece in the catalog.</p><a class="btn btn--primary" href="catalog.html">Shop the catalog</a></div>';
    } else {
      listEl.innerHTML = '<ul class="ord__list">' + items.map(function (it, i) {
        var r = resolve(it);
        return '<li class="ord__item">' +
          '<a class="ord__thumb" href="product.html?id=' + encodeURIComponent(r.p.id) + "&amp;color=" + encodeURIComponent(r.cw.name) + '">' +
            '<img src="' + esc(r.cw.image) + '-400.jpg" width="72" height="72" alt=""></a>' +
          '<div class="ord__info"><strong>' + esc(r.cw.name) + "</strong><span>" + esc(r.p.name) + (r.sz.name ? " · " + esc(r.sz.name) : "") + "</span>" +
            '<span class="ord__price">' + I.price(r.sz.price) + "</span></div>" +
          '<div class="qty" role="group" aria-label="Quantity of ' + esc(label(r)) + '">' +
            '<button type="button" data-dec="' + i + '" aria-label="One less">−</button><output>' + r.qty + "</output>" +
            '<button type="button" data-inc="' + i + '" aria-label="One more">+</button></div>' +
          '<button class="ord__rm" type="button" data-rm="' + i + '">Remove</button>' +
        "</li>";
      }).join("") + "</ul>";
    }
    totalEl.innerHTML = I.price(total());
    document.getElementById("ord-bar").hidden = !items.length;
  }
  listEl.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.rm) items.splice(+b.dataset.rm, 1);
    else if (b.dataset.inc) items[+b.dataset.inc].qty = Math.min(20, (items[+b.dataset.inc].qty || 1) + 1);
    else if (b.dataset.dec) { var it = items[+b.dataset.dec]; it.qty = (it.qty || 1) - 1; if (it.qty < 1) items.splice(+b.dataset.dec, 1); }
    save(items); render();
  });

  /* ---------- Details pop-up (only once the bag has pieces) ---------- */
  dlg = document.getElementById("ord-dlg"); var openBtn = document.getElementById("ord-open");
  openBtn.addEventListener("click", function () {
    if (!items.length) return;
    document.getElementById("ord-total2").innerHTML = I.price(total());
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    document.body.classList.add("is-locked");
    setTimeout(function () { document.getElementById("f-name").focus(); }, 30);
  });
  document.getElementById("ord-close").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("close", function () { document.body.classList.remove("is-locked"); openBtn.focus(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); }); // tap outside
  render();

  /* ---------- Submit ---------- */
  var form = document.getElementById("ord-form"), err = document.getElementById("ord-err"), btn = document.getElementById("ord-submit");
  function fail(msg, el) { err.textContent = msg; err.hidden = false; if (el) el.focus(); }
  form.addEventListener("submit", function (e) {
    e.preventDefault(); err.hidden = true;
    if (!items.length) return fail("Your bag is empty.");
    var bad = form.querySelector("input:invalid, textarea:invalid");
    form.querySelectorAll("input, textarea").forEach(function (f) { f.setAttribute("aria-invalid", String(!f.checkValidity())); });
    if (bad) return fail(bad.type === "email" && bad.value ? "Please check your email address." : "Please fill in " + bad.labels[0].childNodes[0].textContent.trim().toLowerCase() + ".", bad);

    var ref = "IN-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
    var lines = items.map(function (it) { var r = resolve(it); return r.qty + " × " + label(r) + " (" + I.priceText(r.sz.price) + ")"; });
    var data = new URLSearchParams();
    data.set("ref", ref);
    ["name", "phone", "email", "social", "address", "notes", "website"].forEach(function (k) { data.set(k, (form.elements[k].value || "").trim()); });
    data.set("items", lines.join("\n"));
    data.set("total", I.priceText(total()));

    function done(preview) {
      document.getElementById("done-ref").textContent = ref;
      document.getElementById("done-preview").hidden = !preview;
      document.getElementById("done-summary").innerHTML = "<ul>" + lines.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul><p>Total: <strong>" + esc(I.priceText(total())) + "</strong> plus shipping</p>";
      items = []; save(items);
      dlg.close();
      document.getElementById("ord-bag").hidden = true;
      var d = document.getElementById("ord-done"); d.hidden = false; d.focus(); window.scrollTo(0, 0);
    }
    if (!endpoint) { done(true); return; }
    btn.disabled = true; btn.textContent = "Sending…";
    // Apps Script web apps don't send CORS headers, so the response can't be read: a network success counts as sent.
    fetch(endpoint, { method: "POST", mode: "no-cors", body: data })
      .then(function () { done(false); })
      .catch(function () { fail("We couldn’t send your order. Check your connection and try again, or DM us on Instagram."); })
      .then(function () { btn.disabled = false; btn.textContent = "Send my order"; });
  });
})();
