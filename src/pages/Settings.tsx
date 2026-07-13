import { useState } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/theme-provider";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useNavigate, NavLink } from "react-router-dom";
import {
  Sun,
  Moon,
  Monitor,
  Download,
  Trash2,
  ShieldCheck,
  FileText,
  Info,
  MessageSquareHeart,
  Loader2,
  ChevronRight,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<null | "export" | "delete">(null);

  const exportChats = async () => {
    if (!user) return;
    setBusy("export");
    try {
      const [{ data: threads }, { data: messages }] = await Promise.all([
        supabase.from("threads").select("*").order("created_at"),
        supabase.from("messages").select("*").order("created_at"),
      ]);
      const blob = new Blob(
        [JSON.stringify({ exportedAt: new Date().toISOString(), threads, messages }, null, 2)],
        { type: "application/json" }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sajilox-chats-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Export ready");
    } catch (e) {
      toast.error("Export failed", { description: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const deleteAllChats = async () => {
    if (!user) return;
    setBusy("delete");
    // Delete threads — messages cascade via RLS-scoped delete below.
    const { error: mErr } = await supabase.from("messages").delete().eq("user_id", user.id);
    const { error: tErr } = await supabase.from("threads").delete().eq("user_id", user.id);
    setBusy(null);
    if (mErr || tErr) toast.error("Delete failed", { description: (mErr || tErr)?.message });
    else {
      toast.success("All chats deleted");
      navigate("/");
    }
  };

  const themes = [
    { key: "light", label: "Light", icon: Sun },
    { key: "dark", label: "Dark", icon: Moon },
    { key: "system", label: "System", icon: Monitor },
  ] as const;

  return (
    <PageShell title="Settings">
      <div className="space-y-6">
        <section className="rounded-2xl border border-border bg-card/70 p-5">
          <h2 className="mb-4 text-sm font-medium">Appearance</h2>
          <div className="grid grid-cols-3 gap-2">
            {themes.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setTheme(key)}
                className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs transition ${
                  theme === key
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                }`}
                aria-pressed={theme === key}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card/70 p-5">
          <h2 className="mb-4 text-sm font-medium">Chat history</h2>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" onClick={exportChats} disabled={busy !== null}>
              {busy === "export" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              Export chats
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="text-danger hover:text-danger">
                  <Trash2 className="mr-2 h-4 w-4" /> Delete all chats
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete all conversations?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently removes every thread and message from your account. This
                    action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={deleteAllChats}
                    className="bg-danger text-danger-foreground hover:bg-danger/90"
                  >
                    {busy === "delete" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "Delete everything"
                    )}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-border bg-card/70">
          <h2 className="border-b border-border px-5 pt-5 pb-3 text-sm font-medium">
            More
          </h2>
          <ul className="divide-y divide-border">
            {[
              { to: "/about", label: "About Sajilox.AI", icon: Info },
              { to: "/privacy", label: "Privacy policy", icon: ShieldCheck },
              { to: "/terms", label: "Terms of service", icon: FileText },
              { to: "/feedback", label: "Send feedback", icon: MessageSquareHeart },
            ].map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className="flex items-center gap-3 px-5 py-3 text-sm transition hover:bg-muted/60"
                >
                  <Icon className="h-4 w-4 text-muted-foreground" />
                  <span className="flex-1">{label}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </NavLink>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </PageShell>
  );
}