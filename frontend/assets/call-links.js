export function callUrl(params = {}) {
  const url = new URL("../apel.html", import.meta.url);
  url.search = new URLSearchParams(params).toString();
  return url.href;
}

export function inviteCode(value) {
  let code = String(value || "").trim();
  if (/^https?:\/\//i.test(code)) {
    const url = new URL(code);
    code = url.searchParams.get("code") || url.searchParams.get("c") || "";
  }
  const chars = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (chars.length !== 9) throw new Error("Introdu un cod de 9 caractere sau linkul primit de la inițiator.");
  return chars.match(/.{3}/g).join("-");
}
