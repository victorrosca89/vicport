import { ArrowDown } from "lucide-react";
import { motion, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import type { MotionValue } from "motion/react";
import { useRef } from "react";
import type { PointerEvent } from "react";
import { metaFor, useEffects3D } from "@/lib/vicport";
import type { Post, Topic } from "@/lib/vicport";

interface HeroProps {
  posts: Post[];
  topics: Topic[];
  year: number;
  live: boolean | null;
  onOpenPost: (p: Post) => void;
  onOpenTopic: (key: string) => void;
}

type Card =
  | { kind: "post"; post: Post }
  | { kind: "topic"; topic: Topic };

const LETTERS = ["V", "I", "C", "P", "O", "R", "T"];
// Deliberately "broken" baseline — the reference's cut-up display type.
const OFFSETS = [0, -0.05, 0.04, -0.02, 0.06, -0.04, 0.02];
const ROTS = [-6, 4, -3, 7, -5, 3];
const DEPTHS = [34, 18, 46, 24, 40, 14];

export function Hero({ posts, topics, year, live, onOpenPost, onOpenTopic }: HeroProps) {
  const fx = useEffects3D();
  const ref = useRef<HTMLElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const smx = useSpring(mx, { stiffness: 80, damping: 20 });
  const smy = useSpring(my, { stiffness: 80, damping: 20 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const wordY = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const wordScale = useTransform(scrollYProgress, [0, 1], [1, 0.92]);

  const covers: Card[] = posts.filter((p) => p.cover_url).map((post) => ({ kind: "post", post }));
  const plates: Card[] = topics.map((topic) => ({ kind: "topic", topic }));
  const cards = [...covers, ...plates].slice(0, 6);

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (!fx) return;
    mx.set(e.clientX / window.innerWidth - 0.5);
    my.set(e.clientY / window.innerHeight - 0.5);
  };

  return (
    <section
      id="top"
      ref={ref}
      onPointerMove={onMove}
      className="relative overflow-hidden px-5 pt-24 md:px-10 md:pt-28"
      data-testid="hero-section"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="flex items-start justify-between font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground md:text-xs">
          <span data-testid="hero-owner-label">[ Roșca Victor / Portofoliu creativ ]</span>
          <span className="text-right" data-testid="hero-archive-label">
            [ Arhivă activă {year} ]
          </span>
        </div>

        <motion.h1
          style={fx ? { y: wordY, scale: wordScale } : undefined}
          className="relative mt-10 flex select-none items-start justify-between font-heading font-bold leading-[0.78] tracking-[-0.06em] text-ink md:mt-14"
          aria-label="VicPort"
          data-testid="vicport-hero-title"
        >
          {LETTERS.map((ch, i) => (
            <span key={i} className="inline-block overflow-hidden pb-[0.04em]" aria-hidden="true">
              <motion.span
                className="inline-block text-[clamp(4.2rem,17.5vw,19rem)]"
                initial={{ y: "105%" }}
                animate={{ y: `${OFFSETS[i] * 100}%` }}
                transition={{ duration: 0.9, delay: 0.08 * i, ease: [0.16, 1, 0.3, 1] }}
              >
                {ch}
              </motion.span>
            </span>
          ))}
          <motion.span
            aria-hidden="true"
            className={`inline-block text-[clamp(4.2rem,17.5vw,19rem)] text-brand ${fx ? "animate-spin-slow" : ""}`}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
            style={{ lineHeight: 0.9, transformOrigin: "50% 45%" }}
          >
            *
          </motion.span>
        </motion.h1>

        {/* Poster belt — overlaps the base of the giant word, like prints laid on the table */}
        <div
          className="relative z-10 -mt-[6vw] grid grid-cols-3 gap-3 sm:gap-4 md:-mt-[7vw] md:grid-cols-6 md:gap-5"
          style={{ perspective: 1400 }}
          data-testid="hero-poster-belt"
        >
          {cards.map((c, i) => (
            <PosterCard
              key={c.kind === "post" ? c.post.id : c.topic.key}
              card={c}
              index={i}
              fx={fx}
              mx={smx}
              my={smy}
              scroll={scrollYProgress}
              onClick={() => (c.kind === "post" ? onOpenPost(c.post) : onOpenTopic(c.topic.key))}
            />
          ))}
        </div>

        <div className="mt-16 grid gap-10 pb-14 md:mt-24 md:grid-cols-[1fr_auto] md:items-end">
          <ul className="space-y-1.5 font-heading text-lg font-medium uppercase tracking-tight md:text-2xl" data-testid="hero-services-list">
            {topics.map((t) => (
              <li key={t.key}>
                <button
                  type="button"
                  onClick={() => onOpenTopic(t.key)}
                  className="group inline-flex items-baseline gap-3 text-left transition-colors duration-200 hover:text-brand"
                  data-testid={`hero-service-${t.key}`}
                >
                  <span className="font-mono text-[11px] text-muted-foreground">{metaFor(t.key).code}</span>
                  {metaFor(t.key).label} — {metaFor(t.key).blurb.replace(/\.$/, "")}
                  <span className="translate-x-0 opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-1 group-hover:opacity-100">→</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-col items-start gap-5 md:items-end">
            <span
              className="inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em]"
              data-testid="hero-live-status"
            >
              <span className={`size-2 rounded-full ${live ? "bg-[#5C946A]" : live === false ? "bg-[#E5B630]" : "bg-line"}`} />
              {live ? "Feed live" : live === false ? "Mod demonstrativ" : "Se conectează…"}
            </span>
            <span className="font-heading text-5xl font-bold tracking-tighter md:text-7xl" data-testid="hero-year">
              {year}
            </span>
            <a
              href="#dosare"
              className="group inline-flex h-12 items-center gap-3 rounded-full bg-ink pl-6 pr-2 text-sm font-medium text-page transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-brand"
              data-testid="hero-explore-cta"
            >
              Explorează dosarele
              <span className="grid size-8 place-items-center rounded-full bg-page text-ink transition-transform duration-300 group-hover:rotate-[-45deg]">
                <ArrowDown className="size-4" />
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

interface PosterProps {
  card: Card;
  index: number;
  fx: boolean;
  mx: MotionValue<number>;
  my: MotionValue<number>;
  scroll: MotionValue<number>;
  onClick: () => void;
}

function PosterCard({ card, index, fx, mx, my, scroll, onClick }: PosterProps) {
  const depth = DEPTHS[index % DEPTHS.length];
  const x = useTransform(mx, (v) => v * depth * 1.4);
  const y = useTransform([my, scroll], ([a, b]: number[]) => a * depth + b * -depth * 6);
  const rotY = useTransform(mx, (v) => v * 18);
  const rot = ROTS[index % ROTS.length];
  const label = card.kind === "post" ? card.post.title : `Dosar ${metaFor(card.topic.key).label}`;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={label}
      data-testid={`hero-poster-${index}`}
      initial={{ opacity: 0, y: 80, rotate: 0 }}
      animate={{ opacity: 1, y: 0, rotate: fx ? rot : 0 }}
      transition={{ duration: 0.9, delay: 0.5 + index * 0.08, ease: [0.16, 1, 0.3, 1] }}
      whileHover={fx ? { scale: 1.06, rotate: 0, zIndex: 20 } : { scale: 1.02 }}
      className={`relative aspect-[3/4] cursor-pointer text-left ${index >= 3 ? "hidden md:block" : ""}`}
    >
      <motion.div
        style={fx ? { x, y, rotateY: rotY } : undefined}
        className="h-full w-full overflow-hidden rounded-[4px] shadow-[0_24px_50px_-18px_rgba(18,19,22,0.45),0_2px_6px_rgba(18,19,22,0.12)]"
      >
        {card.kind === "post" ? <CoverFace post={card.post} /> : <PlateFace topic={card.topic} />}
      </motion.div>
    </motion.button>
  );
}

function CoverFace({ post }: { post: Post }) {
  const m = metaFor(post.topic);
  return (
    <div className="relative h-full w-full bg-ink">
      <img src={post.cover_url ?? ""} alt={post.title} className="h-full w-full object-cover" loading="eager" />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 pt-10">
        <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-white/80">{m.label} · nou</span>
        <p className="mt-1 line-clamp-2 font-heading text-sm font-bold leading-tight text-white md:text-base">{post.title}</p>
      </div>
    </div>
  );
}

function PlateFace({ topic }: { topic: Topic }) {
  const m = metaFor(topic.key);
  return (
    <div className="relative flex h-full w-full flex-col justify-between p-3 md:p-4" style={{ background: m.color, color: m.ink }}>
      <div className="flex items-start justify-between font-mono text-[9px] font-semibold uppercase tracking-[0.18em] md:text-[10px]">
        <span>Dosar</span>
        <span>{m.code}</span>
      </div>
      <span className="font-heading text-[clamp(3rem,7vw,6.5rem)] font-bold leading-none tracking-tighter opacity-95">{m.code}</span>
      <div>
        <p className="font-heading text-base font-bold uppercase leading-none tracking-tight md:text-xl">{m.label}</p>
        <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] opacity-75 md:text-[10px]">
          {topic.count} {topic.count === 1 ? "document" : "documente"}
        </p>
      </div>
    </div>
  );
}
