import { animate, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useEffects3D } from "@/lib/vicport";

interface AboutProps {
  stats: { label: string; value: number }[];
}

function Counter({ value, testId }: { value: number; testId: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, value, { duration: 1.6, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [inView, value]);
  return (
    <span ref={ref} data-testid={testId}>
      {n.toLocaleString("ro-RO")}
    </span>
  );
}

const Mark = ({ c, children }: { c: string; children: string }) => <span style={{ color: c }}>{children}</span>;

export function About({ stats }: AboutProps) {
  const fx = useEffects3D();
  return (
    <section id="despre" className="scroll-mt-20 px-5 py-20 md:px-10 md:py-28" data-testid="about-section">
      <div className="mx-auto grid max-w-[1440px] gap-14 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <motion.h2
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="font-mono text-6xl font-medium uppercase tracking-[-0.06em] md:text-8xl"
            data-testid="about-title"
          >
            [.Despre]
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="mt-10 font-mono text-base uppercase leading-[1.6] tracking-tight md:text-xl"
          >
            VicPort este spațiul lui Roșca Victor pentru <Mark c="#3978B9">proiecte, articole și idei</Mark> — de la{" "}
            <Mark c="#E85B3F">design și publicitate</Mark> la <Mark c="#5C946A">biologie, inginerie și educație</Mark>. Un singur
            loc, fără algoritmi care decid ce vezi.
          </motion.p>
          <motion.p
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="mt-8 font-mono text-base uppercase leading-[1.6] tracking-tight md:text-xl"
          >
            Design fără zgomot. <span className="bg-[#3978B9] px-1.5 text-white">Arhivă structurată.</span> Proiecte cu identitate —
            publicate și <Mark c="#C7442A">administrate personal</Mark>
            <span className="animate-blink">_</span>
          </motion.p>
        </div>

        <div className="relative flex flex-col justify-end">
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -right-6 -top-10 font-heading text-[16rem] font-bold leading-none text-[#3978B9]/80 md:text-[22rem] ${fx ? "animate-spin-slow" : ""}`}
          >
            *
          </span>
          <dl className="relative grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line" data-testid="about-stats">
            {stats.map((s, i) => (
              <div key={s.label} className="bg-page/90 p-6 backdrop-blur md:p-8">
                <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{s.label}</dt>
                <dd className="mt-3 font-heading text-5xl font-bold tracking-tighter md:text-6xl">
                  <Counter value={s.value} testId={`about-stat-${i}`} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
