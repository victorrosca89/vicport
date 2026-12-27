import { useState } from "react";
import { About } from "@/components/vicport/About";
import { FolderFeed } from "@/components/vicport/FolderFeed";
import { Footer, Marquee } from "@/components/vicport/Footer";
import { Hero } from "@/components/vicport/Hero";
import { Navbar } from "@/components/vicport/Navbar";
import { PostDialog } from "@/components/vicport/PostDialog";
import { SettingsSheet } from "@/components/vicport/SettingsSheet";
import { FALLBACK_TOPICS, useEffects3D, useFeed } from "@/lib/vicport";
import type { Post } from "@/lib/vicport";

export default function Home() {
  const fx = useEffects3D();
  const feed = useFeed();
  const [openTopic, setOpenTopic] = useState<string | null>(null);
  const [activePost, setActivePost] = useState<Post | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Never gate the page on the fetch: shell + folders render with fallbacks.
  const ok = feed.isSuccess && !feed.isError;
  const posts = ok ? feed.data.posts : [];
  const topics = ok ? feed.data.topics : FALLBACK_TOPICS;
  const year = ok ? feed.data.year : 2026;
  const live = ok ? feed.data.live : feed.isError ? false : null;

  const openFolder = (key: string | null) => {
    setOpenTopic(key);
    if (key) document.getElementById("dosare")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const stats = [
    { label: "Documente publicate", value: posts.length },
    { label: "Vizualizări", value: posts.reduce((s, p) => s + p.view_count, 0) },
    { label: "Aprecieri", value: posts.reduce((s, p) => s + p.like_count, 0) },
    { label: "Dosare tematice", value: topics.length },
  ];

  return (
    <div className="min-h-screen overflow-x-clip bg-page text-ink">
      <Navbar onOpenSettings={() => setSettingsOpen(true)} />
      <main>
        <Hero posts={posts} topics={topics} year={year} live={live} onOpenPost={setActivePost} onOpenTopic={openFolder} />
        <Marquee fx={fx} />
        <FolderFeed
          topics={topics}
          posts={posts}
          loading={feed.isPending}
          openTopic={openTopic}
          onOpenTopic={openFolder}
          onOpenPost={setActivePost}
        />
        <About stats={stats} />
      </main>
      <Footer year={year} />
      <PostDialog post={activePost} onClose={() => setActivePost(null)} />
      <SettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  );
}
