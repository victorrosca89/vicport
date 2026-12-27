import { ArrowUpRight, Eye, FileText, Heart, MessageCircle, Share2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatDate, metaFor } from "@/lib/vicport";
import type { Post } from "@/lib/vicport";

interface PostDialogProps {
  post: Post | null;
  onClose: () => void;
}

export function PostDialog({ post, onClose }: PostDialogProps) {
  const m = post ? metaFor(post.topic) : null;
  return (
    <Dialog open={!!post} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] w-[calc(100%-2rem)] overflow-y-auto border-[#E4DFD5] bg-white p-0 sm:max-w-3xl" data-testid="post-dialog">
        {post && m && (
          <>
            {post.cover_url ? (
              <div className="relative bg-[#121316]">
                <img src={post.cover_url} alt={post.title} className="max-h-[52vh] w-full object-contain" data-testid="post-dialog-cover" />
              </div>
            ) : (
              <div className="flex h-40 items-end p-6" style={{ background: m.color, color: m.ink }}>
                <span className="font-heading text-6xl font-bold tracking-tighter">{m.code}</span>
              </div>
            )}
            <div className="space-y-5 p-6 md:p-8">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em]">
                <span className="rounded px-2 py-1 font-semibold" style={{ background: m.color, color: m.ink }} data-testid="post-dialog-topic">
                  {m.label}
                </span>
                <span className="text-muted-foreground">{formatDate(post.created_at)}</span>
                <span className="text-muted-foreground">· {post.author_name}</span>
                {post.is_demo && <span className="rounded bg-[#E5B630] px-2 py-1 font-bold text-[#1D1905]">Demo</span>}
              </div>
              <DialogTitle className="font-serif text-3xl font-semibold leading-tight tracking-tight md:text-4xl" data-testid="post-dialog-title">
                {post.title}
              </DialogTitle>
              <DialogDescription className="text-base leading-relaxed text-muted-foreground" data-testid="post-dialog-description">
                {post.description || "Fără descriere."}
              </DialogDescription>

              {post.hashtags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {post.hashtags.map((h) => (
                    <span key={h} className="rounded bg-[#FCEEE9] px-2 py-1 font-mono text-xs text-[#A83620]">#{h}</span>
                  ))}
                </div>
              )}

              <dl className="grid grid-cols-4 gap-2 border-y border-line py-4" data-testid="post-dialog-stats">
                {[
                  { icon: Eye, label: "Vizualizări", v: post.view_count },
                  { icon: Heart, label: "Aprecieri", v: post.like_count },
                  { icon: MessageCircle, label: "Comentarii", v: post.comment_count },
                  { icon: Share2, label: "Distribuiri", v: post.share_count },
                ].map(({ icon: Icon, label, v }) => (
                  <div key={label}>
                    <dt className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                      <Icon className="size-3" /> <span className="hidden sm:inline">{label}</span>
                    </dt>
                    <dd className="mt-1 font-heading text-2xl font-bold">{v}</dd>
                  </div>
                ))}
              </dl>

              {post.attachments.length > 0 && (
                <div>
                  <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Atașamente</p>
                  <ul className="space-y-2">
                    {post.attachments.map((a, i) => (
                      <li key={`${a.name}-${i}`}>
                        <a
                          href={a.url ?? post.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5 text-sm transition-colors duration-200 hover:border-ink"
                          data-testid={`post-dialog-attachment-${i}`}
                        >
                          <FileText className="size-4 text-brand" /> {a.name}
                          <span className="ml-auto font-mono text-[10px] uppercase text-muted-foreground">{a.kind}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <a
                href={post.url}
                target="_blank"
                rel="noreferrer"
                data-testid="post-dialog-open-link"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-medium text-page transition-colors duration-200 hover:bg-brand"
              >
                Deschide în VicPort — comentarii & aprecieri <ArrowUpRight className="size-4" />
              </a>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
