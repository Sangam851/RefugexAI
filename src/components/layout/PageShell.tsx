import { BottomNav } from "./BottomNav";

export function PageShell({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <div className="relative min-h-dvh bg-background pb-20 md:pb-8">
      <div className="pointer-events-none absolute inset-0 gradient-surface" />
      <div className="relative z-10 mx-auto w-full max-w-5xl px-4 pt-6 md:px-8 md:pt-10">
        {title && (
          <h1 className="mb-6 font-serif text-3xl tracking-tight md:text-4xl">{title}</h1>
        )}
        {children}
      </div>
      <BottomNav />
    </div>
  );
}