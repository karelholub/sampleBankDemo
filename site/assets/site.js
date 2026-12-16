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

  var page = location.pathname.split("/").pop() || "index.html";
  var menu = document.querySelector(".menu");
  if (menu) {
    var nav = document.getElementById("navigation");
    function toggleMenu(show) {
      menu.setAttribute("aria-expanded", String(show));
      nav.classList.toggle("open", show);
    }
    function highlight() {
      var here = page + location.hash;
      var links = Array.from(nav.querySelectorAll("a"));
      var active = links.find(function (link) { return link.getAttribute("href") === here; });
      links.forEach(function (link) {
        link.classList.toggle("is-active", active ? link === active : link.getAttribute("href") === page);
      });
    }
    highlight();
    window.addEventListener("hashchange", highlight);
    menu.addEventListener("click", function () { toggleMenu(!nav.classList.contains("open")); });
    nav.addEventListener("click", function () { toggleMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { toggleMenu(false); menu.focus(); }
    });
  }

  var chat = document.getElementById("chat");
  if (chat) chat.addEventListener("click", function () { window.SBMaria.open(); });

  var hero = document.querySelector(".hero");
  if (hero) {
    var story = hero.querySelector(".story");
    var original = story.cloneNode(true);
    var slides = [
      { photo: "hero" },
      { photo: "family", label: "Family banking", title: "A place to<br>call home<span>.</span>",
        text: "Estimate your monthly mortgage payments and pick up your application where you left off.",
        action: "Explore home loans", target: "#home" },
      { photo: "business", label: "Business banking", title: "Make every<br>sale count<span>.</span>",
        text: "Accept QR payments and keep an eye on daily sales, wherever your business takes you.",
        action: "Explore QR Pay", target: "#payments" }
    ];
    var index = 0;
    hero.querySelectorAll(".controls button").forEach(function (button, i) {
      button.addEventListener("click", function () {
        index = (index + (i ? 1 : -1) + slides.length) % slides.length;
        var slide = slides[index];
        hero.querySelector(".scene").src = "assets/img/" + slide.photo + ".webp";
        hero.classList.toggle("alternate", index !== 0);
        story.innerHTML = original.innerHTML;
        if (index) {
          story.querySelector(".kicker").textContent = slide.label;
          story.querySelector("h1").innerHTML = slide.title;
          story.querySelector(".intro").textContent = slide.text;
          story.querySelector("a").firstChild.nodeValue = slide.action + " ";
          story.querySelector("a").href = "products.html" + slide.target;
        }
        hero.querySelectorAll(".progress i").forEach(function (bar, n) {
          bar.classList.toggle("current", index === n);
        });
      });
    });
  }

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
