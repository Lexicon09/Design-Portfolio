/* hamburger menu (mobile) */
(function mobileMenu() {
  const burger = document.getElementById("burger");
  const menu = document.getElementById("menu");
  if (!burger || !menu) return;

  const set = (open) => {
    burger.classList.toggle("open", open);
    menu.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };

  burger.addEventListener("click", () => set(!menu.classList.contains("open")));
  menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => set(false)));
  window.addEventListener("resize", () => { if (window.innerWidth > 760) set(false); });
})();

/* copy email button (reads the address from the Email me link) */
(function copyEmail() {
  const btn = document.getElementById("copyEmail");
  const link = document.getElementById("emailLink");
  if (!btn || !link) return;

  const email = link.getAttribute("href").replace("mailto:", "");
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(email);
    } catch (err) {
      const t = document.createElement("textarea");
      t.value = email;
      t.style.position = "fixed";
      t.style.opacity = "0";
      document.body.appendChild(t);
      t.select();
      try { document.execCommand("copy"); } catch (e) {}
      t.remove();
    }
    btn.classList.add("done");
    clearTimeout(copyEmail.t);
    copyEmail.t = setTimeout(() => btn.classList.remove("done"), 1800);
  });
})();

/* scroll reveal */
(function scrollFx() {
  const els = document.querySelectorAll(".reveal");
  if (!els.length) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  els.forEach((el) => io.observe(el));
})();
