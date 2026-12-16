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
    window.mpt("resetIdentity");
    window.mpt("set", {});
  }

  function track(name, props) {
    // Events that change eligibility should reach Meiro before the next page view.
    var immediate = ["login", "logout", "loan_simulation_completed", "product_application_started", "transfer_completed"];
    if (immediate.indexOf(name) !== -1) return window.mpt("event", name, props || {}, { batch: false });
    return window.mpt("event", name, props || {});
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

  // Audience evaluation runs on page load. Wait briefly for the new login to
  // resolve before navigating, with a bounded fallback when the SDK is offline.
  function waitForLogin(persona) {
    var deadline = Date.now() + 5500;
    return new Promise(function (resolve) {
      var fallback = setTimeout(resolve, 5500);
      window.mpt("get", "user_id", function (id) {
        if (!id) return;
        var url = BASE + "/profile-api/assistant-context?identifier_type=user_id&identifier_value=" + encodeURIComponent(id);
        function poll() {
          if (Date.now() >= deadline) return;
          fetch(url, { cache: "no-store" }).then(function (response) {
            return response.ok ? response.json() : null;
          }).catch(function () { return null; }).then(function (profile) {
            var rows = profile && profile.attributes && profile.attributes.sample_bank_app_personalisation;
            var cif = rows && rows[0] && rows[0].cif;
            if ((Array.isArray(cif) ? cif[0] : cif) === persona.id) {
              clearTimeout(fallback);
              resolve();
            } else {
              setTimeout(poll, 650);
            }
          });
        }
        setTimeout(poll, 750);
      });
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
    waitForLogin: waitForLogin,
    logout: logout,
    currentPersona: currentPersona,
    clearMeiro: clearMeiro
  };
})();
