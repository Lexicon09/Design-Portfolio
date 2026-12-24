/* =====================================================
   YOUR PROJECTS: edit this single list for both Home & Work pages.
   title, desc, tags -> text on each card
   video             -> base path without extension; serves .webm then .mp4
   poster            -> .webp first-frame poster for that video
   img               -> cover image for cards without a video
   href              -> the case study page the card opens
   noLink            -> keep the card visible but disable its link (StudyHub)
   ===================================================== */
const PROJECTS = [
  {
    title: "Cino Wallet",
    desc: "A self-custody wallet that makes CINO feel safe from the first transfer.",
    video: "IMGs/cinovideo",
    poster: "IMGs/cinovideo.webp",
    href: "case-cino.html",
    tags: ["Mobile App", "Web3"],
    kind: "phones",
    g: "linear-gradient(160deg,#4d8dff,#1f5fe0)",
    a: "#2f6cf0"
  },
  /* ---- HIDDEN FOR NOW: BaseConnect (case study not finished yet) ----
     To bring it back, uncomment this whole block. case-baseconnect.html
     and IMGs/BaseConnect.webp are both kept in the project.
  {
    title: "BaseConnect",
    desc: "A Web3 hiring marketplace where clients post work, talent applies and payments stay visible.",
    img: "IMGs/BaseConnect.webp",
    href: "case-baseconnect.html",
    tags: ["Web App", "Dashboard"],
    kind: "browser",
    g: "linear-gradient(160deg,#d8ff5a,#9be02a)",
    a: "#1b1b1b",
    dark: true
  },
  --------------------------------------------------------------- */
  {
    title: "StudyHub",
    desc: "An all-in-one academic companion platform for tracking courses, watching distraction-free lectures, and managing CGPA.",
    img: "IMGs/StudyHub.webp",
    href: "case-studyhub.html",
    tags: ["Web App", "Edutech"],
    kind: "phones",
    g: "linear-gradient(160deg,#ffd86b,#f5b50a)",
    a: "#f5b50a"
  },
  {
    title: "AttendeeHRM",
    desc: "An HR site that turns buying questions into booked demos.",
    video: "IMGs/Attendeehrmvideo2",
    poster: "IMGs/Attendeehrmvideo2.webp",
    href: "case-attendeehrm.html",
    tags: ["Website Design", "SaaS"],
    kind: "browser",
    g: "linear-gradient(160deg,#ffb36b,#ff7a45)",
    a: "#ff7a45"
  },
  {
    title: "OceanPieces",
    desc: "A watch store built to show the detail, earn trust and reach checkout.",
    video: "IMGs/Oceanvideo",
    poster: "IMGs/Oceanvideo.webp",
    href: "case-ocean.html",
    tags: ["Website Design", "E-commerce"],
    kind: "phones",
    g: "linear-gradient(160deg,#b9a2ff,#7a5cf0)",
    a: "#7a5cf0"
  },
  {
    title: "Pflux",
    desc: "Everyday bills, paid in a few clear steps.",
    video: "IMGs/pfluxvideo",
    poster: "IMGs/pfluxvideo.webp",
    href: "case-pflux.html",
    tags: ["Mobile App", "Fintech"],
    kind: "browser",
    g: "linear-gradient(160deg,#6fe0c5,#1fb89a)",
    a: "#1fb89a"
  },
  {
    title: "Defi Foundry",
    desc: "A landing page that explains Web3 in plain words and gives founders one clear next step.",
    video: "IMGs/defivideo",
    poster: "IMGs/defivideo.webp",
    href: "case-defifoundry.html",
    tags: ["Website Design", "Web3"],
    kind: "phones",
    g: "linear-gradient(160deg,#ff9ab0,#ff5d7e)",
    a: "#ff5d7e"
  }
];

(function buildCases() {
  const host = document.getElementById("cases");
  if (!host) return;

  const limit = parseInt(host.dataset.limit || "0", 10);
  const list = limit > 0 ? PROJECTS.slice(0, limit) : PROJECTS;

  const phone = (cls) => `<div class="phone ${cls}"><b></b><i></i><i></i><i></i><i></i></div>`;
  const browser = `<div class="browser"><div class="bar"><span></span><span></span><span></span></div>
    <div class="pg"><b></b><i></i><i></i><div class="blocks"><u></u><u></u><u></u></div></div></div>`;

  host.innerHTML = list.map((p, i) => {
    const media = p.video
      ? `<img class="shot-poster" src="${p.poster}" alt="" aria-hidden="true" />
         <video poster="${p.poster}" muted loop playsinline webkit-playsinline preload="metadata" aria-label="${p.title}">
          <source src="${p.video}.webm" type="video/webm" />
          <source src="${p.video}.mp4" type="video/mp4" />
        </video>`
      : p.img
      ? `<img src="${p.img}" alt="${p.title}" />`
      : p.kind === "browser" ? browser
      : `<div class="phones">${phone("")}${phone("main")}${phone("")}</div>`;
    const hasMedia = Boolean(p.video || p.img);
    const dark = p.dark ? "--ph:#161616;--bar:rgba(255,255,255,0.14);" : "";
    const bgStyle = hasMedia ? "" : `--g:${p.g};`;
    const isExternal = /^https?:\/\//i.test(p.href || "");
    const targetAttrs = isExternal ? ' target="_blank" rel="noopener"' : "";
    const linkLabel = isExternal ? `Visit ${p.title}` : `View ${p.title} case study`;
    const link = p.noLink
      ? ""
      : `<a class="case-link" href="${p.href || '#'}"${targetAttrs} aria-label="${linkLabel}"></a>`;
    return `
    <article class="case reveal" style="transition-delay:${(i % 2) * 120}ms">
      <div class="shot${hasMedia ? " has-media" : ""}" style="${bgStyle}--a:${p.a};${dark}">
        ${media}
        <span class="go" aria-hidden="true">↗</span>
      </div>
      <div class="case-meta">
        <h3>${p.title}</h3>
        <ul class="tags">${p.tags.map((t) => `<li>${t.trim()}</li>`).join("")}</ul>
      </div>
      <p class="case-desc">${p.desc}</p>
      ${link}
    </article>`;
  }).join("");

  document.dispatchEvent(new CustomEvent("cardsRendered", { detail: host }));

  /* remember which page a card was opened from (used by the case-study back button) */
  const from = host.dataset.from || "work";
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(".case-link")) {
      try { sessionStorage.setItem("cameFrom", from); } catch (_) {}
    }
  });
})();

/* play videos only while on screen (IntersectionObserver) */
function initVideos(root) {
  const scope = root || document;
  const vids = Array.prototype.slice.call(scope.querySelectorAll("video"));
  if (!vids.length) return;

  vids.forEach((v) => {
    if (v.dataset.vio) return;
    v.dataset.vio = "1";
    v.setAttribute("preload", "metadata");
    v.setAttribute("muted", "");
    v.setAttribute("loop", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    v.muted = true;
    v.defaultMuted = true;
    v.loop = true;
    v.playsInline = true;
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
}

function initAutoplayVideos(root) { initVideos(root); }

// page load
initVideos(document);
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => initVideos(document));
// re-run after dynamic render: expose hook used by buildCases below
document.addEventListener("cardsRendered", (e) => initVideos(e.target || document));
