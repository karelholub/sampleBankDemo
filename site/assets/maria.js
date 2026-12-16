/* Maria, the Sample Bank assistant, for the web.
 * Same rules and answers as the mobile app (AssistantEngine.swift), personalised from the
 * Maria assistant-context profile on the CDP instance.
 *
 * Identity: the Meiro Web SDK cookie mpt_user_id_js is sent as identifier_type=user_id.
 * Anonymous visitors get general answers and no profile lookup.
 * If the profile can't be read yet (the user_id identifier is awaiting approval in Pipes),
 * Maria answers generally and says so. */
(function () {
  "use strict";

  var SB = window.SB;
  var SBWeb = window.SBWeb;
  var ENDPOINT = "https://ikigai.eu2.pipes.meiro.io/profile-api/assistant-context";
  var PERS = "sample_bank_app_personalisation";
  var CTX = "sample_bank_assistant_context";

  var inApp = /\/app\//.test(location.pathname);
  var ROOT = inApp ? "../" : "";
  var APP = ROOT + "app/";

  var state = { open: false, started: false, messages: [], profile: null, profileState: "idle", busy: false };

  // ---- Routes: the same destinations as the mobile deep links -------------
  function routeUrl(key) {
    var persona = SBWeb && SBWeb.currentPersona();
    if (!persona) return ROOT + "login.html";
    var map = {
      bills: APP + "bills.html",
      account: APP + "account.html",
      mortgage: APP + "mortgage.html",
      card: APP + "cards.html",
      deposit: APP + "deposits.html",
      priority: APP + "offers.html#priority",
      qr: APP + "offers.html#qr"
    };
    return map[key] || APP + "home.html";
  }

  // ---- Profile lookup -------------------------------------------------------
  function sdkUserId() {
    var m = document.cookie.match(/(?:^|;\s*)mpt_user_id_js=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  }

  function waitForUserId(timeoutMs) {
    return new Promise(function (resolve) {
      var started = Date.now();
      (function poll() {
        var id = sdkUserId();
        if (id) return resolve(id);
        if (Date.now() - started > timeoutMs) return resolve(null);
        setTimeout(poll, 250);
      })();
    });
  }

  function loadProfile() {
    if (!SBWeb || !SBWeb.currentPersona()) return Promise.resolve(null);
    // The Web SDK may set its identity cookie a few seconds after the page loads, so wait for it.
    return waitForUserId(10000).then(function (id) {
      if (!id) return null;
      var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, 5000) : null;
      var url = ENDPOINT + "?identifier_type=user_id&identifier_value=" + encodeURIComponent(id);
      return fetch(url, { signal: controller ? controller.signal : undefined })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (json) {
          if (!json || !json.attributes) return null;
          return { attrs: json.attributes, audiences: json.audiences || [] };
        })
        .catch(function () { return null; })
        .then(function (result) { if (timer) clearTimeout(timer); return result; });
    });
  }

  // ---- Engine: port of AssistantEngine.swift -------------------------------
  var RULES = [
    ["autopay", ["autopay", "auto-pay", "auto pay", "direct debit"]],
    ["handoff", ["agent", "human", "customer care", "complaint", "call me", "talk to"]],
    ["consent", ["consent", "marketing preferences", "privacy", "opt in", "opt out"]],
    ["transfers", ["transfer", "transfers", "sent money", "last transfer", "my last payment"]],
    ["bills", ["bill", "electricity", "utility", "insurance premium", "pay my"]],
    ["spending", ["spending", "spend", "summary", "expenses", "where did"]],
    ["mortgage", ["mortgage", "home loan", "house", "property"]],
    ["card", ["credit card", "card"]],
    ["priority", ["priority", "premium banking"]],
    ["deposit", ["deposit", "savings", "interest", "save"]],
    ["rates", ["exchange", "rate", "fx", "currency", "euro", "dollar"]],
    ["balance", ["balance", "how much do i have"]],
    ["recommend", ["recommend", "offer", "product", "suggest", "deal"]],
    ["thanks", ["thank", "thanks", "great", "ok"]],
    ["greeting", ["hello", "hi ", "hey", "good morning", "good afternoon"]]
  ];

  function intentFor(text) {
    var t = text.toLowerCase();
    for (var i = 0; i < RULES.length; i++) {
      for (var j = 0; j < RULES[i][1].length; j++) {
        if (t.indexOf(RULES[i][1][j]) !== -1) return RULES[i][0];
      }
    }
    return ["hi", "hello", "hey"].indexOf(t) !== -1 ? "greeting" : "fallback";
  }

  function engine(ctx) {
    var P = ctx.profile;
    var loaded = !!P;
    var money = function (v) { return SB.fmt(v); };

    function raw(attr, dim) {
      if (!P || !P.attrs[attr] || !P.attrs[attr][0]) return undefined;
      var v = P.attrs[attr][0][dim];
      return Array.isArray(v) ? v[0] : v;
    }
    function str(a, d) {
      var v = raw(a, d);
      return v === undefined || v === null || v === "" ? null : String(v);
    }
    function num(a, d) {
      var n = parseFloat(raw(a, d));
      return isNaN(n) ? 0 : n;
    }

    var name = str(PERS, "first_name") || ctx.name;
    var seg = str(PERS, "segment") || ctx.segment || "";
    var menu = ["My spending", "My bills", "Recommendations", "Exchange rates", "Talk to an agent"];
    var priorityCandidate = ctx.balance >= 250000 || seg === "Gold";
    var sources = [];

    function reply(text, extra) {
      var r = { text: text, card: null, chips: menu, sources: [] };
      for (var k in extra) r[k] = extra[k];
      return r;
    }

    function greeting() {
      var hello = "Hi " + name + "! 👋 I'm Maria, your Sample Bank assistant.";
      if (!ctx.loggedIn) {
        return reply("Hi! 👋 I'm Maria, your Sample Bank assistant. Log in to the demo to see your own offers, spending and bills. How can I help?",
          { chips: ["Log in", "Exchange rates", "Recommendations"] });
      }
      if (!loaded) {
        return reply(hello + " How can I help you today?", { sources: ["Your personal profile is not available yet, so answers are general"] });
      }
      var src = [PERS + ".first_name = " + name];
      if (seg) src.push("segment = " + seg);
      var SESS = "sample_bank_session_activity";
      var logouts = num(SESS, "logouts_30d");
      if (logouts > 0) {
        hello = "Welcome back, " + name + "! 👋 I'm Maria, your Sample Bank assistant.";
        src.push(SESS + ".logouts_30d = " + Math.round(logouts));
      }
      var C360 = "sample_bank_customer_360_app_behaviour";
      var sess30 = num(C360, "sessions_30d"), sessPrev = num(C360, "sessions_prev_30d");
      if (sess30 > 0) {
        hello += " You've been in the app " + Math.round(sess30) + " times this month" + (sessPrev > 0 ? " (" + Math.round(sessPrev) + " last month)." : ".");
        src.push(C360 + ".sessions_30d = " + Math.round(sess30));
      }
      var rating = num(CTX, "last_rating");
      if (rating > 0 && rating <= 3) {
        var to = str(CTX, "last_transfer_name");
        return reply(hello + "\n\nI see you rated your last transfer" + (to ? " to " + to : "") + " " + Math.round(rating) + "/5. I'm sorry it wasn't a good experience. 🙏 Shall I connect you with Customer Care? I've already prepared a summary, so you won't need to explain everything again.", {
          card: { title: "Customer Care", subtitle: "Priority · no queue", cta: "Connect", action: { type: "handoff" }, style: "agent" },
          chips: ["Not now", "My spending", "My bills"],
          sources: src.concat([CTX + ".last_rating = " + Math.round(rating)])
        });
      }
      if (num(PERS, "last_simulation_amount") > 0) {
        var m = mortgage();
        return reply(hello + "\n\n" + m.text, { card: m.card, chips: m.chips, sources: src.concat(m.sources) });
      }
      if (str(CTX, "top_biller") && num(CTX, "top_biller_payments_90d") >= 2) {
        var b = bills();
        return reply(hello + "\n\nBy the way, " + b.text.charAt(0).toLowerCase() + b.text.slice(1), { card: b.card, chips: b.chips, sources: src.concat(b.sources) });
      }
      if (num(CTX, "cc_views") > 0) {
        var c = card();
        return reply(hello + "\n\n" + c.text, { card: c.card, chips: c.chips, sources: src.concat(c.sources) });
      }
      return reply(hello + " How can I help you today?", { sources: src });
    }

    function spending() {
      var trN = num(CTX, "transfers_30d"), trAmt = num(CTX, "transfer_amount_30d");
      var qN = num(CTX, "qr_payments_30d"), qAmt = num(CTX, "qr_amount_30d");
      var wN = num(CTX, "topups_30d"), wAmt = num(CTX, "topup_amount_30d");
      var src = [CTX + ".transfers_30d = " + trN, "qr_payments_30d = " + qN, "topups_30d = " + wN];
      if (!loaded) return reply("I can show your spending once you're logged in to the demo.", { chips: ["Exchange rates", "Recommendations"] });
      if (trN + qN + wN <= 0) return reply("I don't see any transactions in the last 30 days, " + name + ".", { sources: [CTX + ": 0 transactions (30 days)"] });
      var lines = ["Your last 30 days, " + name + ":"];
      if (trN > 0) lines.push("• Transfers: " + Math.round(trN) + "× · " + money(trAmt));
      if (qN > 0) lines.push("• QR payments: " + Math.round(qN) + "× · " + money(qAmt) + (str(CTX, "top_merchant") ? " (mostly " + str(CTX, "top_merchant") + ")" : ""));
      if (wN > 0) lines.push("• Wallet top-ups: " + Math.round(wN) + "× · " + money(wAmt) + (str(CTX, "top_wallet") ? " (" + str(CTX, "top_wallet") + ")" : ""));
      var fees = num(CTX, "transfer_fees_30d");
      if (fees > 0) lines.push("• Transfer fees: " + money(fees));
      var tip = null, card = null;
      if (fees > 0 && priorityCandidate) {
        tip = "💡 With Priority Banking, those " + money(fees) + " in transfer fees would be $0.";
        card = { title: "Priority Banking", subtitle: "Free transfers & your own RM", cta: "Learn more", action: { type: "route", key: "priority" }, style: "gold" };
      } else if (fees >= 10) {
        tip = "💡 Tip: standard transfers are free if the money isn't urgent.";
      } else if (qN > 0) {
        tip = "💡 Pay by QR at " + (str(CTX, "top_merchant") || "your favourite store") + " this week and get 20% cashback.";
      }
      return reply(lines.concat(tip ? ["", tip] : []).join("\n"), { card: card, chips: ["My bills", "Recommendations"],
        sources: src.concat(["transfer_fees_30d = " + money(fees)]) });
    }

    function bills() {
      var biller = str(CTX, "top_biller");
      if (!biller) {
        return reply("I don't see any regular bills on your account yet. Would you like to pay a bill now?", {
          card: { title: "Pay bills", subtitle: "Utilities, phone, internet, insurance", cta: "Open", action: { type: "route", key: "bills" } },
          sources: [CTX + ".top_biller = (empty)"]
        });
      }
      var n = Math.round(num(CTX, "top_biller_payments_90d")), avg = num(CTX, "top_biller_avg_amount");
      var AUTO = "sample_bank_bill_autopay";
      var onCount = num(AUTO, "autopay_bills_on");
      var onList = str(AUTO, "autopay_billers");
      if (onCount > 0) {
        return reply("Your regular bill is **" + biller + "**: paid " + n + "× in the last 3 months (about " + money(avg) + " each). " +
          (onList ? "Autopay is already on for " + onList + "." : "Autopay is already on for " + Math.round(onCount) + " bill" + (onCount === 1 ? "" : "s") + "."), {
          chips: ["Pay now", "My spending"],
          sources: [CTX + ".top_biller = " + biller, AUTO + ".autopay_bills_on = " + Math.round(onCount), AUTO + ".autopay_billers = " + (onList || "none")]
        });
      }
      return reply("Your regular bill is **" + biller + "**: paid " + n + "× in the last 3 months (about " + money(avg) + " each). Shall I set up autopay so it's never late?", {
        card: { title: "Autopay · " + biller, subtitle: "Paid automatically each month · cancel anytime", cta: "Turn on", action: { type: "autopay", biller: biller } },
        chips: ["Pay now", "My spending"],
        sources: [CTX + ".top_biller = " + biller, "top_biller_payments_90d = " + n, "top_biller_avg_amount = " + money(avg), AUTO + ".autopay_bills_on = 0"]
      });
    }

    function recommend() {
      var picks = [], src = [], card = null;
      if (num(PERS, "last_simulation_amount") > 0) {
        picks.push("🏠 Finish your mortgage application: " + money(num(PERS, "last_simulation_installment")) + "/month");
        src.push(PERS + ".last_simulation_amount > 0");
        card = { title: "Continue mortgage application", subtitle: "4.25% fixed · 3 years", cta: "Continue", action: { type: "route", key: "mortgage" } };
      }
      if (priorityCandidate) {
        picks.push("👑 Priority Banking: free transfers (you sent " + money(num(CTX, "transfer_amount_30d")) + " this month)");
        src.push("segment = " + seg + " (Priority rule)");
        card = card || { title: "Priority Banking", subtitle: "Free transfers & your own RM", cta: "Learn more", action: { type: "route", key: "priority" }, style: "gold" };
      }
      if (num(CTX, "cc_views") > 0) {
        picks.push("💳 " + (str(PERS, "last_viewed_product_name") || "Sample Bank credit card") + ": no annual fee + 10% cashback");
        src.push(CTX + ".cc_views = " + num(CTX, "cc_views"));
        card = card || { title: "Apply for a credit card", subtitle: "Decision in 5 minutes", cta: "Apply", action: { type: "route", key: "card" } };
      }
      if (num(CTX, "qr_payments_30d") > 0) {
        picks.push("📱 20% QR cashback" + (str(CTX, "top_merchant") ? " at " + str(CTX, "top_merchant") : ""));
        src.push("qr_payments_30d = " + num(CTX, "qr_payments_30d"));
      }
      if (num(CTX, "deposit_views") > 0 && num(CTX, "deposit_opened") === 0) {
        picks.push("💰 Term deposit at 4.50% APY: you looked at it recently, start from $500?");
        src.push(CTX + ".deposit_views = " + num(CTX, "deposit_views"));
      }
      if (!picks.length) {
        picks = ["💰 Online term deposit at 4.50% APY", "📱 20% QR cashback at cafés & grocery stores"];
        src = ["No strong signal yet → general recommendations"];
        card = { title: "Online term deposit", subtitle: "From $500 · deposit insured", cta: "Open", action: { type: "route", key: "deposit" } };
      }
      return reply("Picked for you, " + name + ":\n" + picks.slice(0, 3).join("\n"), { card: card, chips: ["My spending", "Talk to an agent"], sources: src });
    }

    function consent() {
      var CONS = "marketing_consent";
      if (!loaded) return reply("I can show your marketing preferences once you're logged in to the demo.", { chips: ["My spending"] });
      var status = str(CONS, "status");
      var channel = str(CONS, "channel");
      if (!status) {
        return reply("You haven't given marketing consent yet, so I won't send you offers. You can opt in any time from your profile.", {
          card: { title: "Marketing preferences", subtitle: "Opt in or out, any time", cta: "Review", action: { type: "route", key: "account" } },
          sources: [CONS + ".status = (none recorded)"]
        });
      }
      var on = status.toLowerCase().indexOf("grant") !== -1 || status.toLowerCase().indexOf("opt_in") !== -1 || status.toLowerCase() === "yes";
      return reply(on ? "You've opted in to marketing" + (channel ? " by " + channel : "") + ". You can change this any time." : "You've opted out of marketing. I won't send you offers.", {
        sources: [CONS + ".status = " + status, channel ? CONS + ".channel = " + channel : CONS + ".channel = (none)"]
      });
    }

    function transfers() {
      if (!loaded) return reply("I can show your transfers once you're logged in to the demo.", { chips: ["My spending", "My bills"] });
      var n = num(CTX, "transfers_30d"), amt = num(CTX, "transfer_amount_30d");
      if (!n) return reply("You have no transfers in the last 30 days.", { chips: ["Send money", "My spending"] });
      var last = "";
      if (num(CTX, "last_transfer_amount") > 0) {
        last = " Your last one was " + money(num(CTX, "last_transfer_amount")) + " to " + (str(CTX, "last_transfer_name") || "a saved payee") +
          (str(CTX, "last_transfer_bank") ? " at " + str(CTX, "last_transfer_bank") : "") + ".";
      }
      return reply("You made " + Math.round(n) + " transfer" + (n === 1 ? "" : "s") + " in the last 30 days, worth " + money(amt) + "." + last, {
        chips: ["My spending", "Talk to an agent"],
        sources: [CTX + ".transfers_30d = " + Math.round(n), CTX + ".last_transfer_name = " + (str(CTX, "last_transfer_name") || "none")]
      });
    }

    function priority() {
      if (!loaded || !priorityCandidate) {
        return reply("Priority Banking is for customers with balances from $250,000: your own relationship manager, free transfers and lounge access.", { sources: ["segment / balance check = no"] });
      }
      var amt = num(CTX, "transfer_amount_30d"), n = num(CTX, "transfers_30d"), fees = num(CTX, "transfer_fees_30d");
      return reply("This month you made " + Math.round(n) + " transfers worth " + money(amt) + " and paid " + money(fees) + " in fees. You qualify for **Priority Banking**: all transfers free, plus your own relationship manager.", {
        card: { title: "Priority Banking", subtitle: "Free transfers · your own RM · lounges", cta: "Learn more", action: { type: "route", key: "priority" }, style: "gold" },
        chips: ["Talk to an agent", "My spending"],
        sources: ["segment / balance check = yes", CTX + ".transfer_amount_30d = " + money(amt), "transfer_fees_30d = " + money(fees)]
      });
    }

    function mortgage() {
      var amt = num(PERS, "last_simulation_amount"), inst = num(PERS, "last_simulation_installment"), tenor = num(PERS, "last_simulation_tenor_months");
      if (!(amt > 0)) {
        return reply("Our home loans are fixed at 4.25% for the first 3 years, with terms up to 30 years. Want to try the calculator?", {
          card: { title: "Mortgage calculator", subtitle: "Your payment in 1 minute", cta: "Start", action: { type: "route", key: "mortgage" } },
          sources: [PERS + ".last_simulation_amount = (empty)"]
        });
      }
      return reply("I see you calculated a **" + money(amt) + "** mortgage at " + money(inst) + "/month over " + Math.round(tenor / 12) + " years, but haven't applied yet. You can pick up right where you left off, and loans above $300,000 have no origination fee.", {
        card: { title: "Continue mortgage application", subtitle: "Your calculation is pre-filled", cta: "Continue", action: { type: "route", key: "mortgage" } },
        chips: ["Talk to an agent", "Recommendations"],
        sources: [PERS + ".last_simulation_amount = " + money(amt), "last_simulation_installment = " + money(inst)]
      });
    }

    function card() {
      var product = str(PERS, "last_viewed_product_name") || "Sample Bank Platinum";
      var views = Math.round(num(CTX, "cc_views"));
      return reply(views > 0
        ? "You looked at the **" + product + "** card (" + views + "× this month). It has no annual fee, ever, and 10% cashback on your first purchase. Applying takes 5 minutes, and your details are already filled in."
        : "The Sample Bank credit card has no annual fee, ever, and 0% installments for up to 12 months.", {
        card: { title: "Apply · " + product, subtitle: "Decision in 5 minutes", cta: "Apply", action: { type: "route", key: "card" } },
        chips: ["Recommendations", "Talk to an agent"],
        sources: views > 0 ? [PERS + ".last_viewed_product_name = " + product, CTX + ".cc_views = " + views] : []
      });
    }

    function deposit() {
      return reply("Our online term deposit earns up to 4.50% APY on a 12-month term, from $500, deposit insured. With your balance of " + money(ctx.balance) + ", putting $10,000 aside would earn about " + money(450) + " a year.", {
        card: { title: "Open a term deposit", subtitle: "Right in the app", cta: "Open", action: { type: "route", key: "deposit" } },
        chips: ["Recommendations"], sources: [CTX + ".deposit_views = " + Math.round(num(CTX, "deposit_views"))]
      });
    }

    function rates() {
      var special = priorityCandidate && loaded;
      return reply("Today's rates (we sell / we buy):\n• EUR 0.9265 / 0.9105\n• GBP 0.7930 / 0.7790\n• JPY 149.40 / 146.95\n• SGD 1.3610 / 1.3480" +
        (special ? "\n\n✨ As a " + (seg || "Gold") + " customer you get a better rate, up to 0.25% off, in the app." : ""), {
        chips: ["Recommendations", "Talk to an agent"], sources: special ? ["segment = " + (seg || "-")] : []
      });
    }

    function handoff() {
      return reply("Sure, I'm connecting you with Customer Care. The agent receives your profile summary from Meiro, so you won't have to repeat yourself.", {
        card: { title: "Customer Care", subtitle: "Estimated wait < 1 minute", cta: "Connect", action: { type: "handoff" }, style: "agent" },
        chips: ["Not now"], sources: ["Profile summary sent to the agent"]
      });
    }

    function agentSummary() {
      var rows = ["Customer: " + (str(PERS, "full_name") || name) + " · " + (seg || "-"), "Customer no.: " + (str(PERS, "cif") || "-")];
      var rating = num(CTX, "last_rating");
      if (rating > 0) rows.push("Last transfer rating: " + Math.round(rating) + "/5" + (str(CTX, "last_transfer_name") ? " (to " + str(CTX, "last_transfer_name") + ")" : ""));
      if (str(CTX, "last_transfer_bank")) rows.push("Last transfer: " + money(num(CTX, "last_transfer_amount")) + " to " + str(CTX, "last_transfer_bank"));
      rows.push("Transfers, 30 days: " + Math.round(num(CTX, "transfers_30d")) + "× · " + money(num(CTX, "transfer_amount_30d")));
      return rows;
    }

    return {
      reply: function (intent) {
        switch (intent) {
          case "greeting": return greeting();
          case "spending": return spending();
          case "transfers": return transfers();
          case "consent": return consent();
          case "bills": case "autopay": return bills();
          case "recommend": return recommend();
          case "priority": return priority();
          case "mortgage": return mortgage();
          case "card": return card();
          case "deposit": return deposit();
          case "rates": return rates();
          case "handoff": return handoff();
          case "balance": return reply("Your " + (seg || "") + " savings balance is " + money(ctx.balance) + ".", { chips: ["My spending", "My bills"] });
          case "thanks": return reply("You're welcome, " + name + "! Anything else I can help with? 😊");
          default: return reply("Sorry, I didn't catch that. Pick a topic below, or type \"agent\" to talk to Customer Care.");
        }
      },
      agentSummary: agentSummary,
      loaded: loaded
    };
  }

  // ---- Chat UI --------------------------------------------------------------
  var panel, log, chipsEl, form, input, srcBtn;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function bold(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>"); }

  function ctxObject() {
    var persona = SBWeb && SBWeb.currentPersona();
    var key = persona ? "sb_web_balance_" + persona.id : null;
    var stored = key ? parseFloat(localStorage.getItem(key)) : NaN;
    return {
      loggedIn: !!persona,
      name: persona ? persona.first : "there",
      segment: persona ? persona.segment : "",
      balance: persona ? (isNaN(stored) ? persona.balance : stored) : 0,
      profile: state.profile
    };
  }

  function addMessage(msg) {
    state.messages.push(msg);
    if (msg.from === "maria") state.chips = msg.chips || [];
    render();
  }

  function render() {
    log.innerHTML = state.messages.map(function (m) {
      if (m.from === "user") return '<div class="maria-msg maria-msg--user">' + esc(m.text) + "</div>";
      var html = '<div class="maria-msg maria-msg--maria">' + bold(m.text);
      if (m.card) {
        html += '<div class="maria-card' + (m.card.style ? " maria-card--" + m.card.style : "") + '">' +
          '<div class="maria-card-title">' + esc(m.card.title) + '</div>' +
          '<div class="maria-card-sub">' + esc(m.card.subtitle) + '</div>' +
          '<button type="button" class="btn btn-primary maria-cta" data-card="' + m.id + '">' + esc(m.card.cta) + '</button></div>';
      }
      if (m.sources && m.sources.length) {
        html += '<div class="maria-src">Meiro data: ' + esc(m.sources.join(" · ")) + '</div>';
      }
      if (m.summary) {
        html += '<ul class="maria-summary">' + m.summary.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul>";
      }
      return html + "</div>";
    }).join("") + (state.busy ? '<div class="maria-msg maria-msg--maria maria-typing">…</div>' : "");
    log.scrollTop = log.scrollHeight;
    chipsEl.innerHTML = (state.chips || []).map(function (c) {
      return '<button type="button" class="maria-chip" data-chip="' + esc(c) + '">' + esc(c) + "</button>";
    }).join("");
  }

  function runCard(id) {
    var m = state.messages.filter(function (x) { return x.id === id; })[0];
    if (!m || !m.card) return;
    var a = m.card.action;
    if (a.type === "route") {
      SBWeb.track("assistant_action", { action: "deep_link", target: a.key });
      location.href = routeUrl(a.key);
    } else if (a.type === "autopay") {
      SBWeb.track("assistant_action", { action: "autopay_enabled", biller: a.biller });
      addMessage({ id: uid(), from: "user", text: "Turn on autopay for " + a.biller });
      state.chips = []; state.busy = true; render();
      setTimeout(function () {
        state.busy = false;
        var persona = SBWeb.currentPersona();
        addMessage({ id: uid(), from: "maria", text: "✅ Autopay for " + a.biller + " is on. Bills will be paid automatically on the 5th of each month from account " + (persona ? persona.account : "") + ". I'll remind you the day before.", chips: ["My spending", "Recommendations"] });
      }, 900);
    } else if (a.type === "handoff") {
      SBWeb.track("assistant_handoff", { reason: "customer_request" });
      state.chips = []; state.busy = true; render();
      setTimeout(function () {
        state.busy = false;
        addMessage({ id: uid(), from: "maria", text: "You're now connected with **Daniel** from Customer Care. He has received this summary:", summary: engine(ctxObject()).agentSummary() });
        setTimeout(function () {
          var persona = SBWeb.currentPersona();
          addMessage({ id: uid(), from: "maria", text: "👨🏻‍💼 Daniel: Hi " + (persona ? persona.first : "") + ", I can see your history. Let me look into it right now.", chips: ["Thank you"] });
        }, 1600);
      }, 1200);
    }
  }

  var seq = 0;
  function uid() { seq += 1; return "m" + seq; }

  function respond(intent, label) {
    if (label) addMessage({ id: uid(), from: "user", text: label });
    state.chips = []; state.busy = true; render();
    SBWeb.track("assistant_message", { intent: intent, text_length: label ? label.length : 0 });
    setTimeout(function () {
      var r = engine(ctxObject()).reply(intent);
      state.busy = false;
      addMessage({ id: uid(), from: "maria", text: r.text, card: r.card, sources: r.sources, chips: r.chips });
      state.chips = r.chips;
      render();
    }, 700);
  }

  function send(text) {
    var t = String(text || "").trim();
    if (!t) return;
    if (t === "Log in") { location.href = ROOT + "login.html"; return; }
    if (t === "Pay now") { addMessage({ id: uid(), from: "user", text: t }); location.href = routeUrl("bills"); return; }
    if (t === "Not now") { addMessage({ id: uid(), from: "user", text: t }); respond("thanks", null); return; }
    if (t === "Thank you") { addMessage({ id: uid(), from: "user", text: t }); respond("thanks", null); return; }
    respond(intentFor(t), t);
  }

  function open(entry) {
    state.open = true;
    panel.hidden = false;
    SBWeb.track("assistant_opened", { entry: entry === "care" ? "service_banner" : "web_button", page: document.body.getAttribute("data-page") || location.pathname });
    if (state.started) { if (entry === "care" && !state.busy) respond("handoff", null); input.focus(); return; }
    state.started = true;
    state.busy = true; render();
    loadProfile().then(function (profile) {
      state.profile = profile;
      state.profileState = profile ? "loaded" : (SBWeb.currentPersona() ? "unavailable" : "anonymous");
      state.busy = false;
      var r = engine(ctxObject()).reply(entry === "care" ? "handoff" : "greeting");
      addMessage({ id: uid(), from: "maria", text: r.text, card: r.card, sources: r.sources, chips: r.chips });
      state.chips = r.chips;
      render();
      input.focus();
    });
  }

  function close() { state.open = false; panel.hidden = true; }

  function build() {
    var btn = document.createElement("button");
    btn.className = "maria";
    btn.type = "button";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.innerHTML = '<span class="maria-dot"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/></svg></span>Ask Maria';
    btn.addEventListener("click", function () { state.open ? close() : open(); });
    var homeTabs = document.querySelector('body[data-page="home"] .tabbar-inner');
    if (homeTabs) {
      btn.className = "tab maria-tab";
      btn.innerHTML = SB.ICON.sparkle + "Maria";
      btn.setAttribute("aria-label", "Ask Maria");
      homeTabs.appendChild(btn);
    } else {
      document.body.appendChild(btn);
    }

    panel = document.createElement("section");
    panel.className = "maria-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Maria, your Sample Bank assistant");
    panel.hidden = true;
    panel.innerHTML =
      '<header class="maria-head"><div><strong>Maria</strong><span>Your Sample Bank assistant</span></div>' +
      '<button type="button" class="maria-close" aria-label="Close Maria">×</button></header>' +
      '<div class="maria-log" aria-live="polite"></div>' +
      '<div class="maria-chips"></div>' +
      '<form class="maria-form"><input type="text" placeholder="Ask Maria…" aria-label="Message Maria" maxlength="300"><button class="btn btn-primary" type="submit">Send</button></form>';
    document.body.appendChild(panel);
    log = panel.querySelector(".maria-log");
    chipsEl = panel.querySelector(".maria-chips");
    form = panel.querySelector(".maria-form");
    input = panel.querySelector("input");

    panel.querySelector(".maria-close").addEventListener("click", close);
    form.addEventListener("submit", function (e) { e.preventDefault(); var v = input.value; input.value = ""; send(v); });
    chipsEl.addEventListener("click", function (e) {
      var c = e.target.closest("[data-chip]");
      if (c) send(c.getAttribute("data-chip"));
    });
    log.addEventListener("click", function (e) {
      var b = e.target.closest("[data-card]");
      if (b) runCard(b.getAttribute("data-card"));
    });
    state.chips = [];
  }

  function init() {
    if (!SB || !SBWeb) return;
    build();
  }

  // One profile lookup per page, shared with the services pages (null when not available).
  var profilePromise = null;
  function profile() {
    if (!profilePromise) profilePromise = loadProfile();
    return profilePromise;
  }

  window.SBMaria = { open: open, close: close, send: send, intentFor: intentFor, routeUrl: routeUrl, profile: profile };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
