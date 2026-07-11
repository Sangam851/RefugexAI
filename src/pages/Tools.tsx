import { PageShell } from "@/components/layout/PageShell";
import {
  BookOpen, PenLine, FileText, Image as ImageIcon, Languages,
  ListTodo, Youtube, Globe, Mic, GraduationCap,
} from "lucide-react";

const tools = [
  { key: "study", label: "Study AI", desc: "Homework, math & science solver.", icon: GraduationCap },
  { key: "writing", label: "Writing AI", desc: "Emails, essays, captions, resumes.", icon: PenLine },
  { key: "pdf", label: "PDF AI", desc: "Summarize & extract from PDFs.", icon: FileText },
  { key: "image", label: "Image AI", desc: "Generate images from prompts.", icon: ImageIcon },
  { key: "translator", label: "Translator", desc: "Nepali ⇄ English & more.", icon: Languages },
  { key: "productivity", label: "Productivity", desc: "Notes, todos, reminders.", icon: ListTodo },
  { key: "youtube", label: "YouTube AI", desc: "Summarize videos & make notes.", icon: Youtube },
  { key: "web", label: "Web AI", desc: "Search & summarize the web.", icon: Globe },
  { key: "voice", label: "Voice AI", desc: "Speech to text & natural voice.", icon: Mic },
  { key: "reading", label: "Reading AI", desc: "Explain, summarize any text.", icon: BookOpen },
];

export default function Tools() {
  return (
    <PageShell title="AI Tools">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((t) => (
          <div
            key={t.key}
            className="rounded-2xl border border-border bg-card/70 p-5 transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <t.icon className="h-5 w-5" />
            </div>
            <h3 className="font-medium">{t.label}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t.desc}</p>
            <p className="mt-3 text-xs text-muted-foreground">Coming soon</p>
          </div>
        ))}
      </div>
    </PageShell>
  );
}