import { LockKeyhole, ShieldCheck, Smartphone, Unplug } from "lucide-react";
import { Switch } from "@/components/ui/switch";

export function PhoneControlWorkspace() {
  return (
    <main className="relative z-10 min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-10" aria-label="Phone Control workspace">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-widest text-muted-foreground">Android companion · Phase 1</p>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Phone Control</h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">A separate Android companion for your phone. Standard Chat and Command Mode remain separate.</p>
          </div>
          <span role="status" className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3 py-2 text-xs text-muted-foreground">
            <Unplug className="h-3.5 w-3.5" aria-hidden="true" />Not connected
          </span>
        </div>

        <section className="rounded-2xl border border-border bg-card/70 p-6 backdrop-blur-md" aria-labelledby="phone-device-title">
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-muted/50"><Smartphone className="h-8 w-8 text-muted-foreground" aria-hidden="true" /></div>
            <div className="min-w-0 flex-1">
              <h2 id="phone-device-title" className="font-semibold">No paired Android device</h2>
              <p className="mt-1 text-sm text-muted-foreground">Pairing is not available in Phase 1. No phone data is being received and no commands can be sent.</p>
            </div>
          </div>
          <div className="mt-6 flex items-center justify-between gap-4 border-t border-border pt-5">
            <div><label htmlFor="phone-master-switch" className="text-sm font-medium">Master phone control</label><p className="mt-1 text-xs text-muted-foreground">Off · requires a real paired device</p></div>
            <Switch id="phone-master-switch" checked={false} disabled aria-label="Master phone control" />
          </div>
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl border border-border bg-card/60 p-5" aria-labelledby="phone-permissions-title">
            <ShieldCheck className="mb-3 h-5 w-5 text-muted-foreground" aria-hidden="true" />
            <h2 id="phone-permissions-title" className="text-sm font-semibold">App permissions</h2>
            <p className="mt-2 text-sm text-muted-foreground">Choose permissions on the Android companion: Off, Open only, Read screen or Full control. Every app defaults to Off.</p>
            <p className="mt-4 text-xs text-muted-foreground">No installed-app list available without a paired device.</p>
          </section>
          <section className="rounded-2xl border border-border bg-card/60 p-5" aria-labelledby="phone-privacy-title">
            <LockKeyhole className="mb-3 h-5 w-5 text-muted-foreground" aria-hidden="true" />
            <h2 id="phone-privacy-title" className="text-sm font-semibold">Setup only, no phone actions</h2>
            <p className="mt-2 text-sm text-muted-foreground">Phase 1 covers the Android setup and permission selection. Voice input, phone actions and activity-log syncing are not enabled.</p>
            <p className="mt-4 text-xs text-muted-foreground">This section does not access your microphone or screen, or send data to AI.</p>
          </section>
        </div>
      </div>
    </main>
  );
}