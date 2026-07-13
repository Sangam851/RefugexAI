import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { ArrowRight, Compass, MessageSquare, Sparkles } from "lucide-react";
import logo from "@/assets/logo.png";

export default function Welcome() {
  const navigate = useNavigate();
  const { session, loading } = useAuth();

  useEffect(() => {
    try { localStorage.setItem("sajilox.welcomed", "1"); } catch { /* storage disabled */ }
  }, []);

  // Already signed in? Skip the welcome screen.
  useEffect(() => {
    if (!loading && session) navigate("/", { replace: true });
  }, [session, loading, navigate]);

  const go = (next: string) =>
    navigate(session ? next : "/auth", { state: { from: next }, replace: false });

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-background px-6">
      <div className="pointer-events-none absolute inset-0 gradient-surface" />
      <div className="pointer-events-none absolute inset-0 gradient-mesh opacity-70" />

      <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
        <div className="relative mb-6 animate-fade-in-up">
          <div className="absolute -inset-6 rounded-full bg-gradient-to-br from-primary/40 via-accent/30 to-transparent blur-2xl animate-pulse-soft" />
          <div className="relative h-24 w-24 animate-float overflow-hidden rounded-[28px] bg-card p-2 shadow-elevated ring-1 ring-border">
            <img src={logo} alt="Sajilox.AI" className="h-full w-full object-contain" />
          </div>
        </div>

        <h1
          className="mb-2 font-serif text-4xl leading-tight tracking-tight md:text-5xl animate-fade-in-up"
          style={{ animationDelay: "80ms" }}
        >
          Welcome to <span className="text-gradient">Sajilox.AI</span>
        </h1>
        <p
          className="mb-8 max-w-sm text-[15px] text-muted-foreground animate-fade-in-up"
          style={{ animationDelay: "160ms" }}
        >
          A smart Nepali AI assistant for writing, learning, coding, and everyday questions —
          in Nepali, English, or Romanized Nepali.
        </p>

        <div
          className="grid w-full grid-cols-3 gap-2 pb-8 animate-fade-in-up"
          style={{ animationDelay: "220ms" }}
        >
          {[
            { icon: Sparkles, label: "Smart" },
            { icon: Compass, label: "Local" },
            { icon: MessageSquare, label: "Yours" },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="rounded-2xl border border-border bg-card/70 p-3 text-center">
              <Icon className="mx-auto mb-1 h-4 w-4 text-primary" />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>

        <div
          className="flex w-full flex-col gap-2 animate-fade-in-up"
          style={{ animationDelay: "280ms" }}
        >
          <Button
            className="h-11 gap-2 rounded-xl gradient-brand text-primary-foreground shadow-soft"
            onClick={() => go("/")}
          >
            Start messaging <ArrowRight className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            className="h-11 gap-2 rounded-xl"
            onClick={() => go("/home")}
          >
            Start exploring
          </Button>
          <button
            onClick={() => navigate("/about")}
            className="mt-2 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Learn more about Sajilox.AI
          </button>
        </div>
      </div>
    </div>
  );
}