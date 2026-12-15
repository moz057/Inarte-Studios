/* CATALOG: filter chips (collection), status toggle, product grid, empty state.
   Filters live in the URL (?collection=wood&status=onhand) so links can be shared. */
(function () {
  "use strict";
  var I = window.INARTE, D = I.data;
  var chipsEl = document.getElementById("chips");
  var segEl = document.getElementById("status");
  var gridEl = document.getElementById("grid");
  var countEl = document.getElementById("count");
  var blurbEl = document.getElementById("coll-blurb");

  var params = new URLSearchParams(location.search);
  var state = {
    collection: params.get("collection") || "all",
    q: (params.get("q") || "").trim(),
    status: "all" // availability filter hidden for now; add the #status buttons back to catalog.html to turn it on
  };
  if (state.collection !== "all" && !D.collections.some(function (c) { return c.key === state.collection; })) state.collection = "all";
  if (["all", "onhand", "preorder"].indexOf(state.status) < 0) state.status = "all";

  chipsEl.innerHTML = [{ key: "all", name: "All" }].concat(D.collections).map(function (c) {
    return '<button class="chip" type="button" data-key="' + I.esc(c.key) + '">' + I.esc(c.name) + "</button>";
  }).join("");

  function syncUrl() {
    var q = new URLSearchParams();
    if (state.collection !== "all") q.set("collection", state.collection);
    if (state.status !== "all") q.set("status", state.status);
    if (state.q) q.set("q", state.q);
    var s = q.toString();
    history.replaceState(null, "", location.pathname + (s ? "?" + s : "") + location.hash);
    // remembered so "← Back to catalog" on a product returns to the same filter
    try { sessionStorage.setItem("inarte:catalog", s ? "?" + s : ""); } catch (e) {}
  }

  function render() {
    chipsEl.querySelectorAll(".chip").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.key === state.collection));
    });
    if (segEl) segEl.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.status === state.status));
    });
    var c = state.collection === "all" ? null : I.collectionOf(state.collection);
    blurbEl.innerHTML = c ? "<strong>" + I.esc(c.name) + ":</strong> " + I.text(c.blurb) : "";
    blurbEl.hidden = !c;

    // One card per color. On-hand pieces first (ready to ship), then pre-order; data order inside each group
    var list = [];
    var words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    D.products.forEach(function (p) {
      if (state.collection !== "all" && p.collection !== state.collection) return;
      var coll = I.collectionOf(p.collection);
      var base = [p.name, p.category, coll ? coll.name : ""].join(" ").toLowerCase();
      p.colorways.forEach(function (cw, k) {
        var st = I.statusOf(p, cw);
        var hay = base + " " + String(cw.name).toLowerCase();
        if (words.some(function (w) { return hay.indexOf(w) < 0; })) return;
        if (state.status === "all" || st === state.status) list.push({ p: p, k: k, st: st });
      });
    });
    list.sort(function (a, b) { return (a.st === "onhand" ? 0 : 1) - (b.st === "onhand" ? 0 : 1); });
    countEl.textContent = list.length + (list.length === 1 ? " piece" : " pieces") + (state.q ? " for \u201c" + state.q + "\u201d" : "");
    qEl.hidden = !state.q;
    if (!list.length) {
      gridEl.className = "";
      gridEl.innerHTML = '<div class="empty"><h2>Nothing here yet, bestie</h2>' +
        "<p>No pieces match this filter right now. New drops are announced on Instagram first.</p>" +
        '<button class="btn btn--primary" type="button" id="view-all">View all</button></div>';
      document.getElementById("view-all").addEventListener("click", function () {
        state.collection = "all"; state.status = "all"; state.q = ""; syncUrl(); render();
        chipsEl.querySelector(".chip").focus();
      });
    } else {
      gridEl.className = "grid";
      gridEl.innerHTML = list.map(function (x) { return I.card(x.p, x.k); }).join("");
    }
  }

  // "Clear search" link next to the count
  var qEl = document.createElement("button");
  qEl.type = "button"; qEl.className = "q-clear"; qEl.textContent = "Clear search"; qEl.hidden = true;
  countEl.insertAdjacentElement("afterend", qEl);
  qEl.addEventListener("click", function () {
    state.q = ""; var hq = document.getElementById("hsearch-q"); if (hq) hq.value = "";
    syncUrl(); render();
  });

  chipsEl.addEventListener("click", function (e) {
    var b = e.target.closest(".chip"); if (!b) return;
    state.collection = b.dataset.key; syncUrl(); render();
  });
  if (segEl) segEl.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    state.status = b.dataset.status; syncUrl(); render();
  });

  syncUrl();
  render();
  // bring the active chip into view on small screens
  var active = chipsEl.querySelector('[aria-pressed="true"]');
  if (active && state.collection !== "all") chipsEl.scrollLeft = active.offsetLeft - 16;
})();
