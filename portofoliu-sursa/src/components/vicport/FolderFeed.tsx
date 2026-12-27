import { ArrowUpRight, Eye, Heart, MessageCircle, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { formatDate, metaFor, SITE, useEffects3D } from "@/lib/vicport";
import type { Post, Topic } from "@/lib/vicport";
import { Tilt } from "./Tilt";

interface FolderFeedProps {
  topics: Topic[];
  posts: Post[];
  loading: boolean;
  openTopic: string | null;
  onOpenTopic: (key: string | null) => void;
  onOpenPost: (p: Post) => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export function FolderFeed({ topics, posts, loading, openTopic, onOpenTopic, onOpenPost }: FolderFeedProps) {
  const fx = useEffects3D();
  const byTopic = (k: string) => posts.filter((p) => p.topic === k);

  return (
    <section id="dosare" className="scroll-mt-20 px-5 py-20 md:px-10 md:py-28" data-testid="folder-feed-section">
      <div className="mx-auto max-w-[1440px]">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6, ease: EASE }}
          className="mb-12 grid gap-6 md:mb-16 md:grid-cols-[1fr_auto] md:items-end"
        >
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">[.Arhivă / Feed]</p>
            <h2 className="mt-3 font-heading text-5xl font-bold tracking-[-0.04em] md:text-7xl" data-testid="folder-feed-title">
              Dosarele lucrărilor
            </h2>
          </div>
          <p className="max-w-sm text-base text-muted-foreground md:text-right">
            Fiecare temă e un dosar fizic. Treci cu mouse-ul ca să-l ridici, apasă ca să-l deschizi și să răsfoiești documentele.
          </p>
        </motion.div>

        <AnimatePresence mode="wait">
          {openTopic ? (
            <OpenFolder
              key="open"
              topicKey={openTopic}
              topics={topics}
              posts={byTopic(openTopic)}
              fx={fx}
              onSwitch={onOpenTopic}
              onOpenPost={onOpenPost}
            />
          ) : fx ? (
            <FolderStack key="stack" topics={topics} byTopic={byTopic} loading={loading} onOpen={onOpenTopic} />
          ) : (
            <FolderGrid key="grid" topics={topics} byTopic={byTopic} onOpen={onOpenTopic} />
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

// ---------- Closed: 3D stack ----------
interface ClosedProps {
  topics: Topic[];
  byTopic: (k: string) => Post[];
  onOpen: (k: string) => void;
}

function FolderStack({ topics, byTopic, loading, onOpen }: ClosedProps & { loading: boolean }) {
  const n = topics.length;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: 40, transition: { duration: 0.3 } }}
      className="relative mx-auto max-w-[1100px] [--fo:62px] md:[--fo:86px]"
      style={{ perspective: 1800, height: `calc(var(--fo) * ${n - 1} + 380px)` }}
      data-testid="folder-stack"
      aria-busy={loading}
    >
      <div className="preserve-3d absolute inset-0" style={{ transform: "rotateX(16deg)", transformOrigin: "50% 100%" }}>
        {topics.map((t, i) => (
          <FolderCard key={t.key} topic={t} index={i} total={n} posts={byTopic(t.key)} onOpen={onOpen} />
        ))}
      </div>
    </motion.div>
  );
}

interface FolderCardProps {
  topic: Topic;
  index: number;
  total: number;
  posts: Post[];
  onOpen: (k: string) => void;
}

function FolderCard({ topic, index, total, posts, onOpen }: FolderCardProps) {
  const m = metaFor(topic.key);
  const tabLeft = 4 + (index * 72) / Math.max(1, total - 1);
  const isFront = index === total - 1;
  return (
    <motion.button
      type="button"
      onClick={() => onOpen(topic.key)}
      data-testid={`vicport-folder-card-${topic.key}`}
      aria-label={`Deschide dosarul ${m.label}`}
      className="group absolute inset-x-0 h-[380px] cursor-pointer text-left outline-none"
      style={{ top: `calc(var(--fo) * ${index})`, zIndex: index + 1 }}
      initial={{ opacity: 0, y: 120, rotateX: -30 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.9, delay: index * 0.09, ease: EASE }}
      whileHover={{ y: -34, transition: { type: "spring", stiffness: 300, damping: 20 } }}
      whileFocus={{ y: -34 }}
    >
      {/* Papers peeking out of the folder */}
      {posts.length > 0 && (
        <div className="absolute -top-5 right-[8%] hidden h-24 md:block w-[38%] transition-transform duration-500 ease-out group-hover:-translate-y-5">
          <div className="paper-grain absolute inset-0 rotate-[2.5deg] rounded-sm border border-[#E4DFD5] shadow-sm" />
          <div className="paper-grain absolute inset-0 -rotate-[1.5deg] rounded-sm border border-[#E4DFD5] p-2.5 shadow-sm">
            <p className="line-clamp-1 font-mono text-[9px] uppercase tracking-[0.14em] text-[#5A5D66]">Document · {formatDate(posts[0].created_at)}</p>
            <p className="mt-1 line-clamp-1 font-serif text-sm font-semibold text-ink">{posts[0].title}</p>
          </div>
        </div>
      )}

      {/* Tab */}
      <div
        className="folder-tab absolute -top-[34px] right-3 flex h-[36px] w-[24%] min-w-[120px] items-center justify-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] md:left-[var(--tl)] md:right-auto md:text-[11px]"
        style={{ ["--tl" as string]: `${tabLeft}%`, background: m.color, color: m.ink }}
      >
        <span className="opacity-70">{m.code}</span> {m.label}
      </div>

      {/* Body */}
      <div
        className="relative h-full overflow-hidden rounded-xl shadow-[0_-10px_30px_-12px_rgba(18,19,22,0.35)] transition-shadow duration-300 group-hover:shadow-[0_-24px_50px_-16px_rgba(18,19,22,0.5)] group-focus-visible:ring-4 group-focus-visible:ring-ink/30"
        style={{ background: m.color, color: m.ink }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent" />
        <div className="relative flex h-[62px] items-center justify-between px-5 md:h-[86px] md:px-8">
          <div className="flex items-baseline gap-3 md:gap-5">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] opacity-75">Dosar {m.code}</span>
            <span className="font-heading text-2xl font-bold tracking-tight md:text-4xl">{m.label}</span>
          </div>
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.16em] opacity-80 md:inline md:text-xs" data-testid={`folder-count-${topic.key}`}>
            {topic.count} {topic.count === 1 ? "document" : "documente"}
          </span>
        </div>
        {isFront && (
          <div className="relative grid gap-6 px-5 pb-6 md:grid-cols-[1fr_auto] md:px-8">
            <p className="max-w-md font-heading text-xl font-medium leading-snug opacity-90 md:text-2xl">{m.blurb}</p>
            <span className="inline-flex h-11 items-center gap-2 self-end rounded-full bg-black/20 px-5 text-sm font-medium backdrop-blur transition-colors duration-200 group-hover:bg-black/35">
              Deschide dosarul <ArrowUpRight className="size-4" />
            </span>
          </div>
        )}
        <span className="absolute bottom-4 right-6 font-heading text-[7rem] font-bold leading-none tracking-tighter opacity-10 md:text-[10rem]">
          {m.code}
        </span>
      </div>
    </motion.button>
  );
}

// ---------- Closed: flat grid (Efecte 3D off) ----------
function FolderGrid({ topics, byTopic, onOpen }: ClosedProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="grid gap-x-5 gap-y-12 pt-8 sm:grid-cols-2 lg:grid-cols-3"
      data-testid="folder-grid"
    >
      {topics.map((t) => {
        const m = metaFor(t.key);
        const first = byTopic(t.key)[0];
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => onOpen(t.key)}
            data-testid={`vicport-folder-card-${t.key}`}
            className="group relative text-left transition-transform duration-200 hover:-translate-y-1"
          >
            <div className="folder-tab absolute -top-[30px] left-5 flex h-[32px] w-32 items-center justify-center font-mono text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ background: m.color, color: m.ink }}>
              {m.code} {m.label}
            </div>
            <div className="flex h-56 flex-col justify-between rounded-xl p-6" style={{ background: m.color, color: m.ink }}>
              <div>
                <p className="font-heading text-3xl font-bold tracking-tight">{m.label}</p>
                <p className="mt-2 text-sm opacity-85">{m.blurb}</p>
              </div>
              <div className="flex items-end justify-between gap-4">
                <span className="line-clamp-1 font-mono text-[11px] uppercase tracking-[0.14em] opacity-80">
                  {first ? first.title : "Dosar în lucru"}
                </span>
                <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.14em]">{t.count} doc.</span>
              </div>
            </div>
          </button>
        );
      })}
    </motion.div>
  );
}

// ---------- Open folder: paper document + side tab rail ----------
interface OpenProps {
  topicKey: string;
  topics: Topic[];
  posts: Post[];
  fx: boolean;
  onSwitch: (k: string | null) => void;
  onOpenPost: (p: Post) => void;
}

function OpenFolder({ topicKey, topics, posts, fx, onSwitch, onOpenPost }: OpenProps) {
  const m = metaFor(topicKey);
  return (
    <motion.div
      initial={{ opacity: 0, y: 60 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 60, transition: { duration: 0.3 } }}
      transition={{ duration: 0.6, ease: EASE }}
      className="flex flex-col-reverse gap-4 md:flex-row"
      style={{ perspective: 1600 }}
      data-testid="open-folder"
    >
      <motion.div
        key={topicKey}
        initial={{ opacity: 0.6 }}
        animate={{ opacity: 1 }}
        className="relative flex-1 rounded-2xl p-3 pt-16 md:p-6 md:pt-20"
        style={{ background: m.color, color: m.ink }}
      >
        <div className="absolute inset-x-4 top-4 flex items-center justify-between md:inset-x-6 md:top-6">
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] opacity-75">Dosar {m.code}</span>
            <span className="font-heading text-2xl font-bold tracking-tight md:text-3xl" data-testid="open-folder-title">{m.label}</span>
          </div>
          <button
            type="button"
            onClick={() => onSwitch(null)}
            data-testid="open-folder-close-button"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-black/20 px-4 text-sm font-medium backdrop-blur transition-colors duration-200 hover:bg-black/40"
          >
            <X className="size-4" /> Închide dosarul
          </button>
        </div>

        <motion.div
          key={`paper-${topicKey}`}
          initial={fx ? { opacity: 0, y: 120, rotateX: -35 } : { opacity: 0 }}
          animate={fx ? { opacity: 1, y: 0, rotateX: 0 } : { opacity: 1 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
          style={{ transformOrigin: "50% 100%" }}
          className="paper-grain relative min-h-[420px] rounded-lg border border-[#E4DFD5] py-8 pl-12 pr-5 text-ink shadow-[0_30px_60px_-25px_rgba(0,0,0,0.5)] md:py-12 md:pl-24 md:pr-12"
          data-testid="open-folder-paper"
        >
          {/* binder holes */}
          <div className="absolute bottom-0 left-4 top-0 flex flex-col justify-evenly md:left-8">
            {[0, 1, 2].map((h) => (
              <span key={h} className="size-4 rounded-full bg-[#DDD8CE] shadow-[inset_0_2px_3px_rgba(0,0,0,0.25)] md:size-5" />
            ))}
          </div>
          <div className="mb-8 flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-[#D8D2C5] pb-6">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#5A5D66]">Index · {m.blurb}</p>
              <h3 className="mt-2 font-serif text-3xl font-semibold tracking-tight md:text-5xl">
                Fragmente {m.code}
                <span className="text-[#5A5D66]">/{String(posts.length).padStart(2, "0")}</span>
              </h3>
            </div>
            <span className="rotate-[-6deg] rounded border-2 border-[#C7442A] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C7442A]">
              Arhivat · VicPort
            </span>
          </div>

          {posts.length === 0 ? (
            <div className="py-12" data-testid="open-folder-empty">
              <p className="font-serif text-2xl italic md:text-3xl">Dosar în lucru —</p>
              <p className="mt-2 max-w-md text-[#5A5D66]">Documentele din această temă sunt în curs de clasificare. Revino curând sau răsfoiește celelalte dosare.</p>
              <a
                href={`${SITE}/feed/`}
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] underline-offset-4 hover:text-brand hover:underline"
                data-testid="open-folder-empty-link"
              >
                Vezi feedul complet VicPort <ArrowUpRight className="size-3.5" />
              </a>
            </div>
          ) : (
            <ol className="space-y-6">
              {posts.map((p, i) => (
                <motion.li
                  key={p.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.25 + i * 0.08, ease: EASE }}
                >
                  <PostDocument post={p} index={i} onOpen={() => onOpenPost(p)} />
                </motion.li>
              ))}
            </ol>
          )}
        </motion.div>
      </motion.div>

      {/* Tab rail — folders stay reachable as side tabs */}
      <nav className="flex gap-2 overflow-x-auto md:w-[84px] md:flex-col md:overflow-visible" aria-label="Alte dosare" data-testid="folder-tab-rail">
        {topics.map((t) => {
          const tm = metaFor(t.key);
          const active = t.key === topicKey;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => onSwitch(t.key)}
              data-testid={`vicport-topic-tab-${t.key}`}
              aria-pressed={active}
              className={`flex shrink-0 items-center justify-between gap-3 rounded-xl px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] transition-[transform,opacity] duration-300 md:h-36 md:flex-col md:px-0 md:py-4 ${
                active ? "md:-translate-x-3" : "opacity-80 hover:opacity-100 md:hover:-translate-x-2"
              }`}
              style={{ background: tm.color, color: tm.ink }}
            >
              <span>{tm.code}</span>
              <span className="md:[writing-mode:vertical-rl] md:rotate-180">{tm.label}</span>
            </button>
          );
        })}
      </nav>
    </motion.div>
  );
}

function PostDocument({ post, index, onOpen }: { post: Post; index: number; onOpen: () => void }) {
  return (
    <Tilt max={4}>
      <button
        type="button"
        onClick={onOpen}
        data-testid={`vicport-post-item-${post.id}`}
        className="group grid w-full gap-5 rounded-lg border border-[#E4DFD5] bg-white/70 p-4 text-left shadow-sm transition-[box-shadow,border-color] duration-300 hover:border-ink/30 hover:shadow-[0_20px_40px_-20px_rgba(18,19,22,0.35)] sm:grid-cols-[200px_1fr] md:p-5"
      >
        <div className="relative aspect-[4/3] overflow-hidden rounded bg-[#ECEAE3]">
          {post.cover_url ? (
            <img src={post.cover_url} alt={post.title} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" />
          ) : (
            <div className="grid h-full place-items-center font-heading text-6xl font-bold text-[#D8D2C5]">{String(index + 1).padStart(2, "0")}</div>
          )}
          {post.is_demo && (
            <span className="absolute left-2 top-2 rounded bg-[#E5B630] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#1D1905]">Demo</span>
          )}
        </div>
        <div className="flex flex-col justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#5A5D66]">
              Nr. {String(index + 1).padStart(3, "0")} · {formatDate(post.created_at)}
            </p>
            <h4 className="mt-2 font-serif text-2xl font-semibold leading-tight tracking-tight transition-colors duration-200 group-hover:text-brand md:text-3xl">
              {post.title}
            </h4>
            {post.description && <p className="mt-2 line-clamp-2 text-[#5A5D66]">{post.description}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#5A5D66]">
            {post.hashtags.map((h) => (
              <span key={h} className="rounded bg-[#FCEEE9] px-2 py-0.5 text-[#A83620]">#{h}</span>
            ))}
            <span className="inline-flex items-center gap-1"><Eye className="size-3.5" />{post.view_count}</span>
            <span className="inline-flex items-center gap-1"><Heart className="size-3.5" />{post.like_count}</span>
            <span className="inline-flex items-center gap-1"><MessageCircle className="size-3.5" />{post.comment_count}</span>
            <span className="ml-auto inline-flex items-center gap-1 font-semibold text-ink">
              Vezi documentul <ArrowUpRight className="size-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </button>
    </Tilt>
  );
}
