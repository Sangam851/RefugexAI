export const TypingIndicator = () => {
  return (
    <div className="flex justify-start animate-fade-in-up">
      <div className="gradient-message-ai rounded-2xl rounded-bl-md px-4 py-3 shadow-soft border border-border">
        <div className="flex gap-1.5 items-center h-5">
          <div className="w-2 h-2 rounded-full bg-primary/60 typing-dot" />
          <div className="w-2 h-2 rounded-full bg-primary/60 typing-dot" />
          <div className="w-2 h-2 rounded-full bg-primary/60 typing-dot" />
        </div>
      </div>
    </div>
  );
};
