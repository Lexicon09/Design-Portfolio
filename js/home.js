/* =====================================================
   LOADER SEQUENCE
   name appears -> name lifts to the top -> home page animates in
   ===================================================== */
const WRITE_DONE = 5000;

function runSequence() {
  const loader = document.getElementById("loader");
  if (!loader) return;
  const fill = loader.querySelector("#loaderFill");
  const text = loader.querySelector("#loaderText");
  if (!fill || !text) return;

  const start = performance.now();
  const duration = 1600;
  const texts = ["Loading.", "Loading..", "Loading..."];
  let dotIdx = 0;

  function tick(now) {
    const elapsed = now - start;
    const pct = Math.min(elapsed / duration, 1);
    fill.style.width = `${pct * 100}%`;

    // cycle Loading. / Loading.. / Loading... every ~400ms
    const dotStep = Math.floor((elapsed / 400) % 3);
    if (dotIdx !== dotStep) {
      dotIdx = dotStep;
      text.textContent = "Loading" + ".".repeat(dotIdx + 1);
    }

    if (pct < 1) {
      requestAnimationFrame(tick);
    } else {
      // pause briefly at 100%, then fade out
      setTimeout(() => {
        loader.style.transition = "opacity 0.4s ease";
        loader.style.opacity = "0";
        setTimeout(() => {
          loader.remove();
          document.body.classList.remove("loading");
          document.body.classList.add("landed", "ready");
          try { sessionStorage.setItem("splashSeen", "1"); } catch (e) {}
        }, 400);
      }, 150);
    }
  }

  requestAnimationFrame(tick);
}

let sequenceStarted = false;
function startSequence() {
  if (sequenceStarted) return;
  sequenceStarted = true;
  if (document.documentElement.classList.contains("skip-splash")) {
    const l = document.getElementById("loader");
    if (l) l.remove();
    document.body.classList.remove("loading");
    document.body.classList.add("landed", "ready");
    return;
  }
  runSequence();
}

(function () {
  const fonts = document.fonts
    ? Promise.all([
        document.fonts.load('400 20px "Inter"'),
        document.fonts.load('900 200px "Inter"'),
        document.fonts.ready
      ]).catch(() => {})
    : Promise.resolve();
  const limit = new Promise((resolve) => setTimeout(resolve, 2500));
  Promise.race([fonts, limit]).then(startSequence);
})();

/* =====================================================
   ID CARD · ROPE PHYSICS
   ===================================================== */
(function idCardPhysics() {
  const badge = document.getElementById("badge");
  const scene = document.getElementById("scene");
  const hero  = document.getElementById("home");
  const badgeIn = document.getElementById("badgeIn");
  const ropeA = document.getElementById("ropeA");
  const ropeB = document.getElementById("ropeB");
  const stitchA = document.getElementById("stitchA");
  const stitchB = document.getElementById("stitchB");
  if (!badge || !scene || !hero || !badgeIn || !ropeA || !ropeB || !stitchA || !stitchB) return;

  let dragging = false;
  const SPLIT = 19;
  const SEG = 8;
  const ANCHOR_Y = -40;
  const ROPE_LEN = 205;
  const SEG_LEN = ROPE_LEN / SEG;
  let SCALE = 1.25;
  let CARD_D = 204 * SCALE;
  const CLIP_Y = 12, HALF_W = 131;
  const GRAVITY = 2400;
  const DAMP = 0.9955;
  const STEP = 1 / 120;
  const ITER = 14;

  const P = [];
  let anchorX = 0;
  const pointer = { x: 0, y: 0 };
  const grab = { lam: 0.5, lat: 0 };

  function fitCard() {
    const room = hero.clientHeight - (ANCHOR_Y + ROPE_LEN) - 14;
    SCALE = Math.max(0.85, Math.min(1.1, room / 406));
    CARD_D = 204 * SCALE;
    badgeIn.style.transform = `scale(${SCALE.toFixed(3)})`;
  }

  function getAnchorX() { return hero.clientWidth * (window.innerWidth <= 960 ? 0.5 : 0.725); }

  function initRope() {
    fitCard();
    anchorX = getAnchorX();
    P.length = 0;
    for (let i = 0; i <= SEG; i++) {
      const y = ANCHOR_Y + i * SEG_LEN;
      P.push({ x: anchorX, y, px: anchorX, py: y, w: i === 0 ? 0 : 1 });
    }
    const y = P[SEG].y + CARD_D;
    P.push({ x: anchorX, y, px: anchorX - 2.2, py: y, w: 0.35 });
  }

  function link(a, b, rest) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 0.0001;
    const ws = a.w + b.w;
    if (!ws) return;
    const k = (d - rest) / d / ws;
    a.x += dx * k * a.w; a.y += dy * k * a.w;
    b.x -= dx * k * b.w; b.y -= dy * k * b.w;
  }

  function applyDrag() {
    const T = P[SEG], C = P[SEG + 1];
    let ux = C.x - T.x, uy = C.y - T.y;
    const d = Math.hypot(ux, uy) || 1;
    ux /= d; uy /= d;
    const nx = -uy, ny = ux;
    const gx = T.x + (C.x - T.x) * grab.lam + nx * grab.lat;
    const gy = T.y + (C.y - T.y) * grab.lam + ny * grab.lat;

    const reach = ROPE_LEN + CARD_D * Math.max(grab.lam, 0.2) * 0.98;
    let tx = pointer.x, ty = pointer.y;
    const ddx = tx - anchorX, ddy = ty - ANCHOR_Y, dist = Math.hypot(ddx, ddy);
    if (dist > reach) { tx = anchorX + ddx / dist * reach; ty = ANCHOR_Y + ddy / dist * reach; }

    const ex = (tx - gx) * 0.5, ey = (ty - gy) * 0.5;
    const aT = 1 - grab.lam, aC = grab.lam;
    const den = aT * aT + aC * aC || 1;
    T.x += ex * aT / den; T.y += ey * aT / den;
    C.x += ex * aC / den; C.y += ey * aC / den;
  }

  function simulate(dt) {
    const g = GRAVITY * dt * dt;
    for (let i = 1; i < P.length; i++) {
      const p = P[i];
      const vx = (p.x - p.px) * DAMP, vy = (p.y - p.py) * DAMP;
      p.px = p.x; p.py = p.y;
      p.x += vx; p.y += vy + g;
    }
    for (let k = 0; k < ITER; k++) {
      P[0].x = anchorX; P[0].y = ANCHOR_Y;
      for (let i = 0; i < SEG; i++) link(P[i], P[i + 1], SEG_LEN);
      link(P[SEG], P[SEG + 1], CARD_D);
      if (dragging) applyDrag();
    }
  }

  function render() {
    const T = P[SEG], C = P[SEG + 1];
    const a = Math.atan2(-(C.x - T.x), C.y - T.y);
    badge.style.transform =
      `translate(${T.x}px,${T.y}px) rotate(${a}rad) translate(${-HALF_W}px,${-CLIP_Y}px)`;

    const pathFor = (sign) => {
      const pts = [];
      for (let i = 0; i <= SEG; i++) {
        const p0 = P[Math.max(i - 1, 0)], p1 = P[Math.min(i + 1, SEG)];
        let tx = p1.x - p0.x, ty = p1.y - p0.y;
        const l = Math.hypot(tx, ty) || 1;
        const nx = -ty / l, ny = tx / l;
        const off = sign * SPLIT * (1 - i / SEG);
        pts.push([P[i].x + nx * off, P[i].y + ny * off]);
      }
      let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
      for (let i = 1; i < SEG; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
        d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
      }
      return d + ` L${pts[SEG][0].toFixed(1)} ${pts[SEG][1].toFixed(1)}`;
    };
    const dA = pathFor(-1), dB = pathFor(1);
    ropeA.setAttribute("d", dA); stitchA.setAttribute("d", dA);
    ropeB.setAttribute("d", dB); stitchB.setAttribute("d", dB);
  }

  function toHero(e) {
    const r = hero.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
  }

  scene.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    toHero(e);
    const T = P[SEG], C = P[SEG + 1];
    let ux = C.x - T.x, uy = C.y - T.y;
    const d = Math.hypot(ux, uy) || 1;
    ux /= d; uy /= d;
    const rx = pointer.x - T.x, ry = pointer.y - T.y;
    grab.lam = (rx * ux + ry * uy) / d;
    grab.lat = rx * -uy + ry * ux;
    dragging = true;
    document.body.classList.add("dragging");
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    toHero(e);
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    document.body.classList.remove("dragging");
  }

  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);
  scene.addEventListener("dragstart", (e) => e.preventDefault());
  window.addEventListener("resize", initRope);

  // initialize once fonts/layout are settled so we don't flash a left-edge frame first
  initRope();
  render();
  requestAnimationFrame(() => { initRope(); render(); });
  window.addEventListener("load", () => { initRope(); render(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { initRope(); render(); }).catch(() => {});

  let acc = 0, lastT = performance.now();
  let raf = 0;
  function frame(now) {
    acc += Math.min((now - lastT) / 1000, 0.05);
    lastT = now;
    let n = 0;
    while (acc >= STEP && n < 8) { simulate(STEP); acc -= STEP; n++; }
    render();
    raf = requestAnimationFrame(frame);
  }
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
})();

/* =====================================================
   EXPERIENCE
   ===================================================== */
const EXPERIENCE = [
  { name: "BaseConnect",             role: " Lead Product Designer", years: "Dec 2025 — Jan 2026", c: "#141414" },
  { name: "Cino",                    role: " Mobile App Designer",   years: "Nov 2025 — Jan 2026", c: "#f5c518", f: "#141414" },
  { name: "StudyHub",                role: "Product Designer",       years: "May 2025 — July 2026", c: "#ee6c4d" },
  { name: "AttendeeHRM",             role: "Product Designer",       years: "Sept 2025 — Oct 2025", c: "#4b3fd1" },
  { name: "Defi Foundry",            role: "UI/UX Designer",         years: "Aug 2025 - Sept 2025", c: "#2f5d50" },
  { name: "Afrimobile Technologies", role: "UI Designer",            years: "Mar 2025 — May 2025",  c: "#0f7b4a" }
];

(function buildExperience() {
  const host = document.getElementById("xpList");
  if (!host) return;
  host.innerHTML = EXPERIENCE.map((x, i) => `
    <div class="xp-row reveal" style="transition-delay:${i * 70}ms">
      <span class="xp-name">${x.name}</span>
      <span class="xp-role">${x.role}</span>
      <span class="xp-yrs">${x.years}</span>
    </div>`).join("");
})();

/* =====================================================
   TESTIMONIALS
   ===================================================== */
const TESTIMONIALS = [
  { q: "I trust this wallet with my money. Recovery phrases and confirmations are explained plainly, never hidden in jargon.", name: "Xedra",      role: "Developer, CINO",                   bg: "#f4efe2" },
  { q: "Wallet sign-in and payments are clear enough that I never second-guess a transaction. That’s the trust Web3 needs.", name: "Arkitekton", role: "Founder, BaseConnect",              bg: "#d8ff5a" },
  { q: "The landing page earns trust immediately — plain words, proof up front, and nothing buried in the footer.", name: "David O.",   role: "CEO, Defi Foundry",                 bg: "#cdbdff" },
  { q: "Pricing is honest and easy to understand. No hidden modules, no surprise costs — just a clear yearly saving shown up front.", name: "Hallelujah", role: "BD, AttendeeHRM",                   bg: "#ffb36b" },
  { q: "The checkout feels safe and short. Large photos and clear specs gave me more confidence than any flashy decoration could.", name: "Demipercie", role: "CEO, OceanPieces",                  bg: "#ffffff" },
  { q: "A bill payment app I can rely on. Fund once, pay as you go, with clear proof that every payment went through.", name: "Bernard",    role: "Developer, Afrimobile Technologies", bg: "#a9cbff" }
];

(function notesBoard() {
  const board = document.getElementById("board");
  if (!board) return;

  board.insertAdjacentHTML("beforeend", TESTIMONIALS.map((t) => `
    <figure class="note" style="--bg:${t.bg}">
      <q>${t.q}</q>
      <figcaption class="who2"><span><b>${t.name}</b><small>${t.role}</small></span></figcaption>
    </figure>`).join(""));

  const els = [...board.querySelectorAll(".note")];
  const desktop = () => window.matchMedia("(min-width: 901px)").matches;
  const SCATTER = [
    { fx: 0.02, fy: 0.04, r: -5 }, { fx: 0.43, fy: 0.00, r: 3 },  { fx: 0.85, fy: 0.07, r: -3 },
    { fx: 0.13, fy: 0.56, r: 4 },  { fx: 0.52, fy: 0.50, r: -4 }, { fx: 0.95, fy: 0.55, r: 5 }
  ];
  const st = els.map(() => ({ x: 0, y: 0, r: 0, base: 0, vx: 0, vy: 0 }));
  let W = 0, H = 0, cw = 0, ch = 0, tidy = false, z = 10, dragging = -1, moving = false, shown = false;

  function measure() {
    W = board.clientWidth; H = board.clientHeight;
    cw = els[0].offsetWidth; ch = Math.max(...els.map((e) => e.offsetHeight));
  }

  function targets() {
    if (!tidy) return SCATTER.map((s) => ({ x: s.fx * (W - cw), y: s.fy * (H - ch), r: s.r }));
    const cols = 3, gap = 24, rows = Math.ceil(els.length / cols);
    const x0 = (W - (cols * cw + (cols - 1) * gap)) / 2, y0 = (H - (rows * ch + (rows - 1) * gap)) / 2;
    return els.map((_, i) => ({ x: x0 + (i % cols) * (cw + gap), y: y0 + Math.floor(i / cols) * (ch + gap), r: 0 }));
  }

  function paint(i) {
    els[i].style.transform = desktop() ? `translate(${st[i].x.toFixed(1)}px,${st[i].y.toFixed(1)}px) rotate(${st[i].r.toFixed(2)}deg)` : "";
  }

  function goTo(list, staggered) {
    list.forEach((t, i) => {
      Object.assign(st[i], { x: t.x, y: t.y, r: t.r, base: t.r, vx: 0, vy: 0 });
      els[i].style.transitionDelay = staggered ? i * 90 + "ms" : "0ms";
      els[i].classList.add("settle");
      paint(i);
    });
    clearTimeout(goTo.t);
    goTo.t = setTimeout(() => els.forEach((e) => { e.classList.remove("settle"); e.style.transitionDelay = ""; }), 1500);
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min((now - last) / 16.67, 3); last = now;
    let any = false;
    els.forEach((_, i) => {
      if (i === dragging || els[i].classList.contains("settle")) return;
      const s = st[i];
      if (Math.abs(s.vx) > 0.05 || Math.abs(s.vy) > 0.05 || Math.abs(s.r - s.base) > 0.05) {
        s.x += s.vx * dt; s.y += s.vy * dt;
        const f = Math.pow(0.94, dt); s.vx *= f; s.vy *= f;
        if (s.x < -24) { s.x = -24; s.vx *= -0.5; } if (s.x > W - cw + 24) { s.x = W - cw + 24; s.vx *= -0.5; }
        if (s.y < -16) { s.y = -16; s.vy *= -0.5; } if (s.y > H - ch + 16) { s.y = H - ch + 16; s.vy *= -0.5; }
        s.r += (s.base - s.r) * 0.08 * dt;
        paint(i); any = true;
      }
    });
    if (any || dragging >= 0) requestAnimationFrame(loop); else moving = false;
  }
  const kick = () => { if (!moving) { moving = true; last = performance.now(); requestAnimationFrame(loop); } };

  els.forEach((el, i) => {
    let sx, sy, ox, oy, lx, ly, lt;
    el.addEventListener("pointerdown", (e) => {
      if (!desktop()) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.remove("settle"); el.classList.add("grab");
      el.style.zIndex = ++z; el.style.transitionDelay = "0ms";
      dragging = i; sx = lx = e.clientX; sy = ly = e.clientY; ox = st[i].x; oy = st[i].y; lt = performance.now();
      st[i].vx = st[i].vy = 0; kick();
    });
    el.addEventListener("pointermove", (e) => {
      if (dragging !== i) return;
      const now = performance.now(), d = Math.max(now - lt, 1);
      st[i].vx = st[i].vx * 0.5 + ((e.clientX - lx) / d * 16.67) * 0.5;
      st[i].vy = st[i].vy * 0.5 + ((e.clientY - ly) / d * 16.67) * 0.5;
      lx = e.clientX; ly = e.clientY; lt = now;
      st[i].x = ox + e.clientX - sx; st[i].y = oy + e.clientY - sy;
      st[i].r = st[i].base + Math.max(-14, Math.min(14, st[i].vx * 1.4));
      paint(i);
    });
    const up = () => { if (dragging !== i) return; el.classList.remove("grab"); dragging = -1; kick(); };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  });

  const tidyBtn = document.getElementById("tidyBtn");
  if (tidyBtn) {
    tidyBtn.addEventListener("click", (e) => {
      tidy = !tidy;
      e.currentTarget.textContent = tidy ? "Scatter" : "Tidy up";
      measure(); goTo(targets(), false);
    });
  }

  window.addEventListener("resize", () => { measure(); if (shown) goTo(targets(), false); });

  measure();
  els.forEach((el) => { el.style.transform = desktop() ? `translate(${(W - cw) / 2}px,${(H - ch) / 2}px) scale(0.85)` : ""; });
  new IntersectionObserver((entries, io) => {
    if (!entries[0].isIntersecting) return;
    io.disconnect(); shown = true; measure();
    els.forEach((el) => el.classList.add("in"));
    goTo(targets(), true);
    }, { threshold: 0.2 }).observe(board);
})();

/* =====================================================
   BUTTON TEXT ROLL
   Wraps each button label in two stacked copies so css/home.css can roll
   them on hover: the label slides up and out, a copy slides in from below.
   A trailing arrow (→ or ↗) is kept outside the roll so it stays still.
   ===================================================== */
(function textRoll() {
  const SEL = ".reach, .pill, .btn-out, .live";
  const ARROW = /\s*([\u2192\u2197\u2198\u2199\u2190\u2191\u2193])\s*$/;

  function wrap(btn) {
    if (btn.dataset.roll || btn.querySelector(".roll")) return;
    const raw = btn.textContent.replace(/\s+/g, " ").trim();
    if (!raw) return;

    const m = raw.match(ARROW);
    const label = m ? raw.slice(0, m.index).trim() : raw;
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
    btn.append(roll);
    if (m) {
      const arr = document.createElement("span");
      arr.className = "arr";
      arr.setAttribute("aria-hidden", "true");
      arr.textContent = m[1];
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