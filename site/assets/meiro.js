/* Meiro Web SDK for Sample Bank.
 * Sends events to the CDP instance through the Web SDK source (slug "web-sdk") on ikigai.
 * The SDK also shows Web Banners that are enabled for this source in Pipes. */
(function () {
  "use strict";

  var BASE = "https://ikigai.eu2.pipes.meiro.io";
  var SLUG = "web-sdk";
  var PERSONA_KEY = "sb_web_persona";

  // ---- SDK bootstrap (same pattern as the other Meiro web demos) ----
  window.mpt = window.mpt || function () { (window.mpt.q = window.mpt.q || []).push(Array.prototype.slice.call(arguments)); };
  window.mpt("config", {
    collection_endpoint: BASE + "/collect/" + SLUG,
    link_tracking: { enabled: true },
    tracking_rules: { enabled: true }
  });
  window.mpt("consent", { storage_persistence: "granted", user_id: "granted", session_id: "granted" });

  var sdk = document.createElement("script");
  sdk.async = true;
  sdk.src = BASE + "/mpt.js";
  document.head.appendChild(sdk);

  // ---- Identity: never let one browser stitch two customers together ----
  function clearMeiro() {
    [window.localStorage, window.sessionStorage].forEach(function (store) {
      Object.keys(store).filter(function (k) { return k.indexOf("mpt") === 0; }).forEach(function (k) { store.removeItem(k); });
    });
    document.cookie.split(";").map(function (c) { return c.split("=")[0].trim(); })
      .filter(function (n) { return n.indexOf("mpt") === 0; })
      .forEach(function (n) {
        document.cookie = n + "=; max-age=0; path=/";
        document.cookie = n + "=; max-age=0; path=/; domain=" + location.hostname;
      });
  }

  function track(name, props) {
    window.mpt("event", name, props || {});
  }

  // ---- Session ----
  function currentPersona() {
    var id = null;
    try { id = window.localStorage.getItem(PERSONA_KEY); } catch (e) { id = null; }
    if (!id || !window.SB || !window.SB.PERSONAS) return null;
    for (var i = 0; i < window.SB.PERSONAS.length; i++) {
      if (window.SB.PERSONAS[i].id === id) return window.SB.PERSONAS[i];
    }
    return null;
  }

  function login(persona) {
    clearMeiro();
    window.localStorage.setItem(PERSONA_KEY, persona.id);
    track("login", {
      cif: persona.id,
      email: persona.email,
      phone: persona.phone,
      first_name: persona.first,
      full_name: persona.full,
      segment: persona.segment,
      language: "en",
      method: "password"
    });
  }

  function logout() {
    track("logout");
    window.localStorage.removeItem(PERSONA_KEY);
    clearMeiro();
  }

  // Screen views use the same event name as the mobile app.
  function screen(name) {
    track("screen_view", { name: name });
  }

  window.SBWeb = {
    track: track,
    screen: screen,
    login: login,
    logout: logout,
    currentPersona: currentPersona,
    clearMeiro: clearMeiro
  };
})();
