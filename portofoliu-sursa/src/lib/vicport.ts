import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { apiGet } from "@/lib/api";

// Mirrors backend/models/vicport.py — keep in sync.
export interface Attachment {
  name: string;
  kind: string;
  url: string | null;
}

export interface Post {
  id: string;
  title: string;
  description: string;
  topic: string;
  hashtags: string[];
  author_name: string;
  created_at: string | null;
  like_count: number;
  comment_count: number;
  view_count: number;
  share_count: number;
  cover_url: string | null;
  attachments: Attachment[];
  url: string;
  is_demo: boolean;
}

export interface Topic {
  key: string;
  label: string;
  color: string;
  count: number;
}

export interface FeedResponse {
  live: boolean;
  year: number;
  owner: string;
  posts: Post[];
  topics: Topic[];
}

export const SITE = "https://victorrosca89.github.io/vicport";

export const PLATFORM_LINKS = [
  { key: "feed", label: "Feed clasic", href: `${SITE}/feed/` },
  { key: "about", label: "Despre", href: `${SITE}/about/` },
  { key: "saved", label: "Salvate", href: `${SITE}/saved/` },
  { key: "inbox", label: "Inbox", href: `${SITE}/inbox/` },
  { key: "studio", label: "Studio", href: `${SITE}/studio/` },
  { key: "login", label: "Autentificare", href: `${SITE}/feed/?login=1` },
];

export interface TopicMeta {
  label: string;
  color: string;
  ink: string;
  code: string;
  blurb: string;
}

export const TOPIC_META: Record<string, TopicMeta> = {
  design: { label: "Design", color: "#E85B3F", ink: "#FFFFFF", code: "01", blurb: "Afișe, campanii și identitate vizuală." },
  tehnologie: { label: "Tehnologie", color: "#3978B9", ink: "#FFFFFF", code: "02", blurb: "Cod, aparate și proiecte digitale." },
  biologie: { label: "Biologie", color: "#5C946A", ink: "#FFFFFF", code: "03", blurb: "Celule, plante și viață." },
  educatie: { label: "Educație", color: "#E5B630", ink: "#1D1905", code: "04", blurb: "Ghiduri, notițe și învățare." },
  inginerie: { label: "Diverse", color: "#24272B", ink: "#FFFFFF", code: "05", blurb: "Inginerie, idei și experimente." },
};

export const FALLBACK_TOPICS: Topic[] = Object.entries(TOPIC_META).map(([key, m]) => ({
  key,
  label: m.label,
  color: m.color,
  count: 0,
}));

export const metaFor = (key: string): TopicMeta => TOPIC_META[key] ?? TOPIC_META.inginerie;

// Static export (GitHub Pages): set VITE_VICPORT_API at build time and the page reads the
// public VicPort API directly, mapping it the same way backend/routers/vicport.py does.
const STATIC_API: string | undefined = import.meta.env.VITE_VICPORT_API;
export const LOGO_SRC = STATIC_API ? "assets/logo-96.png" : "/logo-96.png";

interface RawPost {
  id: string;
  title?: string;
  description?: string;
  topic?: string;
  status?: string;
  hashtags?: string[];
  authorName?: string;
  publishedAt?: string;
  createdAt?: string;
  likeCount?: number;
  commentCount?: number;
  views?: number;
  shareCount?: number;
  coverUrl?: string;
  attachmentsMeta?: { name?: string; kind?: string; url?: string }[];
}

async function fetchStaticFeed(base: string): Promise<FeedResponse> {
  const res = await fetch(`${base}/api/posts?limit=50`);
  if (!res.ok) throw new Error(`VicPort API ${res.status}`);
  const items: RawPost[] = (await res.json()).items ?? [];
  const posts: Post[] = items
    .filter((r) => r.id && (r.status ?? "published") === "published")
    .map((r) => {
      const attachments = (r.attachmentsMeta ?? []).map((a) => ({ name: a.name || "fișier", kind: a.kind || "file", url: a.url ?? null }));
      return {
        id: String(r.id),
        title: r.title || "Fără titlu",
        description: r.description || "",
        topic: r.topic && r.topic in TOPIC_META ? r.topic : "inginerie",
        hashtags: (r.hashtags ?? []).map((h) => String(h).replace(/^#/, "")),
        author_name: r.authorName || "Roșca Victor",
        created_at: r.publishedAt || r.createdAt || null,
        like_count: r.likeCount ?? 0,
        comment_count: r.commentCount ?? 0,
        view_count: r.views ?? 0,
        share_count: r.shareCount ?? 0,
        cover_url: r.coverUrl || attachments.find((a) => a.kind === "image" && a.url)?.url || null,
        attachments,
        url: `${SITE}/post/?id=${r.id}`,
        is_demo: false,
      };
    });
  const topics = FALLBACK_TOPICS.map((t) => ({ ...t, count: posts.filter((p) => p.topic === t.key).length }));
  return { live: true, year: new Date().getFullYear(), owner: "Roșca Victor", posts, topics };
}

export function useFeed() {
  return useQuery({
    queryKey: ["vicport-feed"],
    queryFn: () => (STATIC_API ? fetchStaticFeed(STATIC_API) : apiGet<FeedResponse>("/vicport/feed")),
    staleTime: 60_000,
    retry: 1,
  });
}

export function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("ro-RO", { day: "2-digit", month: "long", year: "numeric" });
}

// ---- "Efecte 3D" preference (default ON), persisted in localStorage ----
const FX_KEY = "vicport_3d_effects";
const FX_EVENT = "vicport-fx-change";

function readFx(): boolean {
  try {
    return localStorage.getItem(FX_KEY) !== "off";
  } catch {
    return true;
  }
}

function subscribeFx(cb: () => void) {
  window.addEventListener(FX_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(FX_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function setEffects3D(on: boolean) {
  try {
    localStorage.setItem(FX_KEY, on ? "on" : "off");
  } catch {
    /* private mode — state still flips for this tab via the event */
  }
  window.dispatchEvent(new Event(FX_EVENT));
}

export function useEffects3D(): boolean {
  return useSyncExternalStore(subscribeFx, readFx, () => true);
}
