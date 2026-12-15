/* HOME: "Besties' faves" as shop-by-type boxes, one per collection from data/products.js.
   Each box: a photo on the left (a best seller from that collection when there is one) and the type's name. */
(function () {
  "use strict";
  var I = window.INARTE, D = I.data;
  var list = document.getElementById("cats");
  if (!list) return;
  list.innerHTML = D.collections.map(function (c) {
    var inColl = D.products.filter(function (p) { return p.collection === c.key && p.colorways && p.colorways.length; });
    if (!inColl.length) return "";
    var p = inColl.filter(function (x) { return x.isBestSeller; })[0] || inColl[0];
    return '<li><a class="cat" href="catalog.html?collection=' + encodeURIComponent(c.key) + '">' +
      '<span class="cat__img">' + I.picture(p.colorways[0].image, { sizes: "(min-width: 1024px) 140px, 30vw", alt: "" }) + "</span>" +
      '<span class="cat__name">' + I.esc(c.name) + "</span></a></li>";
  }).join("");
})();

/* HOME: "Come say hi": the next pop-ups (today or later, soonest first, up to 3) and the stockists.
   Both lists are edited in /admin and live in data/products.js as "events" and "stockists". */
(function () {
  "use strict";
  var I = window.INARTE, D = I.data, esc = I.esc;
  var box = document.getElementById("finds");
  if (!box) return;
  var d = new Date();
  var today = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  var events = (D.events || []).filter(function (e) { return e.start && (e.end || e.start) >= today; })
    .sort(function (a, b) { return a.start < b.start ? -1 : 1; }).slice(0, 3);
  var stockists = D.stockists || [];
  function day(iso) {
    var p = iso.split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString("en-PH", { month: "short", day: "numeric" });
  }
  function when(e) { return e.end && e.end !== e.start ? day(e.start) + " to " + day(e.end) : day(e.start); }
  function link(url, text) {
    return /^https:\/\//.test(url || "") ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + text + "</a>" : text;
  }
  if (events.length) {
    document.getElementById("finds-events-list").innerHTML = events.map(function (e) {
      return '<li><span class="finds__date">' + esc(when(e)) + "</span>" +
        '<span class="finds__name">' + link(e.link, esc(e.name)) + "</span>" +
        '<span class="finds__where">' + esc([e.venue, e.city].filter(Boolean).join(", ")) + (e.hours ? " · " + esc(e.hours) : "") + "</span></li>";
    }).join("");
    document.getElementById("finds-events").hidden = false;
  }
  if (stockists.length) {
    document.getElementById("finds-stockists-list").innerHTML = stockists.map(function (s) {
      return '<li><span class="finds__name">' + link(s.link, esc(s.name)) + "</span>" +
        '<span class="finds__where">' + esc([s.address, s.city].filter(Boolean).join(", ")) + "</span></li>";
    }).join("");
    document.getElementById("finds-stockists").hidden = false;
  }
  if (events.length || stockists.length) box.hidden = false;
})();
