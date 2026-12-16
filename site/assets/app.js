/* Post-login services site for Sample Bank.
 * Every page calls init(): it needs a logged-in demo customer, draws the shell, and runs the page renderer named in <body data-page>. */
(function () {
  "use strict";

  var persona = window.SBWeb && SBWeb.currentPersona();
  if (!persona) {
    location.replace("../login.html");
    return;
  }

  var ICON = SB.ICON;
  var page = document.body.getAttribute("data-page");
  var now = Date.now();

  // ---- helpers ----
  function esc(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function balanceKey() { return "sb_web_balance_" + persona.id; }
  function txKey() { return "sb_web_tx_" + persona.id; }
  function hideKey() { return "sb_web_hide_balance"; }

  function getBalance() {
    var v = window.localStorage.getItem(balanceKey());
    return v === null ? persona.balance : parseFloat(v);
  }
  function setBalance(v) { window.localStorage.setItem(balanceKey(), String(Math.round(v * 100) / 100)); }
  function getCustomTx() {
    try { return JSON.parse(window.localStorage.getItem(txKey()) || "[]"); } catch (e) { return []; }
  }
  function allTransactions() {
    var seeds = (SB.SEED_TX[persona.first] || []).map(function (t) {
      return { title: t.title, sub: t.sub, amount: t.amount, when: now - t.hours * 3600 * 1000, icon: t.icon };
    });
    return getCustomTx().concat(seeds).sort(function (a, b) { return b.when - a.when; });
  }
  function relTime(when) {
    var h = Math.round((now - when) / 3600000);
    if (h < 1) return "Just now";
    if (h < 24) return h + " h ago";
    return Math.round(h / 24) + " d ago";
  }
  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg;
    t.style.display = "block";
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.style.display = "none"; }, 3200);
  }
  function hidden() { return window.localStorage.getItem(hideKey()) === "1"; }

  // ---- shell ----
  var tabs = [
    { id: "home", label: "Home", href: "home.html", icon: "home" },
    { id: "transfer", label: "Transfer", href: "transfer.html", icon: "transfer" },
    { id: "offers", label: "Offers", href: "offers.html", icon: "tag" },
    { id: "account", label: "Profile", href: "account.html", icon: "person" }
  ];

  function drawShell() {
    var top = document.getElementById("top");
    top.className = "app-top";
    top.innerHTML =
      '<div class="app-top-inner">' +
        '<div class="app-bar">' +
          '<a class="logo logo--light" href="home.html"><span class="logo-mark">' + ICON.logo + '</span>Sample Bank</a>' +
          '<span class="spacer"></span>' +
          '<a class="avatar-chip" href="account.html" aria-label="Profile">' + esc(persona.initials) + '</a>' +
        '</div>' +
        '<p class="greeting">' + greeting() + ',</p>' +
        '<p class="greeting-name">' + esc(persona.full) + '</p>' +
      '</div>';

    var bar = document.createElement("nav");
    bar.className = "tabbar";
    bar.setAttribute("aria-label", "Sections");
    bar.innerHTML = '<div class="tabbar-inner">' + tabs.map(function (t) {
      return '<a class="tab' + (t.id === page ? ' is-active' : '') + '" href="' + t.href + '">' + ICON[t.icon] + esc(t.label) + '</a>';
    }).join("") + '</div>';
    document.body.appendChild(bar);

    var t = document.createElement("div");
    t.className = "toast";
    t.id = "toast";
    t.setAttribute("role", "status");
    document.body.appendChild(t);
  }

  function greeting() {
    var h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  }

  // ---- pages ----
  function accountCard() {
    var shown = hidden() ? "••••••" : SB.fmt(getBalance());
    return '<section class="card card--header account-card" style="margin-bottom:20px;">' +
      '<div class="acct-top"><span class="acct-label">Standard Savings</span>' +
      '<button class="hide-balance" id="toggle-balance" type="button">' + (hidden() ? "Show" : "Hide") + ' balance</button></div>' +
      '<div class="acct-num">' + esc(persona.account) + '</div>' +
      '<div class="acct-bal" id="balance">' + shown + '</div>' +
      '</section>';
  }

  function bindBalanceToggle() {
    var btn = document.getElementById("toggle-balance");
    if (!btn) return;
    btn.addEventListener("click", function () {
      window.localStorage.setItem(hideKey(), hidden() ? "0" : "1");
      document.getElementById("balance").textContent = hidden() ? "••••••" : SB.fmt(getBalance());
      btn.textContent = (hidden() ? "Show" : "Hide") + " balance";
    });
  }

  function txRows(list) {
    return list.map(function (t) {
      var credit = t.amount > 0;
      return '<div class="tx-row">' +
        '<span class="tx-icon">' + (ICON[t.icon] || ICON.transfer) + '</span>' +
        '<div class="tx-main"><div class="tx-title">' + esc(t.title) + '</div>' +
        '<div class="tx-sub">' + esc(t.sub) + ' · ' + relTime(t.when) + '</div></div>' +
        '<div class="tx-amount' + (credit ? ' credit' : '') + '">' + (credit ? '+' : '') + SB.fmt(t.amount) + '</div>' +
        '</div>';
    }).join("");
  }

  // ---- Personal ranking from the Maria assistant-context profile ----
  function attr(p, a, d) {
    var arr = p.attrs[a];
    if (!arr || !arr[0]) return undefined;
    var v = arr[0][d];
    return Array.isArray(v) ? v[0] : v;
  }
  function num(p, a, d) {
    var n = parseFloat(attr(p, a, d));
    return isNaN(n) ? 0 : n;
  }

  function rankOffers(p) {
    var PERS = "sample_bank_app_personalisation", CTX = "sample_bank_assistant_context";
    var seg = attr(p, PERS, "segment");
    var first = [];
    if (num(p, PERS, "last_simulation_amount") > 0) first.push("mortgage");
    if (num(p, CTX, "deposit_views") > 0 && num(p, CTX, "deposit_opened") === 0) first.push("deposit");
    if (num(p, CTX, "cc_views") > 0) first.push("card");
    if (num(p, CTX, "qr_payments_30d") > 0) first.push("qr");
    if (seg === "Gold" || persona.balance >= 250000) first.push("priority");
    var rest = SB.OFFERS.map(function (o) { return o.id; }).filter(function (id) { return first.indexOf(id) === -1; });
    return first.concat(rest).map(function (id) {
      return SB.OFFERS.filter(function (o) { return o.id === id; })[0];
    });
  }

  // Mortgage and Priority have their own targeted Meiro placement on Home.
  function dashboardOffers(list) {
    return list.filter(function (o) {
      return o.id !== "mortgage" && o.id !== "priority";
    }).slice(0, 2).map(offerCard).join("");
  }

  function personalise(p) {
    var box = document.getElementById("for-you-offers");
    var rating = num(p, "sample_bank_assistant_context", "last_rating");
    if (rating > 0 && rating <= 3) {
      box.closest("section").hidden = true;
      return;
    }
    box.innerHTML = dashboardOffers(rankOffers(p));
    bindOffers(box);
  }

  function bindBannerActions() {
    var details = document.getElementById("priority-details");
    bindOffers(details);
    details.querySelector("[data-offer-cta]").addEventListener("click", function () { details.close(); });
    function openAction() {
      var action = location.hash;
      if (["#care", "#priority", "#benefits"].indexOf(action) < 0) return;
      history.replaceState(null, "", location.pathname + location.search);
      if (action === "#care") {
        SBMaria.open("care");
      } else {
        document.getElementById("priority-title").textContent =
          action === "#benefits" ? "Your Priority benefits" : "Explore Priority Banking";
        details.showModal();
      }
    }
    window.addEventListener("hashchange", openAction);
    window.addEventListener("load", openAction);
  }

  function renderHome(main) {
    bindBannerActions();
    var offers = dashboardOffers(SB.OFFERS);
    var recent = allTransactions().slice(0, 4);
    main.innerHTML =
      '<div class="app-grid">' +
        '<div class="app-stack">' +
          accountCard() +
          '<div class="quick-actions card" style="padding:18px 12px;">' +
            quick("transfer", "Transfer", "transfer.html") +
            quick("bills", "Pay bills", "bills.html") +
            quick("card", "Cards", "cards.html") +
            quick("home", "Mortgage", "mortgage.html") +
          '</div>' +
          '<section class="card">' +
            '<div class="section-title"><h3>Recent activity</h3></div>' +
            txRows(recent) +
          '</section>' +
        '</div>' +
        '<div class="app-stack">' +
          '<section class="card"><div class="section-title"><h3>For you</h3><a href="offers.html">See all</a></div><div id="for-you-offers">' + offers + '</div></section>' +
        '</div>' +
      '</div>';
    bindBalanceToggle();
    bindOffers(main);
    // maria.js loads after this script, so ask for the profile once every script has loaded.
    window.addEventListener("load", function () {
      if (window.SBMaria && SBMaria.profile) SBMaria.profile().then(function (p) { if (p) personalise(p); });
    });
    main.querySelectorAll(".quick[data-toast]").forEach(function (q) {
      q.addEventListener("click", function (e) { e.preventDefault(); toast(q.getAttribute("data-toast")); });
    });
  }

  function quick(icon, label, href) {
    var toastMsg = href === "#" ? label + " is available in the mobile app demo." : "";
    return '<a class="quick" href="' + href + '"' + (toastMsg ? ' data-toast="' + esc(toastMsg) + '"' : '') + '>' +
      '<span class="quick-icon">' + ICON[icon] + '</span>' + esc(label) + '</a>';
  }

  function offerCard(o) {
    return '<div class="offer" data-offer="' + o.id + '" style="padding:14px 0;border-top:1px solid rgba(0,0,0,0.06);">' +
      '<span class="tag">' + esc(o.tag) + '</span>' +
      '<div class="offer-title">' + esc(o.title) + '</div>' +
      '<div class="offer-benefit">' + esc(o.benefit) + '</div>' +
      '<button class="btn btn-secondary" type="button" data-offer-cta="' + o.id + '">' + esc(o.cta) + '</button>' +
      '</div>';
  }

  function bindOffers(main) {
    main.querySelectorAll("[data-offer-cta]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-offer-cta");
        var o = SB.OFFERS.filter(function (x) { return x.id === id; })[0];
        SBWeb.track("offer_clicked", { offer_id: id, offer_tag: o.tag, page: page });
        if (id === "mortgage") { location.href = "mortgage.html"; return; }
        if (id === "card") { location.href = "cards.html"; return; }
        if (id === "deposit") { location.href = "deposits.html"; return; }
        var p = SB.PRODUCT_MAP[id];
        if (id === "priority" && p) {
          var ref = "REQ" + String(Date.now()).slice(-8);
          var key = requestsKey();
          var list = JSON.parse(window.localStorage.getItem(key) || "[]");
          list.unshift({ ref: ref, product: p.name, when: Date.now() });
          window.localStorage.setItem(key, JSON.stringify(list.slice(0, 10)));
          SBWeb.track("product_application_started", { product: p.product, product_name: p.name, request_id: ref });
          toast("Callback requested for " + p.name + ". Reference " + ref + ".");
          return;
        }
        if (p) {
          SBWeb.track("product_application_started", { product: p.product, product_name: p.name });
          toast("Application started for " + p.name + ". Demo only.");
          return;
        }
        toast("Thanks. " + o.tag + " is a demo offer, so nothing else happens here.");
      });
    });
  }

  // product_viewed once per offer, when it is at least 60% on screen
  function watchProducts() {
    if (!("IntersectionObserver" in window)) return;
    var seen = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var p = SB.PRODUCT_MAP[e.target.id];
        if (e.isIntersecting && p && !seen[e.target.id]) {
          seen[e.target.id] = true;
          SBWeb.track("product_viewed", { product: p.product, product_name: p.name });
        }
      });
    }, { threshold: 0.6 });
    document.querySelectorAll("#main section.card[id]").forEach(function (s) { io.observe(s); });
  }

  function renderOffers(main) {
    main.innerHTML =
      '<div class="section-title" style="margin-bottom:16px;"><h3 style="font-size:22px;">Offers for you</h3></div>' +
      '<div class="grid-2">' + SB.OFFERS.map(function (o) {
        return '<section class="card" id="' + o.id + '" style="display:flex;flex-direction:column;gap:10px;">' + offerCard(o).replace('class="offer"', 'class="offer" style="border:0;padding:0;"') + '</section>';
      }).join("") + '</div>';
    bindOffers(main);
    watchProducts();
    window.addEventListener("load", function () {
      if (!(window.SBMaria && SBMaria.profile)) return;
      SBMaria.profile().then(function (p) {
        if (!p) return;
        var grid = main.querySelector(".grid-2");
        if (!grid) return;
        rankOffers(p).forEach(function (o) {
          var el = document.getElementById(o.id);
          if (el && el.parentNode === grid) grid.appendChild(el);
        });
        var note = document.createElement("p");
        note.className = "muted";
        note.style.cssText = "margin:16px 0 0;font-size:13px;";
        note.textContent = "Ranked for you from your recent activity.";
        grid.parentNode.insertBefore(note, grid.nextSibling);
      });
    });
    if (location.hash) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView({ block: "center" });
    }
  }

  // ---- Cards and term deposit ----
  function renderCards(main) {
    var p = SB.PRODUCT_MAP.card;
    main.innerHTML =
      '<div class="app-grid">' +
        '<div class="app-stack">' + accountCard() +
          '<section class="card"><div class="section-title"><h3>Credit cards</h3></div>' +
            '<div class="card card--header" style="padding:18px;border-radius:16px;margin-bottom:14px;">' +
              '<div class="acct-top"><span class="acct-label">Sample Bank Platinum</span><span class="tag" style="background:rgba(255,255,255,0.2);color:#fff;">No annual fee</span></div>' +
              '<div class="acct-num" style="margin-top:14px;">•••• •••• •••• 6621</div>' +
              '<div style="margin-top:12px;font-size:13px;opacity:0.9;">10% cashback on your first purchase</div>' +
            '</div>' +
            '<p class="muted" style="margin:0 0 14px;">Decision in five minutes. Your details are already filled in.</p>' +
            '<button class="btn btn-primary btn-block" id="cc-apply" type="button">Apply for this card</button>' +
          '</section>' +
        '</div>' +
        '<div class="app-stack">' +
          '<section class="card"><div class="section-title"><h3>Good to know</h3></div>' +
            '<p class="muted" style="margin:0 0 10px;font-size:14px;">No annual fee, ever. 0% installments for up to 12 months on selected purchases.</p>' +
            '<p class="muted" style="margin:0;font-size:14px;">Demo only. Nothing is submitted.</p>' +
          '</section>' +
        '</div>' +
      '</div>';
    bindBalanceToggle();
    SBWeb.track("product_viewed", { product: p.product, product_name: p.name });
    document.getElementById("cc-apply").addEventListener("click", function () {
      SBWeb.track("product_application_started", { product: p.product, product_name: p.name });
      toast("Application started for " + p.name + ". Demo only.");
    });
  }

  function renderDeposits(main) {
    var p = SB.PRODUCT_MAP.deposit;
    main.innerHTML =
      '<div class="app-grid">' +
        '<div class="app-stack">' + accountCard() +
          '<section class="card"><div class="section-title"><h3>Online term deposit</h3></div>' +
            '<div class="form-row"><label for="dep-amount">Amount (USD, from $500)</label><input id="dep-amount" inputmode="decimal" value="10000"></div>' +
            '<div class="form-row"><label for="dep-term">Term</label><select id="dep-term"><option value="6">6 months</option><option value="12" selected>12 months</option><option value="24">24 months</option></select></div>' +
            '<p class="muted" style="font-size:13px;margin:-4px 0 14px;">Up to 4.50% APY on a 12-month term. Deposit insured.</p>' +
            '<button class="btn btn-primary btn-block" id="dep-open" type="button">Open deposit</button>' +
          '</section>' +
        '</div>' +
        '<div class="app-stack">' +
          '<section class="card"><div class="section-title"><h3>Projected interest</h3></div><div id="dep-result"></div></section>' +
        '</div>' +
      '</div>';
    bindBalanceToggle();
    SBWeb.track("product_viewed", { product: p.product, product_name: p.name });
    var rates = { 6: 0.0425, 12: 0.045, 24: 0.0435 };
    function show() {
      var amt = parseFloat(document.getElementById("dep-amount").value.replace(/,/g, "")) || 0;
      var term = parseInt(document.getElementById("dep-term").value, 10);
      var interest = amt * rates[term] * term / 12;
      document.getElementById("dep-result").innerHTML =
        '<div class="acct-bal" style="color:#141A2B;">' + SB.fmt(Math.round(interest * 100) / 100) + '</div>' +
        '<p class="muted" style="margin:8px 0 0;font-size:14px;">Interest on ' + SB.fmt(amt) + ' over ' + term + ' months at ' + (rates[term] * 100).toFixed(2) + '% a year.</p>';
    }
    show();
    document.getElementById("dep-amount").addEventListener("input", show);
    document.getElementById("dep-term").addEventListener("change", show);
    document.getElementById("dep-open").addEventListener("click", function () {
      var amt = parseFloat(document.getElementById("dep-amount").value.replace(/,/g, "")) || 0;
      if (amt < 500) return toast("The minimum deposit is $500.");
      if (amt > getBalance()) return toast("That is more than your balance.");
      setBalance(getBalance() - amt);
      pushTx({ title: "Term deposit opened", sub: "Online term deposit", amount: -amt, when: Date.now(), icon: "percent" });
      SBWeb.track("product_application_started", { product: p.product, product_name: p.name, amount: amt });
      toast("Deposit of " + SB.fmt(amt) + " opened. Demo only.");
      renderDeposits(main);
    });
  }

  // ---- Home loan calculator ----
  function simKey() { return "sb_web_sim_" + persona.id; }

  function renderMortgage(main) {
    var saved = null;
    try { saved = JSON.parse(window.localStorage.getItem(simKey()) || "null"); } catch (e) { saved = null; }
    var resume = location.hash === "#resume";
    var v = saved || { price: 350000, down: 20, years: 30 };
    function opts(list, current, suffix) {
      return list.map(function (x) { return '<option value="' + x + '"' + (x === current ? ' selected' : '') + '>' + x + suffix + '</option>'; }).join("");
    }
    main.innerHTML =
      '<div class="app-grid">' +
        '<div class="app-stack">' + accountCard() +
          '<section class="card"><div class="section-title"><h3>Home loan</h3></div>' +
            (resume ? '<div id="saved-estimate" role="status"></div>' : '') +
            (saved ? '<p class="muted" style="margin:0 0 12px;font-size:13px;">Your last calculation is pre-filled.</p>' : '') +
            '<div class="form-row"><label for="m-price">Property price (USD)</label><input id="m-price" inputmode="numeric" value="' + v.price + '"></div>' +
            '<div class="form-row"><label for="m-down">Down payment</label><select id="m-down">' + opts([10, 20, 30, 40], v.down, '%') + '</select></div>' +
            '<div class="form-row"><label for="m-years">Term</label><select id="m-years">' + opts([15, 20, 25, 30], v.years, ' years') + '</select></div>' +
            '<p class="muted" style="font-size:13px;margin:-4px 0 16px;">4.25% fixed for the first 3 years. No origination fee on loans above $300,000.</p>' +
            '<button class="btn btn-primary btn-block" id="m-save" type="button">Save calculation</button>' +
          '</section>' +
        '</div>' +
        '<div class="app-stack">' +
          '<section class="card"><div class="section-title"><h3>Your monthly payment</h3></div>' +
            '<div id="m-result"></div>' +
            '<button class="btn btn-secondary btn-block" id="m-continue" type="button" style="margin-top:14px;"' + (saved ? '' : ' disabled') + '>Continue application</button>' +
          '</section>' +
        '</div>' +
      '</div>';
    bindBalanceToggle();

    // Mobile simulations have a loan amount and term, but no property price or deposit.
    // Show the exact estimate separately; never infer missing values or overwrite edits.
    if (resume) {
      var estimate = document.getElementById("saved-estimate");
      estimate.textContent = "Checking your saved estimate…";
      var loadEstimate = function () {
        SBMaria.profile().then(function (profile) {
          if (!estimate.isConnected) return;
          var key = "sample_bank_app_personalisation";
          var valid = profile && attr(profile, key, "cif") === persona.id &&
            attr(profile, key, "last_simulation_type") === "mortgage";
          var amount = valid && num(profile, key, "last_simulation_amount");
          var months = valid && num(profile, key, "last_simulation_tenor_months");
          var payment = valid && num(profile, key, "last_simulation_installment");
          if (!(amount > 0 && months > 0 && payment > 0)) {
            estimate.textContent = saved ? "" : "We couldn’t retrieve your estimate. Enter your figures below to recalculate.";
            return;
          }
          estimate.textContent = "Saved estimate · " + SB.fmt(amount) + " over " + months +
            " months · " + SB.fmt(payment) + " per month";
          var apply = document.createElement("button");
          apply.className = "btn btn-primary";
          apply.textContent = "Continue with this estimate";
          apply.onclick = function () { startApplication(amount); apply.disabled = true; };
          estimate.appendChild(apply);
        });
      };
      if (window.SBMaria) loadEstimate();
      else window.addEventListener("load", loadEstimate, { once: true });
    }

    function figures() {
      var price = parseFloat(document.getElementById("m-price").value.replace(/,/g, "")) || 0;
      var down = parseFloat(document.getElementById("m-down").value);
      var years = parseInt(document.getElementById("m-years").value, 10);
      var amount = price * (1 - down / 100);
      var r = 0.0425 / 12, n = years * 12;
      var installment = amount > 0 ? amount * r / (1 - Math.pow(1 + r, -n)) : 0;
      return { price: price, down: down, years: years, amount: Math.round(amount), months: n, installment: Math.round(installment) };
    }
    function show() {
      var f = figures();
      document.getElementById("m-result").innerHTML =
        '<div class="acct-bal" style="color:var(--ink,#141A2B);">' + SB.fmt(f.installment) + ' <span style="font-size:15px;font-weight:600;color:#707787;">/ month</span></div>' +
        '<p class="muted" style="margin:10px 0 0;font-size:14px;">Loan of ' + SB.fmt(f.amount) + ' over ' + f.years + ' years at 4.25% fixed for 3 years.</p>';
    }
    show();
    ["m-price", "m-down", "m-years"].forEach(function (id) { document.getElementById(id).addEventListener("input", show); document.getElementById(id).addEventListener("change", show); });

    document.getElementById("m-save").addEventListener("click", function () {
      var f = figures();
      if (!(f.price > 0)) return toast("Enter a property price.");
      window.localStorage.setItem(simKey(), JSON.stringify({ price: f.price, down: f.down, years: f.years, installment: f.installment, amount: f.amount }));
      SBWeb.track("loan_simulation_completed", { loan_type: "mortgage", amount: f.amount, property_price: f.price,
        down_payment_pct: f.down, tenor_months: f.months, monthly_installment: f.installment, interest_rate: 4.25 });
      toast("Calculation saved. You can continue your application.");
      history.replaceState(null, "", location.pathname + location.search);
      renderMortgage(main);
    });

    function startApplication(amount) {
      SBWeb.track("product_application_started", { product: "mortgage", product_name: "Home Loan", amount: amount });
      toast("Application started. Demo only, nothing is submitted.");
    }
    var cont = document.getElementById("m-continue");
    if (cont) cont.addEventListener("click", function () {
      var s = JSON.parse(window.localStorage.getItem(simKey()) || "{}");
      startApplication(s.amount);
    });
  }

  // Review step before money moves: shows fee, total and a reference, then sends on confirm.
  function showTransferReview(t, main) {
    var total = t.amt + t.fee;
    var ref = "TRF" + String(Date.now()).slice(-8);
    var form = document.getElementById("transfer-form");
    var box = document.createElement("section");
    box.className = "card";
    box.id = "transfer-review";
    box.innerHTML =
      '<div class="section-title"><h3>Review transfer</h3></div>' +
      '<dl class="review">' +
        '<div><dt>To</dt><dd>' + esc(t.to) + '</dd></div>' +
        '<div><dt>Bank</dt><dd>' + esc(t.bank) + '</dd></div>' +
        '<div><dt>Amount</dt><dd>' + SB.fmt(t.amt) + '</dd></div>' +
        '<div><dt>Fee</dt><dd>' + (t.fee ? SB.fmt(t.fee) : 'Free') + '</dd></div>' +
        '<div><dt>Total</dt><dd><strong>' + SB.fmt(total) + '</strong></dd></div>' +
        '<div><dt>Reference</dt><dd>' + esc(t.ref || "None") + '</dd></div>' +
        '<div><dt>Transfer ID</dt><dd>' + ref + '</dd></div>' +
      '</dl>' +
      '<div class="pay-actions">' +
        '<button class="btn btn-secondary" type="button" id="transfer-edit">Edit</button>' +
        '<button class="btn btn-primary" type="button" id="transfer-confirm">Confirm and send</button>' +
      '</div>';
    form.parentNode.insertBefore(box, form.nextSibling);
    form.hidden = true;

    document.getElementById("transfer-edit").addEventListener("click", function () {
      box.remove();
      form.hidden = false;
    });
    document.getElementById("transfer-confirm").addEventListener("click", function () {
      if (total > getBalance()) return toast("Your balance changed. Please review the amount.");
      setBalance(getBalance() - total);
      var list = getCustomTx();
      list.unshift({ title: "Transfer to " + t.to, sub: (t.ref ? t.ref + " · " : "") + ref, amount: -t.amt, when: Date.now(), icon: "transfer" });
      window.localStorage.setItem(txKey(), JSON.stringify(list.slice(0, 20)));
      SBWeb.track("transfer_completed", { amount: t.amt, currency: "USD", transfer_type: t.own ? "Standard" : "Instant",
        beneficiary_bank: t.bank, beneficiary_name: t.to, is_own_bank: t.own, transfer_id: ref });
      toast("Transfer " + ref + " sent. " + SB.fmt(t.amt) + " to " + t.to + ".");
      renderTransfer(main);
    });
  }

  function renderTransfer(main) {
    var payees = SB.PAYEES.map(function (p) {
      return '<button class="payee" type="button" data-payee="' + esc(p.name) + '" data-bank="' + esc(p.bank) + '">' +
        '<span class="payee-dot">' + esc(p.name.charAt(0)) + '</span><span>' + esc(p.name) + '</span></button>';
    }).join("");
    main.innerHTML =
      '<div class="app-grid">' +
        '<div class="app-stack">' +
          accountCard() +
          '<section class="card"><div class="section-title"><h3>Saved payees</h3></div><div class="payees">' + payees + '</div></section>' +
          '<section class="card">' +
            '<div class="section-title"><h3>Send money</h3></div>' +
            '<div class="quick-amounts">' + [50, 100, 500].map(function (a) { return '<button type="button" class="chip" data-amt="' + a + '">$' + a + '</button>'; }).join("") + '</div>' +
            '<form id="transfer-form" novalidate>' +
              '<div class="form-row"><label for="to">Recipient name</label><input id="to" required maxlength="60" placeholder="e.g. Maple Trading Ltd"></div>' +
              '<div class="form-row"><label for="amount">Amount (USD)</label><input id="amount" inputmode="decimal" required placeholder="0.00"></div>' +
              '<div class="form-row"><label for="bank">Bank</label><select id="bank">' + SB.BANKS.map(function (b) { return '<option>' + esc(b) + '</option>'; }).join("") + '</select></div>' +
              '<div class="form-row"><label for="ref">Reference (optional)</label><input id="ref" maxlength="60" placeholder="Invoice 4021"></div>' +
              '<p class="muted" style="font-size:13px;margin:-4px 0 16px;">Sample Bank to Sample Bank is free. Instant transfers to other banks cost $1.</p>' +
              '<button class="btn btn-primary btn-block" type="submit">Send</button>' +
            '</form>' +
          '</section>' +
        '</div>' +
        '<div class="app-stack">' +
          '<section class="card"><div class="section-title"><h3>Recent activity</h3></div>' + txRows(allTransactions().slice(0, 3)) + '</section>' +
        '</div>' +
      '</div>';
    bindBalanceToggle();

    main.querySelectorAll("[data-payee]").forEach(function (b) {
      b.addEventListener("click", function () {
        document.getElementById("to").value = b.getAttribute("data-payee");
        document.getElementById("bank").value = b.getAttribute("data-bank");
        document.getElementById("amount").focus();
      });
    });
    main.querySelectorAll("[data-amt]").forEach(function (b) {
      b.addEventListener("click", function () { document.getElementById("amount").value = b.getAttribute("data-amt"); });
    });

    document.getElementById("transfer-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var to = document.getElementById("to").value.trim();
      var ref = document.getElementById("ref").value.trim();
      var amt = parseFloat(document.getElementById("amount").value.replace(/,/g, ""));
      var bank = document.getElementById("bank").value;
      var own = bank === "Sample Bank";
      var fee = own ? 0 : 1;
      if (!to) return toast("Add a recipient name.");
      if (!(amt > 0)) return toast("Enter an amount above $0.");
      if (amt + fee > getBalance()) return toast("That is more than your balance, including any fee.");

      showTransferReview({ to: to, amt: amt, bank: bank, own: own, fee: fee, ref: ref }, main);
    });
  }

  // ---- Pay: bills, autopay and QR ----
  function autopayKey() { return "sb_web_autopay_" + persona.id; }
  function autopayList() {
    try { return JSON.parse(window.localStorage.getItem(autopayKey()) || "[]"); } catch (e) { return []; }
  }
  function pushTx(item) {
    var list = getCustomTx();
    list.unshift(item);
    window.localStorage.setItem(txKey(), JSON.stringify(list.slice(0, 20)));
  }

  function renderBills(main) {
    var auto = autopayList();
    var billRows = SB.BILLERS.map(function (b) {
      var on = auto.indexOf(b.name) !== -1;
      return '<div class="tx-row">' +
        '<span class="tx-icon">' + ICON[b.icon] + '</span>' +
        '<div class="tx-main"><div class="tx-title">' + esc(b.name) + '</div>' +
        '<div class="tx-sub">Due ' + esc(b.due) + ' · ' + (on ? 'Autopay on' : 'Autopay off') + '</div></div>' +
        '<div class="tx-amount" style="margin-right:8px;">' + SB.fmt(b.amount) + '</div>' +
        '<div class="pay-actions"><button class="btn btn-secondary" type="button" data-pay-bill="' + esc(b.name) + '">Pay</button>' +
        '<button class="btn btn-ghost" type="button" data-autopay="' + esc(b.name) + '">' + (on ? 'Turn off' : 'Autopay') + '</button></div>' +
        '</div>';
    }).join("");
    var merchantRows = SB.MERCHANTS.map(function (m) {
      return '<div class="tx-row"><span class="tx-icon">' + ICON.qr + '</span>' +
        '<div class="tx-main"><div class="tx-title">' + esc(m.name) + '</div><div class="tx-sub">' + esc(m.place) + '</div></div>' +
        '<div class="pay-actions"><input class="qr-amount" inputmode="decimal" value="4.50" aria-label="Amount for ' + esc(m.name) + '">' +
        '<button class="btn btn-secondary" type="button" data-qr="' + esc(m.name) + '">Pay</button></div></div>';
    }).join("");
    main.innerHTML =
      '<div class="app-grid">' +
        '<div class="app-stack">' + accountCard() +
          '<section class="card"><div class="section-title"><h3>Bills</h3></div>' + billRows + '</section>' +
        '</div>' +
        '<div class="app-stack">' +
          '<section class="card"><div class="section-title"><h3>Pay with QR</h3></div>' +
            '<p class="muted" style="margin:0 0 8px;font-size:13px;">Pick a store to simulate a scan. QR Pay gives 20% cashback at selected stores.</p>' + merchantRows + '</section>' +
          '<section class="card"><div class="section-title"><h3>Recent activity</h3></div>' + txRows(allTransactions().slice(0, 4)) + '</section>' +
        '</div>' +
      '</div>';
    bindBalanceToggle();

    main.querySelectorAll("[data-pay-bill]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var b = SB.BILLERS.filter(function (x) { return x.name === btn.getAttribute("data-pay-bill"); })[0];
        if (b.amount > getBalance()) return toast("That is more than your balance.");
        setBalance(getBalance() - b.amount);
        pushTx({ title: "Bill: " + b.name, sub: "Bill payment", amount: -b.amount, when: Date.now(), icon: "bills" });
        SBWeb.track("bill_payment", { biller: b.name, amount: b.amount, currency: "USD" });
        toast("Paid " + SB.fmt(b.amount) + " for " + b.name + ".");
        renderBills(main);
      });
    });

    main.querySelectorAll("[data-autopay]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var name = btn.getAttribute("data-autopay");
        var list = autopayList();
        var i = list.indexOf(name);
        if (i === -1) { list.push(name); toast("Autopay on for " + name + ". Paid on the due date."); }
        else { list.splice(i, 1); toast("Autopay off for " + name + "."); }
        window.localStorage.setItem(autopayKey(), JSON.stringify(list));
        SBWeb.track("autopay_changed", { biller: name, enabled: i === -1 });
        renderBills(main);
      });
    });

    main.querySelectorAll("[data-qr]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var name = btn.getAttribute("data-qr");
        var input = btn.parentNode.querySelector(".qr-amount");
        var amt = parseFloat(String(input.value).replace(/,/g, ""));
        if (!(amt > 0)) return toast("Enter an amount above $0.");
        if (amt > getBalance()) return toast("That is more than your balance.");
        setBalance(getBalance() - amt);
        pushTx({ title: "QR · " + name, sub: "QR payment", amount: -amt, when: Date.now(), icon: "qr" });
        SBWeb.track("qr_payment", { merchant: name, amount: amt, currency: "USD" });
        toast("Paid " + SB.fmt(amt) + " to " + name + ".");
        renderBills(main);
      });
    });
  }

  function prefOn(name) {
    var v = window.localStorage.getItem("sb_web_pref_" + persona.id + "_" + name);
    return v === null ? true : v === "1";
  }

  function requestsKey() {
    var persona = SBWeb.currentPersona();
    return "sb_web_requests_" + (persona ? persona.id : "anon");
  }

  // Saved callback requests, shown on the profile page.
  function requestsCard() {
    var list = JSON.parse(window.localStorage.getItem(requestsKey()) || "[]");
    if (!list.length) return "";
    return '<section class="card"><div class="section-title"><h3>Your requests</h3></div>' +
      list.map(function (r) {
        return '<div class="tx-row"><div class="tx-main"><div class="tx-title">' + esc(r.product) + '</div>' +
          '<div class="tx-sub">Reference ' + esc(r.ref) + '</div></div><div class="tx-amount">' + esc(new Date(r.when).toLocaleDateString("en-GB")) + '</div></div>';
      }).join("") + '</section>';
  }

  function renderAccount(main) {
    var month = allTransactions().filter(function (t) { return now - t.when < 30 * 86400000; });
    var spent = function (icon) {
      return month.filter(function (t) { return t.amount < 0 && t.icon === icon; }).reduce(function (s, t) { return s - t.amount; }, 0);
    };
    var categories = [["Transfers", "transfer"], ["Bills", "bills"], ["QR payments", "qr"]];
    var totalSpent = categories.reduce(function (s, c) { return s + spent(c[1]); }, 0);
    var breakdown = categories.map(function (c) {
      var v = spent(c[1]);
      var pct = totalSpent ? Math.round(v / totalSpent * 100) : 0;
      return '<div class="tx-row"><div class="tx-main"><div class="tx-title">' + esc(c[0]) + '</div>' +
        '<div class="bar"><span style="width:' + pct + '%"></span></div></div><div class="tx-amount">' + SB.fmt(v) + '</div></div>';
    }).join("");
    main.innerHTML =
      '<div class="app-grid">' +
        '<div class="app-stack">' + requestsCard() +
          '<section class="card"><div class="section-title"><h3>Spending, last 30 days</h3></div>' + breakdown +
            '<p class="muted" style="margin:10px 0 0;font-size:13px;">Total ' + SB.fmt(totalSpent) + ' from your recent activity.</p></section>' +
          '<section class="card">' +
            '<div class="section-title"><h3>Notifications</h3></div>' +
            '<label class="toggle-row"><span>Payment alerts</span><input type="checkbox" data-pref="alerts"' + (prefOn("alerts") ? ' checked' : '') + '></label>' +
            '<label class="toggle-row"><span>Offers and products</span><input type="checkbox" data-pref="offers"' + (prefOn("offers") ? ' checked' : '') + '></label>' +
            '<p class="muted" style="margin:10px 0 0;font-size:13px;">These switches are saved on this device for the demo.</p>' +
          '</section>' +
        '</div>' +
        '<div class="app-stack">' +
          '<section class="card">' +
            '<div class="section-title"><h3>Your details</h3></div>' +
            '<div class="tx-row"><span class="tx-icon">' + ICON.person + '</span><div class="tx-main"><div class="tx-title">' + esc(persona.full) + '</div><div class="tx-sub">' + esc(persona.story) + '</div></div></div>' +
            '<div class="tx-row"><span class="tx-icon">' + ICON.shield + '</span><div class="tx-main"><div class="tx-title">Customer number</div><div class="tx-sub">' + esc(persona.id) + '</div></div></div>' +
            '<div class="tx-row"><span class="tx-icon">' + ICON.tag + '</span><div class="tx-main"><div class="tx-title">Segment</div><div class="tx-sub">' + esc(persona.segment) + '</div></div></div>' +
            '<div class="tx-row"><span class="tx-icon">' + ICON.transfer + '</span><div class="tx-main"><div class="tx-title">Email</div><div class="tx-sub">' + esc(persona.email) + '</div></div></div>' +
          '</section>' +
        '</div>' +
        '<div class="app-stack">' +
          '<section class="card">' +
            '<div class="section-title"><h3>Session</h3></div>' +
            '<p class="muted" style="margin:0 0 16px;">You are logged in as a demo customer. Log out to switch customers. A new browser identity starts each time.</p>' +
            '<button class="btn btn-secondary btn-block" id="logout" type="button">Log out</button>' +
          '</section>' +
        '</div>' +
      '</div>';
    main.querySelectorAll("[data-pref]").forEach(function (box) {
      box.addEventListener("change", function () {
        var name = box.getAttribute("data-pref");
        window.localStorage.setItem("sb_web_pref_" + persona.id + "_" + name, box.checked ? "1" : "0");
        toast((box.checked ? "On" : "Off") + ": " + box.parentNode.textContent.trim() + ".");
      });
    });
    document.getElementById("logout").addEventListener("click", function () {
      SBWeb.logout();
      location.href = "../index.html";
    });
  }

  // ---- start ----
  drawShell();
  var main = document.getElementById("main");
  var renderers = { home: renderHome, offers: renderOffers, transfer: renderTransfer, bills: renderBills, mortgage: renderMortgage, cards: renderCards, deposits: renderDeposits, account: renderAccount };
  (renderers[page] || renderHome)(main);
  SBWeb.screen("Web · " + ({ home: "Home", offers: "Offers", transfer: "Transfer", bills: "Pay", mortgage: "Home loan", cards: "Cards", deposits: "Deposits", account: "Profile" }[page] || "Home"));
})();
