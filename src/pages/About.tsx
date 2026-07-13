import { PageShell } from "@/components/layout/PageShell";
import { Facebook, Sparkles, Rocket, Shield } from "lucide-react";
import logo from "@/assets/logo.png";

export default function About() {
  return (
    <PageShell>
      <header className="mb-8 flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-card p-1.5 shadow-soft ring-1 ring-border">
          <img src={logo} alt="Sajilox.AI" className="h-full w-full object-contain" />
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">About</p>
          <h1 className="font-serif text-3xl tracking-tight md:text-4xl">
            Sajilox<span className="text-primary">.AI</span>
          </h1>
        </div>
      </header>

      <section className="mb-8 rounded-2xl border border-border bg-card/70 p-6">
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          Sajilox.AI is a smart Nepali AI assistant built for everyday help — writing, learning,
          coding, translation, and thoughtful conversation. It replies in the same language the
          user writes in, whether Nepali, English, or Romanized Nepali, and aims to feel local,
          fast, and genuinely useful.
        </p>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {[
            { icon: Sparkles, title: "Smart", desc: "Modern LLMs behind a single clean chat." },
            { icon: Rocket, title: "Fast", desc: "Streaming responses, instant history." },
            { icon: Shield, title: "Private", desc: "Your chats are scoped to your account." },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-xl border border-border bg-background/60 p-4">
              <Icon className="mb-2 h-4.5 w-4.5 text-primary" />
              <p className="text-sm font-medium">{title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-8 rounded-2xl border border-border bg-card/70 p-6">
        <h2 className="mb-1 text-xs uppercase tracking-widest text-muted-foreground">Founder</h2>
        <h3 className="mb-4 font-serif text-2xl tracking-tight">Sangam</h3>
        <div className="space-y-4 text-[15px] leading-relaxed text-muted-foreground">
          <p>
            Sangam is a passionate technology enthusiast from Nepal with a strong interest in
            artificial intelligence, software development, and entrepreneurship. Rather than
            simply using technology, he enjoys learning how it works and building his own
            products from scratch.
          </p>
          <p>
            One of Sangam's biggest ambitions is to build a world-class AI assistant that can
            compete with leading AI platforms. He has invested significant effort into learning
            about modern AI application architecture, user experience, authentication systems,
            databases, APIs, and cloud services — exploring tools such as Rocket.new, Lovable,
            Rosebud AI, Supabase, Firebase, and various large language model providers to
            understand how professional AI products are built.
          </p>
          <p>
            His curiosity extends beyond chatbots. He has also worked on ideas for mobile apps,
            websites, and games — including multiplayer battle royale concepts, ranking systems,
            customizable controls, polished UI/UX, and engaging user experiences.
          </p>
          <p>
            He values clean design, responsive interfaces, thoughtful animations, and intuitive
            software that people enjoy using. Outside software development, he has explored
            entrepreneurship, cybersecurity, AI, and technology startups. His long-term goal is
            to build innovative software products used worldwide.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card/70 p-6">
        <h2 className="mb-3 text-xs uppercase tracking-widest text-muted-foreground">
          Follow the founder
        </h2>
        <a
          href="https://www.facebook.com/Sangam.khhatri"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-3 rounded-xl border border-border bg-background/60 px-4 py-3 transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-soft"
          aria-label="Sangam on Facebook (opens in new tab)"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1877F2] text-white">
            <Facebook className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm font-medium">Sangam on Facebook</span>
            <span className="block text-xs text-muted-foreground">facebook.com/Sangam.khhatri</span>
          </span>
        </a>
      </section>
    </PageShell>
  );
}