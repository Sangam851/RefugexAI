import { ExternalLink } from "lucide-react";
import type { SearchSource } from "@/lib/attachment";

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Perplexity-style horizontal row of source cards shown above an answer. */
export function SearchSources({ sources }: { sources: SearchSource[] }) {
  if (!sources.length) return null;

  return (
    <div className="mb-3 w-full">
      <div className="mb-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
        <ExternalLink className="h-3.5 w-3.5" />
        <span>
          {sources.length} source{sources.length === 1 ? "" : "s"}
        </span>
      </div>
      <div className="scrollbar-thin flex gap-2 overflow-x-auto pb-1">
        {sources.map((s, i) => {
          const host = hostOf(s.url);
          return (
            <a
              key={`${s.url}-${i}`}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex w-44 shrink-0 flex-col gap-1.5 rounded-xl border border-border bg-card/60 p-2.5 transition hover:border-primary/50 hover:bg-card"
            >
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <img
                  src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`}
                  alt=""
                  width={14}
                  height={14}
                  loading="lazy"
                  className="h-3.5 w-3.5 rounded-sm"
                />
                <span className="truncate">{host}</span>
                <span className="ml-auto shrink-0 tabular-nums">{i + 1}</span>
              </div>
              <span className="line-clamp-2 text-xs leading-snug text-foreground/90 group-hover:text-foreground">
                {s.title || host}
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}

/** Small pill buttons with related follow-up questions. */
export function FollowUps({
  questions,
  onSelect,
}: {
  questions: string[];
  onSelect?: (q: string) => void;
}) {
  if (!questions.length || !onSelect) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {questions.map((q, i) => (
        <button
          key={`${q}-${i}`}
          onClick={() => onSelect(q)}
          className="rounded-full border border-border bg-card/60 px-3 py-1.5 text-xs text-muted-foreground transition hover:border-primary/50 hover:text-foreground"
        >
          {q}
        </button>
      ))}
    </div>
  );
}