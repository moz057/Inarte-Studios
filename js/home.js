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
