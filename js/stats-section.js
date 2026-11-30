/* Shared "StatsSection" component: rendered on both About and Home. */
(function StatsSection() {
  const STATS = [
    { count: 10, suffix: "+", label: "Successful projects", pad: 1 },
    { count: 2,  suffix: "+", label: "Years of experience", pad: 2 },
    { count: 98, suffix: "%", label: "Client satisfaction", pad: 1 }
  ];

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function render() {
    const items = STATS.map((s) => {
      const initial = String(s.count).padStart(s.pad, "0") + s.suffix;
      return `
        <div>
          <strong data-count="${s.count}" data-suffix="${escapeHTML(s.suffix)}" data-pad="${s.pad}">${initial}</strong>
          <span>${escapeHTML(s.label)}</span>
        </div>`;
    }).join("");

    return `
      <section class="blk stats-section">
        <div class="wrap">
          <div class="stats reveal">${items}</div>
        </div>
      </section>`;
  }

  document.querySelectorAll("[data-stats-section]").forEach((target) => {
    target.outerHTML = render();
  });

  /* count-up animation, runs once when the section scrolls into view */
  function initCountUp() {
    const nums = document.querySelectorAll(".stats-section strong[data-count]");
    if (!nums.length) return;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const target = e.target;
        const end = parseInt(target.dataset.count, 10);
        const suffix = target.dataset.suffix || "";
        const width = parseInt(target.dataset.pad || "1", 10);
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
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initCountUp);
  else initCountUp();
})();