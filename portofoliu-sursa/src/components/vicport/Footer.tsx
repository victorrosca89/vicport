import { ArrowUp, ArrowUpRight } from "lucide-react";
import { PLATFORM_LINKS } from "@/lib/vicport";

export function Marquee({ fx }: { fx: boolean }) {
  const words = ["Design", "Tehnologie", "Biologie", "Educație", "Diverse", "Proiecte", "Articole", "Idei"];
  const row = (
    <div className="flex shrink-0 items-center">
      {words.map((w) => (
        <span key={w} className="flex items-center font-heading text-3xl font-bold uppercase tracking-tight md:text-5xl">
          <span className="px-6 md:px-10">{w}</span>
          <span className="text-brand">✱</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className="overflow-hidden border-y border-ink bg-ink py-5 text-page" data-testid="topics-marquee" aria-hidden="true">
      <div className={`flex w-max ${fx ? "animate-marquee" : ""}`}>
        {row}
        {row}
      </div>
    </div>
  );
}

export function Footer({ year }: { year: number }) {
  return (
    <footer id="contact" className="bg-[#111215] px-5 pb-10 pt-20 text-[#F5F4F0] md:px-10" data-testid="site-footer">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid gap-12 md:grid-cols-[1fr_auto]">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#9699A3]">[ Platformă privată · acces pentru utilizatori selectați ]</p>
            <p className="mt-4 max-w-xl text-lg text-[#9699A3]">
              Comentariile, aprecierile, mesajele și Studio rămân în platforma VicPort. Portofoliul acesta e vitrina ei.
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-x-10 gap-y-3 text-sm">
            {PLATFORM_LINKS.map((l) => (
              <li key={l.key}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noreferrer"
                  data-testid={`footer-link-${l.key}`}
                  className="group inline-flex items-center gap-1.5 transition-colors duration-200 hover:text-brand"
                >
                  {l.label}
                  <ArrowUpRight className="size-3.5 opacity-50 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-20 select-none font-heading text-[clamp(3rem,13vw,13rem)] font-bold leading-[0.85] tracking-[-0.06em]" data-testid="footer-signature">
          Roșca Victor<span className="text-brand">*</span>
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#23262D] pt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-[#9699A3]">
          <span data-testid="footer-copyright">© {year} VicPort — creat și administrat de Roșca Victor.</span>
          <a
            href="#top"
            data-testid="footer-back-to-top"
            className="group inline-flex items-center gap-2 transition-colors duration-200 hover:text-[#F5F4F0]"
          >
            Înapoi sus <ArrowUp className="size-3.5 transition-transform duration-200 group-hover:-translate-y-1" />
          </a>
        </div>
      </div>
    </footer>
  );
}
