import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { StoredMessage } from "./useThreads";
import { useAuth } from "./useAuth";

export interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: string;
}

interface UseChatArgs {
  initialMessages?: StoredMessage[];
  onMessagesChange?: (messages: StoredMessage[]) => void;
  threadId?: string;
}

export const useChat = ({ initialMessages = [], onMessagesChange, threadId }: UseChatArgs = {}) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [isTyping, setIsTyping] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Re-seed when thread changes
  useEffect(() => {
    setMessages(initialMessages);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threadId]);

  useEffect(() => {
    onMessagesChange?.(messages);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  const sendMessage = useCallback(async (content: string, historyOverride?: Message[]) => {
    const timestamp = () =>
      new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const userMessage: Message = {
      id: Date.now().toString(),
      content,
      isUser: true,
      timestamp: timestamp(),
    };

    const base = historyOverride ?? messages;
    const historyForModel = [
      ...base.map((m) => ({
        role: m.isUser ? ("user" as const) : ("assistant" as const),
        content: m.content,
      })),
      { role: "user" as const, content },
    ];

    setMessages((prev) => [...(historyOverride ?? prev), userMessage]);
    setIsTyping(true);
    abortRef.current = new AbortController();

    // Persist the user message immediately.
    if (threadId && user) {
      const { error } = await supabase.from("messages").insert({
        thread_id: threadId,
        user_id: user.id,
        role: "user",
        content,
      });
      if (error) console.error("persist user msg failed", error);
    }

    try {
      const { data, error } = await supabase.functions.invoke("chat", {
        body: { messages: historyForModel },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        content: data?.content ?? "",
        isUser: false,
        timestamp: timestamp(),
      };
      setMessages((prev) => [...prev, aiResponse]);

      if (threadId && user && aiResponse.content) {
        const { error: insErr } = await supabase.from("messages").insert({
          thread_id: threadId,
          user_id: user.id,
          role: "assistant",
          content: aiResponse.content,
        });
        if (insErr) console.error("persist ai msg failed", insErr);
        // touch thread updated_at + auto-title
        const patch: Record<string, unknown> = {};
        if (base.length === 0) patch.title = content.slice(0, 60);
        await supabase
          .from("threads")
          .update({ ...patch, updated_at: new Date().toISOString() })
          .eq("id", threadId);
      }
    } catch (err: unknown) {
      if ((err as Error)?.name === "AbortError") return;
      const message = err instanceof Error ? err.message : "Something went wrong";
      toast.error("AI request failed", { description: message });
    } finally {
      setIsTyping(false);
      abortRef.current = null;
    }
  }, [messages, threadId, user]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    setIsTyping(false);
  }, []);

  const regenerate = useCallback(async () => {
    // Drop last assistant message, resend last user message
    const lastUserIdx = [...messages].reverse().findIndex((m) => m.isUser);
    if (lastUserIdx === -1) return;
    const idx = messages.length - 1 - lastUserIdx;
    const historyBefore = messages.slice(0, idx);
    const lastUser = messages[idx];
    setMessages(historyBefore);
    await sendMessage(lastUser.content, historyBefore);
  }, [messages, sendMessage]);

  const editLastUser = useCallback(async (newContent: string) => {
    const lastUserIdx = [...messages].reverse().findIndex((m) => m.isUser);
    if (lastUserIdx === -1) return;
    const idx = messages.length - 1 - lastUserIdx;
    const historyBefore = messages.slice(0, idx);
    setMessages(historyBefore);
    await sendMessage(newContent, historyBefore);
  }, [messages, sendMessage]);

  const clearChat = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    isTyping,
    sendMessage,
    stop,
    regenerate,
    editLastUser,
    clearChat,
  };
};
