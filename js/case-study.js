/* top bar gets a line once you scroll */
const topbar = document.getElementById("topbar");
if (topbar) {
  addEventListener("scroll", () => topbar.classList.toggle("scrolled", scrollY > 8), { passive: true });
}

/* side menu: highlight the section being read */
(function spy() {
  const links = [...document.querySelectorAll("#toc a")];
  const bar = document.getElementById("progress");
  if (!links.length || !bar) return;

  const parts = links.map((a) => document.querySelector(a.getAttribute("href")));

  function update() {
    const mark = innerHeight * 0.35;
    let current = 0;
    parts.forEach((p, i) => { if (p && p.getBoundingClientRect().top <= mark) current = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = parts.length - 1;
    links.forEach((a, i) => a.classList.toggle("on", i === current));
    bar.style.width = ((current + 1) / parts.length * 100) + "%";

    const strip = links[current].closest(".toc");
    if (strip && strip.scrollWidth > strip.clientWidth) {
      strip.scrollTo({ left: links[current].offsetLeft - 20, behavior: "smooth" });
    }
  }
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
})();

/* fade sections in */
(function reveal() {
  const els = document.querySelectorAll(".reveal");
  if (!els.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.05 });
  els.forEach((el) => io.observe(el));
})();

/* mobile autoplay: muted + playsinline + explicit play() on load and viewport entry. No hover. */
(function lazyVideos() {
  const vids = Array.prototype.slice.call(document.querySelectorAll("video"));
  if (!vids.length) return;

  vids.forEach((v) => {
    v.setAttribute("autoplay", "");
    v.setAttribute("muted", "");
    v.setAttribute("loop", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.play().catch(() => {}); // immediate for above-the-fold videos
  });

  const vio = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) {
        v.muted = true;
        v.playsInline = true;
        v.play().catch(() => {});
      } else {
        v.pause();
      }
    });
  }, { threshold: 0.25 });
  vids.forEach((v) => vio.observe(v));
})();

/* Back button returns to the page the visitor came from (home or All work) */
(function backLink() {
  var from = "work";
  try { from = sessionStorage.getItem("cameFrom") || ""; } catch (_) {}
  if (!from) {
    var r = document.referrer || "";
    from = /work\.html/.test(r) ? "work" : (r && !/case-/.test(r) ? "home" : "work");
  }
  var a = document.querySelector("a.back");
  if (a && from === "home") {
    a.setAttribute("href", "index.html#projects");
    a.innerHTML = '<span aria-hidden="true">\u2190</span> Home';
  }
  document.querySelectorAll('a[href="work.html"].go').forEach(function (g) {
    if (from === "home") { g.setAttribute("href", "index.html#projects"); }
  });
})();
