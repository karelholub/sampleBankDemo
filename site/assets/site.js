/* Shared behaviour for the public pages and the services pages. */
(function () {
  "use strict";

  // Fill icons from data.js: <span data-icon="transfer"></span>
  document.querySelectorAll("[data-icon]").forEach(function (el) {
    var svg = window.SB && window.SB.ICON && window.SB.ICON[el.getAttribute("data-icon")];
    if (svg) el.innerHTML = svg;
  });

  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Mark the current section in the top nav.
  var page = (location.pathname.split("/").pop() || "index.html");
  document.querySelectorAll(".topnav nav a").forEach(function (a) {
    var target = (a.getAttribute("href") || "").split("#")[0];
    if (target === page) a.classList.add("is-active");
  });

  // Public pages send a screen_view, the same event the mobile app sends.
  var titles = { "index.html": "Home", "products.html": "Products", "login.html": "Login" };
  if (window.SBWeb && titles[page]) window.SBWeb.screen("Web · " + titles[page]);
  // Logged-in demo customers see products ranked from their profile, with links into the services site.
  var rec = document.getElementById("recommended");
  if (rec) {
    window.addEventListener("load", function () {
      if (!(window.SBWeb && SBWeb.currentPersona() && window.SBMaria && window.SB)) return;
      SBMaria.profile().then(function (p) {
        if (!p) return;
        var PERS = "sample_bank_app_personalisation", CTX = "sample_bank_assistant_context";
        function num(a, d) {
          var arr = p.attrs[a];
          var v = arr && arr[0] ? arr[0][d] : undefined;
          var n = parseFloat(Array.isArray(v) ? v[0] : v);
          return isNaN(n) ? 0 : n;
        }
        var picks = [];
        if (num(PERS, "last_simulation_amount") > 0) picks.push("mortgage");
        if (num(CTX, "cc_views") > 0) picks.push("card");
        if (num(CTX, "deposit_views") > 0 && num(CTX, "deposit_opened") === 0) picks.push("deposit");
        if (num(CTX, "qr_payments_30d") > 0) picks.push("qr");
        picks = picks.concat(["card", "deposit", "mortgage", "qr"]).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 3);
        var box = document.getElementById("recommended-cards");
        box.innerHTML = picks.map(function (id) {
          var o = SB.OFFERS.filter(function (x) { return x.id === id; })[0];
          var href = SBMaria.routeUrl(id === "card" ? "card" : id === "deposit" ? "deposit" : id === "mortgage" ? "mortgage" : "bills");
          return '<div class="card feature"><span class="tag">' + o.tag + '</span><h3 style="margin-top:10px;">' + o.title + '</h3>' +
            '<p>' + o.benefit + '</p><a class="btn btn-secondary" href="' + href + '">' + o.cta + '</a></div>';
        }).join("");
        rec.hidden = false;
      });
    });
  }
})();
