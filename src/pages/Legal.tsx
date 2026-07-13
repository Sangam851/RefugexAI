import { PageShell } from "@/components/layout/PageShell";

export function Privacy() {
  return (
    <PageShell title="Privacy policy">
      <div className="space-y-4 rounded-2xl border border-border bg-card/70 p-6 text-[15px] leading-relaxed text-muted-foreground">
        <p>
          Sajilox.AI stores only the data required to run your account: your email or Google
          profile, your conversation threads, and the messages you send and receive.
        </p>
        <p>
          Your chats are scoped to your account through row-level security — no other user can
          read them. AI providers process your prompts to generate replies, but we do not sell
          your data or use it for advertising.
        </p>
        <p>
          You can export or delete all of your chats at any time from Settings.
        </p>
      </div>
    </PageShell>
  );
}

export function Terms() {
  return (
    <PageShell title="Terms of service">
      <div className="space-y-4 rounded-2xl border border-border bg-card/70 p-6 text-[15px] leading-relaxed text-muted-foreground">
        <p>
          Sajilox.AI is provided as-is. AI responses may be inaccurate or incomplete — always
          verify important information before acting on it.
        </p>
        <p>
          Do not use the service to generate content that is illegal, harmful, hateful, or
          intended to harass other people. Accounts that abuse the service may be suspended.
        </p>
        <p>By using Sajilox.AI you agree to these terms.</p>
      </div>
    </PageShell>
  );
}

export function Feedback() {
  return (
    <PageShell title="Send feedback">
      <div className="space-y-4 rounded-2xl border border-border bg-card/70 p-6 text-[15px] leading-relaxed text-muted-foreground">
        <p>
          Have an idea, a bug report, or a feature you'd love to see? Reach the founder directly
          on Facebook:{" "}
          <a
            href="https://www.facebook.com/Sangam.khhatri"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline underline-offset-4"
          >
            facebook.com/Sangam.khhatri
          </a>
          .
        </p>
        <p>Every message helps make Sajilox.AI better.</p>
      </div>
    </PageShell>
  );
}