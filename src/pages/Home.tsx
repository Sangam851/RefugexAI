import { useAuth } from "@/hooks/useAuth";
import { PageShell } from "@/components/layout/PageShell";
import { NavLink } from "react-router-dom";
import { MessageSquare, Sparkles, BookOpen, PenLine, Image as ImageIcon, Languages } from "lucide-react";

const quick = [
  { to: "/", label: "Start a chat", icon: MessageSquare, desc: "Ask anything in Nepali or English." },
  { to: "/tools", label: "AI tools", icon: Sparkles, desc: "Study, writing, translator & more." },
  { to: "/history", label: "Your history", icon: BookOpen, desc: "Browse past conversations." },
];

const popular = [
  { label: "Writing", icon: PenLine, desc: "Emails, essays, captions." },
  { label: "Images", icon: ImageIcon, desc: "Generate visuals from prompts." },
  { label: "Translator", icon: Languages, desc: "Nepali ⇄ English & more." },
];

export default function Home() {
  const { user } = useAuth();
  const name = (user?.user_metadata?.full_name as string | undefined) ?? user?.email?.split("@")[0] ?? "there";
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <PageShell>
      <div className="mb-8">
        <p className="text-sm uppercase tracking-widest text-muted-foreground">{greet}</p>
        <h1 className="mt-1 font-serif text-3xl tracking-tight md:text-4xl">
          Hi {name}. What shall we do today?
        </h1>
      </div>

      <section className="mb-10 grid gap-3 md:grid-cols-3">
        {quick.map(({ to, label, icon: Icon, desc }) => (
          <NavLink
            key={to}
            to={to}
            className="group rounded-2xl border border-border bg-card/70 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="font-medium">{label}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
          </NavLink>
        ))}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">Popular</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {popular.map(({ label, icon: Icon, desc }) => (
            <div key={label} className="rounded-2xl border border-border bg-card/70 p-5">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-medium">{label}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
              <p className="mt-3 text-xs text-muted-foreground">Coming soon</p>
            </div>
          ))}
        </div>
      </section>
    </PageShell>
  );
}