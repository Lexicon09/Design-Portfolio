/* random reels: copy the cards once so the slide loops without a gap */
(function reels() {
  const track = document.getElementById("reelsTrack");
  if (!track) return;
  [...track.children].forEach((c) => {
    const copy = c.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    track.appendChild(copy);
  });
  track.classList.add("run");
})();

/* =====================================================
   GAME: Snake, design edition
   eat the approvals, stay inside the artboard,
   and don't run into your own layers
   ===================================================== */
(function snake() {
  const cv = document.getElementById("game");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const bestEl = document.getElementById("gameBest");
  const CELL = 30, ROWS = 14, H = CELL * ROWS;
  let W = 960, COLS = 32, scale = 1;

  const PRAISE = ["Pixel perfect!", "Ship it!", "Approved", "Nice kerning", "Clean handoff", "Great contrast", "Auto layout!", "Looks good to me"];

  let state = "idle";
  let best = 0;
  try { best = parseInt(localStorage.getItem("snakeBest") || "0", 10) || 0; } catch (e) {}
  bestEl.textContent = "Best: " + best;

  let snake = [], old = [], dir = { x: 1, y: 0 }, queue = [], food = { x: 0, y: 0 };
  let score = 0, every = 0.12, acc = 0, tick = 0, shake = 0, overAt = 0, deathMsg = "";
  let parts = [], pops = [];
  let lastT = 0, visible = false;

  function placeFood() {
    let c, tries = 0;
    do { c = { x: (Math.random() * COLS) | 0, y: (Math.random() * ROWS) | 0 }; tries++; }
    while (snake.some((s) => s.x === c.x && s.y === c.y) && tries < 400);
    food = c;
  }

  function reset() {
    const cy = (ROWS / 2) | 0;
    snake = [{ x: 7, y: cy }, { x: 6, y: cy }, { x: 5, y: cy }, { x: 4, y: cy }];
    old = snake.map((s) => ({ ...s }));
    dir = { x: 1, y: 0 }; queue = [];
    score = 0; every = 0.12; acc = 0; shake = 0; parts = []; pops = [];
    placeFood();
  }
  reset();

  function resize() {
    const cssW = cv.parentElement.clientWidth;
    const newW = cssW < 640 ? 600 : 960;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (newW !== W) { W = newW; COLS = W / CELL; if (state === "run") state = "idle"; reset(); }
    else { W = newW; COLS = W / CELL; }
    scale = cssW / W;
    cv.style.height = (H * scale) + "px";
    cv.width = Math.round(cssW * dpr);
    cv.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    draw();
  }

  function burst(x, y, color, n, power) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random()) * power;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.2, life: 0.45 + Math.random() * 0.4, c: color });
    }
  }

  function start() {
    if (state === "over" && performance.now() - overAt < 350) return false;
    if (state !== "run") { reset(); state = "run"; cv.style.touchAction = "none"; }
    return true;
  }

  function queueDir(x, y) {
    const last = queue.length ? queue[queue.length - 1] : dir;
    if ((last.x === x && last.y === y) || (last.x === -x && last.y === -y)) return;
    if (queue.length < 2) queue.push({ x, y });
  }

  function die(msg) {
    state = "over"; overAt = performance.now(); shake = 0.35; deathMsg = msg;
    cv.style.touchAction = "manipulation";
    const h = snake[0];
    burst((h.x + 0.5) * CELL, (h.y + 0.5) * CELL, "#ff6a2b", 24, 340);
    if (score > best) {
      best = score;
      try { localStorage.setItem("snakeBest", String(best)); } catch (e) {}
      bestEl.textContent = "Best: " + best + "  (new!)";
    }
  }

  function step() {
    if (queue.length) dir = queue.shift();
    const h = snake[0], n = { x: h.x + dir.x, y: h.y + dir.y };
    if (n.x < 0 || n.y < 0 || n.x >= COLS || n.y >= ROWS) { die("Out of the artboard!"); return; }
    const eating = n.x === food.x && n.y === food.y;
    const body = eating ? snake : snake.slice(0, -1);
    if (body.some((s) => s.x === n.x && s.y === n.y)) { die("Overlapping layers!"); return; }
    old = snake.map((s) => ({ ...s }));
    snake.unshift(n);
    if (eating) {
      score++;
      every = Math.max(0.065, 0.12 - score * 0.0025);
      burst((food.x + 0.5) * CELL, (food.y + 0.5) * CELL, "#d8ff5a", 14, 240);
      pops.push({ x: (food.x + 0.5) * CELL, y: food.y * CELL, text: PRAISE[(Math.random() * PRAISE.length) | 0], life: 1 });
      placeFood();
    } else snake.pop();
    acc -= every;
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  function mix(c1, c2, t) {
    const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const a = p(c1), b = p(c2);
    return "rgb(" + a.map((v, i) => Math.round(lerp(v, b[i], t))).join(",") + ")";
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 20, (Math.random() - 0.5) * shake * 20);

    ctx.fillStyle = "rgba(255,255,255,0.10)";
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) ctx.fillRect(x * CELL + CELL / 2 - 1, y * CELL + CELL / 2 - 1, 2, 2);

    const fx = (food.x + 0.5) * CELL, fy = (food.y + 0.5) * CELL, pulse = 1 + Math.sin(tick * 6) * 0.08;
    ctx.fillStyle = "#d8ff5a"; ctx.beginPath(); ctx.arc(fx, fy, 11 * pulse, 0, 7); ctx.fill();
    ctx.strokeStyle = "#0e0e0f"; ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(fx - 5, fy); ctx.lineTo(fx - 1.5, fy + 4); ctx.lineTo(fx + 5.5, fy - 4); ctx.stroke();

    const t = state === "run" ? Math.min(1, acc / every) : 1;
    const pos = snake.map((s, i) => {
      const f = old[i] || old[old.length - 1] || s;
      return { x: lerp(f.x, s.x, t), y: lerp(f.y, s.y, t) };
    });
    for (let i = pos.length - 1; i >= 0; i--) {
      const p = pos[i], size = i === 0 ? 27 : 25 - Math.min(i, 8) * 0.25;
      ctx.fillStyle = state === "over" ? mix("#7a3a1c", "#4a3a30", i / pos.length) : mix("#ff6a2b", "#ffb36b", i / Math.max(1, pos.length - 1));
      rr((p.x + 0.5) * CELL - size / 2, (p.y + 0.5) * CELL - size / 2, size, size, 8);
      ctx.fill();
    }

    const hp = pos[0], cx = (hp.x + 0.5) * CELL, cy = (hp.y + 0.5) * CELL, px = -dir.y, py = dir.x;
    [-1, 1].forEach((k) => {
      const ex = cx + dir.x * 5 + px * 6 * k, ey = cy + dir.y * 5 + py * 6 * k;
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex, ey, 4.6, 0, 7); ctx.fill();
      ctx.fillStyle = "#161616"; ctx.beginPath(); ctx.arc(ex + dir.x * 1.4, ey + dir.y * 1.4, 2.3, 0, 7); ctx.fill();
    });

    parts.forEach((p) => { ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2)); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 4, 4); });
    ctx.globalAlpha = 1;
    ctx.textAlign = "center"; ctx.font = "600 13px Inter, system-ui, sans-serif";
    pops.forEach((p) => { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = "#d8ff5a"; ctx.fillText(p.text, Math.min(W - 60, Math.max(60, p.x)), p.y - (1 - p.life) * 26 - 6); });
    ctx.globalAlpha = 1;
    ctx.restore();

    ctx.textAlign = "right"; ctx.fillStyle = "rgba(242,242,238,0.9)"; ctx.font = "600 18px Inter, system-ui, sans-serif";
    ctx.fillText(String(score).padStart(2, "0"), W - 18, 30);
    ctx.fillStyle = "rgba(242,242,238,0.45)"; ctx.font = "500 11px Inter, system-ui, sans-serif";
    ctx.fillText("APPROVED", W - 18, 46);

    ctx.textAlign = "center";
    if (state === "idle") {
      ctx.fillStyle = "rgba(14,14,15,0.45)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#f2f2ee"; ctx.font = "500 28px Inter, system-ui, sans-serif"; ctx.fillText("Click or tap to start", W / 2, H / 2 - 6);
      ctx.fillStyle = "rgba(242,242,238,0.6)"; ctx.font = "400 14px Inter, system-ui, sans-serif"; ctx.fillText("Eat the approvals. Stay on the artboard.", W / 2, H / 2 + 22);
    } else if (state === "over") {
      ctx.fillStyle = "rgba(14,14,15,0.62)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#f2f2ee"; ctx.font = "500 30px Inter, system-ui, sans-serif"; ctx.fillText(deathMsg, W / 2, H / 2 - 26);
      ctx.fillStyle = "rgba(242,242,238,0.7)"; ctx.font = "400 15px Inter, system-ui, sans-serif";
      ctx.fillText("Approved " + score + (score >= best && score > 0 ? "  ·  new best!" : "  ·  best " + best), W / 2, H / 2 + 6);
      ctx.fillStyle = "#ff6a2b"; ctx.font = "500 15px Inter, system-ui, sans-serif"; ctx.fillText("Click, tap or press Space to play again", W / 2, H / 2 + 40);
    }
  }

  function loop(now) {
    const dt = Math.min((now - lastT) / 1000, 0.05); lastT = now;
    if (visible && !document.hidden) {
      tick += dt;
      if (state === "run") { acc += dt; while (acc >= every && state === "run") step(); }
      if (shake > 0) shake = Math.max(0, shake - dt);
      parts.forEach((p) => { p.life -= dt; p.vy += 800 * dt; p.x += p.vx * dt; p.y += p.vy * dt; });
      parts = parts.filter((p) => p.life > 0);
      pops.forEach((p) => (p.life -= dt * 0.9));
      pops = pops.filter((p) => p.life > 0);
      draw();
    }
    cv.dataset.state = state; cv.dataset.score = score;
    cv.dataset.hx = snake[0].x; cv.dataset.hy = snake[0].y; cv.dataset.fx = food.x; cv.dataset.fy = food.y;
    requestAnimationFrame(loop);
  }

  const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
  cv.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); if (state !== "run") start(); return; }
    const k = KEYS[e.code]; if (!k) return;
    e.preventDefault();
    if (state !== "run") { if (!start()) return; if (k[0] === -1) return; }
    queueDir(k[0], k[1]);
  });

  let sx = 0, sy = 0, swiping = false;
  cv.addEventListener("pointerdown", (e) => {
    e.preventDefault(); cv.focus({ preventScroll: true });
    sx = e.clientX; sy = e.clientY; swiping = true;
    if (state !== "run") start();
  });
  cv.addEventListener("pointermove", (e) => {
    if (!swiping || state !== "run") return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    if (Math.abs(dx) > Math.abs(dy)) queueDir(dx > 0 ? 1 : -1, 0); else queueDir(0, dy > 0 ? 1 : -1);
    sx = e.clientX; sy = e.clientY;
  });
  const endSwipe = () => { swiping = false; };
  cv.addEventListener("pointerup", endSwipe);
  cv.addEventListener("pointercancel", endSwipe);

  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0.2 }).observe(cv);
  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame((t) => { lastT = t; loop(t); });
})();

/* counter animation for stats */
(function countUp() {
  const nums = document.querySelectorAll("strong[data-count]");
  if (!nums.length) return;
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const target = e.target;
      const end = parseInt(target.dataset.count, 10);
      const suffix = target.dataset.suffix || "";
      const numericPart = target.textContent.replace(/\D/g, "");
      const width = numericPart.length;
      const startTime = performance.now();
      const duration = 1200;
      function tick(now) {
        const p = Math.min(1, (now - startTime) / duration);
        const val = Math.floor(p * end);
        target.textContent = val.toString().padStart(width, "0") + suffix;
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      obs.unobserve(target);
    });
  }, { threshold: 0.5 });
  nums.forEach((n) => obs.observe(n));
})();
