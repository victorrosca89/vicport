// Dosarele de categorii de pe pagina principală.
const CATS = [
  ["tehnologie", "Tehnologie", "Cod, aparate și proiecte.", "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"],
  ["biologie", "Biologie", "Celule, plante și viață.", "M5 19C5 9 10 5 20 4c0 10-5 15-15 15zM5 19l9-9"],
  ["diverse", "Diverse", "Design, educație, inginerie.", "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"],
];
const $ = (id) => document.getElementById(id), cats = $("cats");
for (const [key, name, text, path] of CATS) {
  const b = cats.appendChild(document.createElement("button"));
  b.type = "button"; b.setAttribute("aria-pressed", "false");
  b.dataset.cat = key; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><strong>${name}</strong><span>${text}</span>`;
    b.onclick = () => {
    const on = b.getAttribute("aria-pressed") !== "true";
    // Scoate filtrul de categorie existent, ca să nu se contrazică cu cardurile.
    document.querySelector("#topicFilter .chip.active")?.click();
    for (const x of cats.children) x.setAttribute("aria-pressed", String(on && x === b));
    $("feedGrid").dataset.only = on ? key : "";
    if (on && key !== "diverse") document.querySelector(`#topicFilter [data-topic="${key}"]`)?.click();
  };
}

