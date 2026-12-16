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
})();
