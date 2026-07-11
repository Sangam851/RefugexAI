import { NavLink } from "react-router-dom";
import { PageShell } from "@/components/layout/PageShell";
import { useThreads } from "@/hooks/useThreads";
import { Loader2, MessageSquare, Pin } from "lucide-react";

export default function History() {
  const { threads, loading } = useThreads();

  return (
    <PageShell title="History">
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : threads.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No conversations yet. Start one from the Chat tab.
        </div>
      ) : (
        <ul className="space-y-2">
          {threads.map((t) => (
            <li key={t.id}>
              <NavLink
                to={`/c/${t.id}`}
                className="flex items-center gap-3 rounded-xl border border-border bg-card/70 p-4 transition hover:bg-muted"
              >
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {new Date(t.updatedAt).toLocaleString()} · {t.messages.length} messages
                  </p>
                </div>
                {t.pinned && <Pin className="h-4 w-4 text-primary" />}
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}