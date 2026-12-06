/* =====================================================
   BUTTON TEXT ROLL
   Wraps each button label in two stacked copies so css/buttons.css can roll
   them on hover: the label slides up and out, a copy slides in from below.
   A trailing (or leading) arrow is kept outside the roll so it stays still.
   ===================================================== */
(function textRoll() {
  const SEL = ".reach, .pill, .btn-out, .live, .next a.go, .back";
  const TRAIL_ARROW = /\s*([\u2192\u2197\u2198\u2199\u2190\u2191\u2193])\s*$/;
  const LEAD_ARROW = /^\s*([\u2192\u2197\u2198\u2199\u2190\u2191\u2193])\s*/;

  function wrap(btn) {
    if (btn.dataset.roll || btn.querySelector(".roll")) return;
    const raw = btn.textContent.replace(/\s+/g, " ").trim();
    if (!raw) return;

    const lead = raw.match(LEAD_ARROW);
    const afterLead = lead ? raw.slice(lead[0].length).trim() : raw;
    const trail = afterLead.match(TRAIL_ARROW);
    const label = trail ? afterLead.slice(0, trail.index).trim() : afterLead;
    if (!label) return;

    const roll = document.createElement("span");
    roll.className = "roll";
    const top = document.createElement("span");
    top.textContent = label;
    const under = document.createElement("span");
    under.textContent = label;
    under.setAttribute("aria-hidden", "true");
    roll.append(top, under);

    btn.textContent = "";
    if (lead) {
      const arrLead = document.createElement("span");
      arrLead.className = "arr";
      arrLead.setAttribute("aria-hidden", "true");
      arrLead.textContent = lead[1];
      btn.append(arrLead);
    }
    btn.append(roll);
    if (trail) {
      const arr = document.createElement("span");
      arr.className = "arr";
      arr.setAttribute("aria-hidden", "true");
      arr.textContent = trail[1];
      btn.append(arr);
    }
    btn.dataset.roll = "1";
  }

  const run = (root) => (root.matches && root.matches(SEL) ? [root] : []).concat([...root.querySelectorAll(SEL)]).forEach(wrap);

  run(document);

  // buttons added later by other scripts (stats section, project cards) get the same effect
  new MutationObserver((list) => {
    list.forEach((r) => r.addedNodes.forEach((n) => { if (n.nodeType === 1) run(n); }));
  }).observe(document.body, { childList: true, subtree: true });
})();
