/* =====================================================
   BUTTON TEXT WRAP (text-roll hover effect)
   Wraps button text in inner spans so on hover the label
   slides up and out while an identical copy slides in
   from below.
   ===================================================== */
(function wrapButtonText() {
  const btns = document.querySelectorAll(".reach, .pill, .btn-out, .live, .case-link");
  btns.forEach((btn) => {
    if (btn.querySelector(".reach-text, .pill-text, .btn-out-text, .live-text")) return;
    const text = btn.textContent.trim();
    const cls =
      btn.classList.contains("reach")
        ? "reach-text"
        : btn.classList.contains("pill")
        ? "pill-text"
        : btn.classList.contains("btn-out")
        ? "btn-out-text"
        : btn.classList.contains("live")
        ? "live-text"
        : "btn-text";
    btn.innerHTML = `<span class="${cls}"><span data-text="${text}">${text}</span></span>`;
  });
})();