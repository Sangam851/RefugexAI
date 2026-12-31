import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { WelcomeHero } from "@/components/chat/WelcomeHero";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { ChatInput } from "@/components/chat/ChatInput";
import { ThinkingIndicator } from "@/components/chat/ThinkingIndicator";
import { useChat } from "@/hooks/useChat";
import { useThreads } from "@/hooks/useThreads";
import { BottomNav } from "@/components/layout/BottomNav";
import { Button } from "@/components/ui/button";
import { ArrowDown } from "lucide-react";
import logo from "@/assets/logo.png";
import { titleFromMessage } from "@/lib/attachment";
import { useModels } from "@/hooks/useModels";
import { ModelSelector } from "@/components/chat/ModelSelector";
import { CommandWorkspace } from "@/components/command/CommandWorkspace";
import { PhoneControlWorkspace } from "@/components/phone/PhoneControlWorkspace";

const Index = () => {
  const { threadId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const commandMode = searchParams.get("mode") === "command";
  const phoneMode = searchParams.get("mode") === "phone";
  const {
    threads,
    createThread,
    deleteThread,
    togglePin,
    renameThread,
    setMessages: setThreadMessages,
  } = useThreads();

  const activeThread = threadId ? threads.find((t) => t.id === threadId) : undefined;
  const initialMessages = useMemo(
    () => activeThread?.messages ?? [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeThread?.id, activeThread?.messages?.length]
  );

  const { models, model, active, setModel, loading: modelsLoading, error: modelsError, reload } = useModels();

  const { messages, isTyping, progressLabel, sendMessage, stop, regenerate, editLastUser } = useChat({
    initialMessages,
    threadId,
    model,
  });

  // Mirror finished conversations back into the thread list so they are
  // written to local storage right away (survives a refresh).
  useEffect(() => {
    if (!threadId || isTyping) return;
    if (messages.some((m) => m.streaming)) return;
    if (!messages.length) return;
    setThreadMessages(
      threadId,
      messages.map((m) => ({
        id: m.id,
        content: m.content,
        isUser: m.isUser,
        timestamp: m.timestamp,
      }))
    );
  }, [messages, isTyping, threadId, setThreadMessages]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [atBottom, setAtBottom] = useState(true);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  // Track whether the user is near the bottom so auto-scroll never fights them.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
      setAtBottom(distance < 80);
    };
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // Snap to bottom when opening a thread.
  useLayoutEffect(() => {
    scrollToBottom("auto");
    setAtBottom(true);
  }, [threadId, scrollToBottom]);

  // Follow new content only if the user hasn't scrolled up.
  useEffect(() => {
    if (atBottom) scrollToBottom("smooth");
  }, [messages, isTyping, atBottom, scrollToBottom]);

  // A new chat is only a blank canvas — the sidebar entry is created when the
  // first message is actually sent (see handleSend).
  const handleNewChat = useCallback(() => {
    navigate("/");
  }, [navigate]);

  const handleSend = useCallback(
    async (content: string, mode: "chat" | "web" | "research" = "chat") => {
      if (!threadId) {
        const t = await createThread(titleFromMessage(content.split('\n\n[Command workspace context')[0]));
        if (!t) return;
        navigate(`/c/${t.id}${commandMode ? '?mode=command' : ''}`);
        // Pass the brand-new thread id explicitly: the hook's threadId prop is
        // still undefined in this closure, which previously dropped the first
        // message of every new chat from the database.
        setTimeout(() => sendMessage(content, [], mode, t.id), 0);
      } else {
        sendMessage(content, undefined, mode);
      }
    },
    [threadId, createThread, navigate, sendMessage, commandMode]
  );

  const hasMessages = messages.length > 0;

  return (
    <SidebarProvider defaultOpen>
      <div className="flex h-dvh w-full overflow-hidden bg-background">
        <AppSidebar
          threads={threads}
          activeThreadId={threadId}
          onNewChat={handleNewChat}
          onRename={renameThread}
          onDelete={deleteThread}
          onTogglePin={togglePin}
        />

        <div className="relative flex h-dvh min-h-0 min-w-0 flex-1 flex-col pb-16 md:pb-0">
          <div className="pointer-events-none absolute inset-0 gradient-surface" />

          <header className={`relative z-10 flex min-h-14 flex-wrap items-center gap-2 border-b border-border/60 bg-background/70 px-3 py-2 backdrop-blur-md md:px-4 ${commandMode ? 'command-scope' : ''}`}>
            <SidebarTrigger />
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-lg bg-card ring-1 ring-border md:hidden">
                <img src={logo} alt="" width={28} height={28} className="h-full w-full object-contain" />
              </div>
              <span className="font-serif text-base tracking-tight md:hidden">Sajilox<span className="text-primary">.AI</span></span>
            </div>
            <div className={`ml-auto flex items-center gap-3 ${phoneMode ? 'max-w-full' : ''}`}>
              <div role="group" aria-label="Chat mode" className="mode-toggle">
                <button aria-pressed={!commandMode && !phoneMode} onClick={() => setSearchParams(prev => { const next = new URLSearchParams(prev); next.delete('mode'); return next; })}>Standard Chat</button>
                <button aria-pressed={commandMode} onClick={() => setSearchParams(prev => { const next = new URLSearchParams(prev); next.set('mode','command'); return next; })}>Command Mode</button>
                <button aria-pressed={phoneMode} onClick={() => setSearchParams(prev => { const next = new URLSearchParams(prev); next.set('mode','phone'); return next; })}>Phone Control</button>
              </div>
              {!commandMode && !phoneMode &&
              <ModelSelector
                models={models}
                active={active}
                loading={modelsLoading}
                error={modelsError}
                onSelect={setModel}
                onRetry={reload}
              />}
            </div>
          </header>

          {phoneMode ? <PhoneControlWorkspace /> : commandMode ? <CommandWorkspace messages={messages} isTyping={isTyping || messages.some(m => m.streaming)} onSend={handleSend} onStop={stop} /> : <main className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden">
            <div ref={scrollRef} className="chat-scroll relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin">
              {!hasMessages ? (
                <WelcomeHero onSelect={handleSend} />
              ) : (
                <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 pb-10 md:px-6">
                  {messages.map((message, i) => (
                    <ChatMessage
                      key={message.id}
                      content={message.content}
                      isUser={message.isUser}
                      timestamp={message.timestamp}
                      isLast={i === messages.length - 1}
                      isStreaming={message.streaming}
                      onRegenerate={regenerate}
                      onEdit={editLastUser}
                      onFollowUp={(q) => handleSend(q, "web")}
                    />
                  ))}
                  {isTyping && <ThinkingIndicator label={progressLabel} />}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {hasMessages && !atBottom && (
              <div className="pointer-events-none relative z-10 mx-auto -mt-2 flex w-full max-w-3xl justify-center px-4">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => scrollToBottom("smooth")}
                  className="pointer-events-auto h-9 gap-1.5 rounded-full border border-border bg-card/95 px-3 shadow-md backdrop-blur"
                  aria-label="Scroll to latest message"
                >
                  <ArrowDown className="h-4 w-4" />
                  <span className="text-xs">Latest</span>
                </Button>
              </div>
            )}

            <div className="border-t border-border/60 bg-background/70 backdrop-blur-md">
              <ChatInput
                onSend={handleSend}
                disabled={isTyping}
                isStreaming={isTyping}
                onStop={stop}
              />
            </div>
          </main>}
        </div>
        <BottomNav />
      </div>
    </SidebarProvider>
  );
};

export default Index;
