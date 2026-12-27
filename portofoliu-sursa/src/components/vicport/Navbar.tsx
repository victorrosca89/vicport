import { ArrowUpRight, Settings2 } from "lucide-react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";
import { LOGO_SRC, SITE } from "@/lib/vicport";

interface NavbarProps {
  onOpenSettings: () => void;
}

const LINKS = [
  { href: "#dosare", label: "Dosare", id: "nav-link-folders" },
  { href: "#despre", label: "Despre", id: "nav-link-about" },
  { href: "#contact", label: "Platformă", id: "nav-link-platform" },
];

export function Navbar({ onOpenSettings }: NavbarProps) {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 24));

  return (
    <motion.header
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-300 ${
        scrolled ? "border-b border-line bg-page/85 backdrop-blur-xl" : "border-b border-transparent"
      }`}
      data-testid="site-navbar"
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-5 md:px-10">
        <a href="#top" className="group flex items-center gap-2.5" data-testid="nav-brand">
          <img src={LOGO_SRC} alt="" width={32} height={32} className="size-8 rounded-lg" />
          <span className="font-heading text-lg font-bold tracking-tight">
            VICPORT<span className="text-brand transition-transform duration-500 inline-block group-hover:rotate-180">*</span>
          </span>
        </a>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Navigare principală">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              data-testid={l.id}
              className="rounded-full px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground transition-colors duration-200 hover:bg-ink hover:text-page"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSettings}
            data-testid="vicport-settings-button"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white/60 px-4 text-sm font-medium transition-[background-color,border-color] duration-200 hover:border-ink hover:bg-white"
          >
            <Settings2 className="size-4" />
            <span className="hidden sm:inline">Setări</span>
          </button>
          <a
            href={`${SITE}/feed/`}
            target="_blank"
            rel="noreferrer"
            data-testid="vicport-external-hub-link"
            className="hidden h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-medium text-page transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-brand sm:inline-flex"
          >
            Deschide VicPort <ArrowUpRight className="size-4" />
          </a>
        </div>
      </div>
    </motion.header>
  );
}
