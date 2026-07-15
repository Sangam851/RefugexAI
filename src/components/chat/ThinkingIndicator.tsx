interface Props { label?: string }
export const ThinkingIndicator = ({ label = "Thinking" }: Props) => {
  return (
    <div className="animate-fade-in-up flex items-center gap-2 py-2">
      <span className="shimmer-text text-sm font-medium">{label}</span>
      <span className="flex items-center gap-1" aria-hidden="true">
        <span className="thinking-dot h-1.5 w-1.5 rounded-full bg-primary" />
        <span className="thinking-dot h-1.5 w-1.5 rounded-full bg-primary" style={{ animationDelay: "0.2s" }} />
        <span className="thinking-dot h-1.5 w-1.5 rounded-full bg-primary" style={{ animationDelay: "0.4s" }} />
      </span>
    </div>
  );
};