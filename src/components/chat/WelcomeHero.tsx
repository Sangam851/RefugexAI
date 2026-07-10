import { BookOpen, Code2, Compass, FileText, Languages, Lightbulb, Sparkles, TrendingUp } from "lucide-react";
import logo from "@/assets/logo.png";

const quickActions = [
  { icon: Languages, label: "Translate", prompt: "Translate 'Where is the nearest hospital?' into Nepali and Hindi." },
  { icon: Compass, label: "Travel", prompt: "Plan a 5-day itinerary through Kathmandu, Pokhara, and Chitwan." },
  { icon: Code2, label: "Code", prompt: "Explain how JavaScript closures work with a real example." },
  { icon: FileText, label: "Summarize", prompt: "Summarize the key ideas of Atomic Habits in 5 bullet points." },
];

const trending = [
  "Write a short story about a shepherd in the Annapurna region",
  "Compare Dashain and Tihar in one paragraph",
  "Draft a professional resignation email in Nepali",
  "Explain quantum entanglement to a curious teenager",
];

interface WelcomeHeroProps {
  onSelect: (prompt: string) => void;
  userName?: string;
}

export const WelcomeHero = ({ onSelect, userName }: WelcomeHeroProps) => {
  const greeting = getGreeting();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 pt-8 pb-6 text-center md:pt-16">
      <div className="relative mb-6">
        <div className="absolute -inset-6 rounded-full bg-gradient-to-br from-primary/30 via-accent/20 to-transparent blur-2xl animate-pulse-soft" />
        <div className="relative h-20 w-20 animate-float overflow-hidden rounded-3xl bg-card p-2 shadow-elevated ring-1 ring-border md:h-24 md:w-24">
          <img src={logo} alt="Nepali GPT" className="h-full w-full object-contain" width={96} height={96} />
        </div>
      </div>

      <h1 className="mb-2 font-serif text-4xl leading-tight tracking-tight md:text-5xl">
        <span className="text-gradient">{greeting}{userName ? `, ${userName}` : ""}</span>
      </h1>
      <p className="mb-10 max-w-lg text-[15px] text-muted-foreground md:text-base">
        How can I help you today? Ask anything — in Nepali, English, or any language.
      </p>

      <div className="mb-8 grid w-full grid-cols-2 gap-3 md:grid-cols-4">
        {quickActions.map(({ icon: Icon, label, prompt }) => (
          <button
            key={label}
            onClick={() => onSelect(prompt)}
            className="group flex flex-col items-start gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-soft"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-110">
              <Icon className="h-4.5 w-4.5" />
            </div>
            <span className="text-sm font-medium">{label}</span>
          </button>
        ))}
      </div>

      <div className="w-full">
        <div className="mb-3 flex items-center justify-center gap-2 text-xs uppercase tracking-widest text-muted-foreground">
          <TrendingUp className="h-3.5 w-3.5" />
          Trending prompts
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          {trending.map((p) => (
            <button
              key={p}
              onClick={() => onSelect(p)}
              className="group flex items-start gap-2 rounded-xl border border-border/70 bg-card/60 p-3 text-left text-sm text-muted-foreground shadow-xs transition-all hover:border-primary/40 hover:bg-card hover:text-foreground"
            >
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-primary/70 transition-colors group-hover:text-primary" />
              <span>{p}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 5) return "Still up?";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 22) return "Good evening";
  return "Good night";
}

export { Sparkles, BookOpen };
