/* Dashboard stories. Meiro owns the targeted first slide and its CTA tracking. */
SB.editorialHome = function ({ persona, greeting, balance, hidden, attr }) {
  const first = persona.first;
  const slot = document.getElementById("bank-message");
  const story = document.getElementById("local-story");
  const picks = document.getElementById("picks");
  const tiles = document.getElementById("for-you-offers");
  const toggle = document.getElementById("toggle-balance");
  const prefs = { ...SB.DEMO_PREFERENCES[persona.id] };
  let frame, index = 0, service = false;
  const arrow = '<span aria-hidden="true">→</span>';

  function renderTiles() {
    const visits = prefs.cafe_visits_30d;
    const payments = prefs.card_payments_30d;
    const rate = prefs.savings_apy_pct;
    const gain = Math.round(balance * (SB.DEPOSIT_APY - rate) / 100);
    const showValue = !hidden() && balance >= 500;
    const rateText = SB.DEPOSIT_APY.toFixed(2) + "%";
    const savingReason = showValue
      ? "Because " + SB.fmt(balance) + " earns " + rate + "% APY today"
      : "Because your savings earn " + rate + "% APY today";
    const reason = text => '<span class="why">' + SB.ICON.sparkle + text + '</span>';
    toggle.setAttribute("aria-label", hidden() ? "Show balance" : "Hide balance");
    tiles.innerHTML = `
      <a class="pick coffee" data-offer="qr" href="bills.html#stores">
        ${reason("Because you made " + visits + " café visits in 30 days")}
        <h3>20% back at participating cafés</h3>
        <span class="pick-link">See stores ${arrow}</span>
      </a>
      <a class="pick cashback" data-offer="card" href="cards.html">
        <strong>10%</strong>
        <h3>cashback on your first card purchase</h3>
        ${reason("Because you paid by card " + payments + " times in 30 days")}
        <span class="pick-link">Explore the card ${arrow}</span>
      </a>
      <a class="pick savings" data-offer="deposit" href="deposits.html">
        <strong>${showValue ? SB.fmt(gain) : rateText}</strong>
        <h3>${showValue ? "more in a year with a " + rateText + " term deposit" : "APY on a 12-month deposit from $500"}</h3>
        ${reason(savingReason)}
        <span class="pick-link">Compare deposits ${arrow}</span>
      </a>`;
  }
  renderTiles();
  toggle.addEventListener("click", renderTiles);

  function trackClick(e) {
    const link = e.target.closest("[data-offer]");
    if (!link) return;
    const offer = SB.OFFERS.find(o => o.id === link.dataset.offer);
    SBWeb.track("offer_clicked", { offer_id: offer.id, offer_tag: offer.tag, page: "home" });
  }
  tiles.addEventListener("click", trackClick);
  story.addEventListener("click", trackClick);

  function localSlides() {
    const coffee = ["cafe", "QR Pay", "coffee’s on the menu.", "You made " + prefs.cafe_visits_30d + " café visits in 30 days. Get 20% back on eligible QR payments up to $5 a day.", "See stores", "bills.html#stores", "qr"];
    const savings = ["hero", "Your savings", "plan your next chapter.", "Your savings earn " + prefs.savings_apy_pct + "% APY. Compare that with a 12-month deposit at 4.50% APY.", "Compare deposits", "deposits.html", "deposit"];
    const card = ["business", "Your card offer", "make it count.", "You paid by card " + prefs.card_payments_30d + " times in 30 days. Earn 10% back on your first purchase with a new card.", "Explore the card", "cards.html", "card"];
    const home = ["family", "Home loans", "plan your next move.", "You’re exploring home loans. See how your down payment changes your monthly estimate.", "Calculate payments", "mortgage.html", "mortgage"];
    if (service) return [["hero","Customer care","we’re listening.","Your recent rating tells us we fell short. Maria can connect you with Customer Care.","Talk to Maria","#care"]];
    if (frame) return [null, prefs.cafe_visits_30d >= 10 ? coffee : card, savings];
    if (persona.segment === "Gold") return [savings, card, coffee];
    return persona.interest === "mortgage" ? [home, savings, card] : [coffee, card, savings];
  }

  function decorate(article) {
    article.querySelector("[data-first]").textContent = first + ", ";
    article.querySelector("[data-greeting]").textContent = greeting + ", " + first + " · ";
    const actions = article.querySelector(".lead-actions");
    actions.querySelector(".story-pager")?.remove();
    if (service) return;
    const pager = document.createElement("div");
    pager.className = "story-pager";
    for (let i = 0; i < 3; i++) {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", "Show highlight " + (i + 1));
      button.setAttribute("aria-current", String(i === index));
      button.onclick = () => { index = i; renderStory(true); };
      pager.append(button);
    }
    pager.append((index + 1) + " of 3 picked for you");
    actions.append(pager);
  }

  function renderStory(focus = false) {
    picks.hidden = service;
    const useFrame = frame && index === 0;
    slot.hidden = !useFrame && (!!frame || service);
    story.hidden = !!useFrame;
    let article;
    if (useFrame) {
      article = frame.contentDocument.querySelector(".lead");
    } else {
      const [img, label, title, copy, cta, href, offer] = localSlides()[index];
      story.innerHTML = `<article class="lead" data-bank-message="${img}">
        <img src="../assets/img/${img}.webp" alt="">
        <div class="lead-copy">
          <p class="lead-tag"><span><span data-greeting></span>${label}</span></p>
          <h1><span data-first></span>${title}</h1>
          <p class="lead-reason">${copy}</p>
          <div class="lead-actions"><a href="${href}" ${offer ? 'data-offer="'+offer+'"' : ''}>${cta} ${arrow}</a></div>
        </div></article>`;
      article = story.firstElementChild;
    }
    decorate(article);
    if (focus) article.querySelector('[aria-current="true"]')?.focus({ preventScroll: true });
  }
  renderStory();

  // The trusted SDK inserts a same-origin srcdoc iframe, sometimes after page load.
  // Leave native links inside it so Meiro records the correct impression and click.
  function syncFrame() {
    const iframe = slot.querySelector("iframe");
    const article = iframe?.contentDocument?.querySelector(".lead[data-bank-message]");
    if (!article) {
      if (frame && !frame.isConnected) { frame = null; index = 0; renderStory(); }
      return;
    }
    if (article.dataset.bankMessage === "care") { service = true; index = 0; slot.hidden = false; }
    else if (service) { slot.hidden = true; return; }
    frame = iframe;
    frame.title = "Your Sample Bank highlight";
    renderStory();
  }
  slot.addEventListener("load", syncFrame, true);
  new MutationObserver(syncFrame).observe(slot, { childList: true, subtree: true });
  syncFrame();

  window.addEventListener("load", async () => {
    const profile = await window.SBMaria?.profile();
    if (!profile || attr(profile,"sample_bank_app_personalisation","cif") !== persona.id) return;
    for (const key of Object.keys(prefs)) {
      const n = parseFloat(attr(profile, "sample_bank_demo_preferences", key));
      if (Number.isFinite(n) && n >= 0) prefs[key] = n;
    }
    const rating = Number(attr(profile, "sample_bank_assistant_context", "last_rating"));
    if (rating > 0 && rating <= 3) {
      service = true;
      index = 0;
      if (frame && !frame.contentDocument.querySelector('[data-bank-message="care"]')) frame = null;
    }
    renderTiles();
    renderStory();
  });
};
