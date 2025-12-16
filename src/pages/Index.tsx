import { useRef, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { WelcomeHero } from "@/components/chat/WelcomeHero";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { ChatInput } from "@/components/chat/ChatInput";
import { TypingIndicator } from "@/components/chat/TypingIndicator";
import { SuggestionChips } from "@/components/chat/SuggestionChips";
import { useChat } from "@/hooks/useChat";

const Index = () => {
  const { messages, isTyping, sendMessage, clearChat } = useChat();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const hasMessages = messages.length > 0;

  return (
    <div className="flex flex-col h-screen gradient-hero">
      <Header onNewChat={clearChat} />

      <main className="flex-1 overflow-hidden flex flex-col">
        <div className="flex-1 overflow-y-auto">
          <div className="container max-w-3xl mx-auto">
            {!hasMessages ? (
              <>
                <WelcomeHero />
                <SuggestionChips onSelect={sendMessage} />
              </>
            ) : (
              <div className="flex flex-col gap-4 p-4 pb-8">
                {messages.map((message) => (
                  <ChatMessage
                    key={message.id}
                    content={message.content}
                    isUser={message.isUser}
                    timestamp={message.timestamp}
                  />
                ))}
                {isTyping && <TypingIndicator />}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </div>

        <div className="container max-w-3xl mx-auto">
          <ChatInput onSend={sendMessage} disabled={isTyping} />
        </div>
      </main>
    </div>
  );
};

export default Index;
