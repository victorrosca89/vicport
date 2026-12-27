// Antetul, subsolul și etichetele comune, în stilul paginii de prezentare.
if (window === top) {
  const brand = document.querySelector(".navbar .brand");
  if (brand) { brand.classList.add("logo"); for (const n of [...brand.childNodes]) if (n.nodeType === 3 && n.textContent.trim()) n.textContent = " VICPORT"; brand.insertAdjacentHTML("beforeend", "<b>*</b>"); }
  const main = document.querySelector("main"), title = main?.querySelector("h1:not(.sr)");
  const page = location.pathname.replace(/\/$/, "").split("/").pop().replace(".html", "");
  if (title && !document.querySelector(".word") && !["apel", "grupuri", "chat"].includes(page)) title.insertAdjacentHTML("beforebegin", `<p class="meta">[.vicport / ${title.textContent.trim().toLowerCase().replace(/[<>&]/g, "")}]</p>`);
  if (main && !["apel", "grupuri", "chat", "studio"].includes(page)) {
    const f = document.body.appendChild(document.createElement("footer")); f.className = "big"; queueMicrotask(() => { const l = document.querySelector(".vp-legal"); if (l) f.querySelector(".fc").before(l); });
    const home = new URL("../portofoliu.html", document.currentScript.src).href;
    const links = [["Portofoliu","portofoliu.html"],["Feed","index.html"],["Despre","despre.html"],["Calendar","calendar.html"],["Chat","chat.html"],["Apel","apel.html"],["Grupuri","grupuri.html"],["Studio","studio.html"],["Salvate","saved.html"],["Fișiere","files.html"],["Inbox","inbox.html"],["Profil","profile.html"],["Setări","settings.html"],["Instalare","download.html"],["Termeni","termeni.html"],["Raportare","raportare.html"],].map(([n, u]) => `<a href="${new URL("../" + u, document.currentScript.src).href}">${n}</a>`).join("");
    f.innerHTML = `<nav class="fl" aria-label="Toate paginile">${links}</nav><a class="pill" href="${home}">Despre platformă</a><p>by Roșca Victor<b>*</b></p><div class="fc"><span>© 2026 VicPort. Toate drepturile rezervate.</span><span>Creat și administrat de Roșca Victor</span></div>`;
  }
}
for (const b of document.querySelectorAll(".poster[data-cat]")) b.addEventListener("click", () => {
  const chip = document.querySelector(`#topicFilter [data-topic="${b.dataset.cat}"]`), on = b.getAttribute("aria-pressed") !== "true";
  document.querySelectorAll(".poster[data-cat]").forEach((x) => x.setAttribute("aria-pressed", String(on && x === b)));
  if (chip && chip.classList.contains("active") !== on) chip.click();
  document.getElementById("feedGrid")?.scrollIntoView({ behavior: "smooth" });
});
if (location.hash) setTimeout(() => document.querySelector(`.poster[data-cat="${CSS.escape(location.hash.slice(1))}"]`)?.click(), 1500);
