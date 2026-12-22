import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { StoredMessage } from "./useThreads";
import { useAuth } from "./useAuth";
import {
  appendSearchMeta,
  extractOcrText,
  parseMessage,
  stripImage,
  titleFromMessage,
  type SearchMeta,
} from "@/lib/attachment";

export interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: string;
  streaming?: boolean;
}

export type ChatMode = "chat" | "web" | "research";

interface UseChatArgs {
  initialMessages?: StoredMessage[];
  onMessagesChange?: (messages: StoredMessage[]) => void;
  threadId?: string;
  model?: string | null;
}

/** Streams a chat completion from the backend (Mesh) over SSE.
 *  Returns false when streaming could not be established so the caller can
 *  fall back to the buffered request path. */
async function streamChat(
  body: Record<string, unknown>,
  signal: AbortSignal,
  onDelta: (text: string) => void
): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) return false;

  const res = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ...body, stream: true }),
      signal,
    }
  );

  if (!res.ok || !res.body) return false;
  if (!res.headers.get("content-type")?.includes("text/event-stream")) return false;

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let streamError: string | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (payload === "[DONE]") return true;
      try {
        const json = JSON.parse(payload);
        if (json.delta) onDelta(json.delta as string);
        if (json.error) streamError = json.error as string;
      } catch { /* ignore partial frame */ }
    }
  }

  if (streamError) throw new Error(streamError);
  return true;
}

export const useChat = ({ initialMessages = [], onMessagesChange, threadId, model }: UseChatArgs = {}) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [isTyping, setIsTyping] = useState(false);
  const [progressLabel, setProgressLabel] = useState<string>("Thinking");
  const abortRef = useRef<AbortController | null>(null);
  const streamTimerRef = useRef<number | null>(null);

  const clearStreamTimer = () => {
    if (streamTimerRef.current !== null) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
  };

  // Re-seed when the thread changes OR when the persisted history for the
  // current thread finally loads (threads load async — the first render for a
  // deep-linked /c/:id often has an empty initialMessages, then the real
  // history streams in shortly after).
  const seedKey = `${threadId ?? "none"}|${initialMessages.length}`;
  const seededThreadRef = useRef(threadId);
  useEffect(() => {
    const switched = seededThreadRef.current !== threadId;
    seededThreadRef.current = threadId;
    setMessages(prev => switched || prev.length === 0 ? initialMessages : prev);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedKey]);

  useEffect(() => {
    onMessagesChange?.(messages);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  const sendMessage = useCallback(async (
    content: string,
    historyOverride?: Message[],
    mode: ChatMode = "chat",
    threadIdOverride?: string,
  ) => {
    // The thread may have been created moments ago (new chat), in which case the
    // caller passes its id explicitly — the hook's own threadId prop is still
    // stale in this closure.
    const tid = threadIdOverride ?? threadId;
    const timestamp = () =>
      new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const userMessage: Message = {
      id: Date.now().toString(),
      content,
      isUser: true,
      timestamp: timestamp(),
    };

    const base = historyOverride ?? messages;
    // The attached photo travels separately; history stays text-only so we
    // never re-upload base64 blobs from earlier turns.
    const { imageUrl } = parseMessage(content);
    const ocrText = extractOcrText(content);
    const promptText = imageUrl
      ? [
          stripImage(content.split("\u27E6ocrtext\u27E7")[0]),
          ocrText ? `Extracted text from image (OCR, may contain errors):\n${ocrText}` : "",
        ]
          .filter(Boolean)
          .join("\n\n")
      : stripImage(content);
    const historyForModel = [
      ...base.map((m) => ({
        role: m.isUser ? ("user" as const) : ("assistant" as const),
        content: m.isUser ? stripImage(m.content) : m.content,
      })),
      { role: "user" as const, content: promptText },
    ];

    setMessages((prev) => [...(historyOverride ?? prev), userMessage]);
    console.info("[chat] sending", {
      mode,
      hasImage: Boolean(imageUrl),
      imageChars: imageUrl?.length ?? 0,
      ocrChars: ocrText.length,
      threadId: tid,
    });
    setIsTyping(true);
    setProgressLabel(
      mode === "web"
        ? "Searching the web"
        : mode === "research"
        ? "Researching"
        : imageUrl
        ? "Looking at your image"
        : "Thinking"
    );
    const requestController = new AbortController();
    abortRef.current = requestController;

    // Persist the user message immediately.
    if (tid && user) {
      const { error } = await supabase.from("messages").insert({
        thread_id: tid,
        user_id: user.id,
        role: "user",
        content,
      });
      if (error) console.error("persist user msg failed", error);
    }

    // Rotate research progress labels so users see phased feedback.
    let progressTimer: number | null = null;
    if (mode === "research") {
      const phases = ["Researching", "Reading sources", "Analyzing", "Writing report"];
      let i = 0;
      setProgressLabel(phases[0]);
      progressTimer = window.setInterval(() => {
        i = Math.min(phases.length - 1, i + 1);
        setProgressLabel(phases[i]);
      }, 2500);
    }

    try {
      const aiId = (Date.now() + 1).toString();
      const aiTs = timestamp();

      // --- Real token streaming (Mesh) for plain text chat -----------------
      if (mode === "chat" && !imageUrl) {
        let started = false;
        let acc = "";
        try {
          const ok = await streamChat(
            { messages: historyForModel, model: model ?? undefined },
            requestController.signal,
            (delta) => {
              acc += delta;
              if (!started) {
                started = true;
                setIsTyping(false);
                setMessages((prev) => [
                  ...prev,
                  { id: aiId, content: "", isUser: false, timestamp: aiTs, streaming: true },
                ]);
              }
              setMessages((prev) =>
                prev.map((m) => (m.id === aiId ? { ...m, content: acc } : m))
              );
            }
          );

          if (ok && acc) {
            setMessages((prev) =>
              prev.map((m) => (m.id === aiId ? { ...m, content: acc, streaming: false } : m))
            );
            if (tid && user) {
              const { error: insErr } = await supabase.from("messages").insert({
                thread_id: tid,
                user_id: user.id,
                role: "assistant",
                content: acc,
              });
              if (insErr) console.error("persist ai msg failed", insErr);
              const patch: Record<string, unknown> = {};
              if (base.length === 0) patch.title = titleFromMessage(content);
              await supabase
                .from("threads")
                .update({ ...patch, updated_at: new Date().toISOString() })
                .eq("id", tid);
            }
            return;
          }
        } catch (streamErr) {
          if ((streamErr as Error)?.name === "AbortError") return;
          console.error("streaming failed, falling back to buffered response", streamErr);
          if (started) throw streamErr;
        }
        // Streaming unavailable → clean up and fall through to the buffered path.
        if (started) {
          setMessages((prev) => prev.filter((m) => m.id !== aiId));
        }
        setIsTyping(true);
      }

      let data:
        | {
            content?: string;
            error?: string;
            sources?: Array<{ title?: string; url: string }>;
            followups?: string[];
          }
        | null = null;
      let error: unknown = null;
      if (mode === "web") {
        const res = await supabase.functions.invoke("web-search", {
          body: {
            query: content,
            model: model ?? undefined,
            history: base.map((m) => ({ role: m.isUser ? "user" : "assistant", content: m.content })),
          },
        });
        data = res.data; error = res.error;
      } else if (mode === "research") {
        const res = await supabase.functions.invoke("deep-research", {
          body: { query: content, model: model ?? undefined },
        });
        data = res.data; error = res.error;
      } else {
        const res = await supabase.functions.invoke("chat", {
          body: { messages: historyForModel, image: imageUrl, model: model ?? undefined },
        });
        data = res.data; error = res.error;
      }

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const fullContent: string = data?.content ?? "";
      const fallbackId = `${aiId}-b`;
      const searchMeta: SearchMeta | null =
        (mode === "web" || mode === "research") && (data?.sources?.length || data?.followups?.length)
          ? {
              sources: (data?.sources ?? []).filter((s) => s?.url).map((s) => ({ title: s.title, url: s.url })),
              followups: data?.followups ?? [],
            }
          : null;

      // Push empty streaming message, then reveal progressively (typewriter).
      setMessages((prev) => [
        ...prev,
        { id: fallbackId, content: "", isUser: false, timestamp: aiTs, streaming: true },
      ]);
      setIsTyping(false); // hide the "Thinking…" bubble; caret takes over

      await new Promise<void>((resolve) => {
        // Reveal on a fixed cadence (~30 fps) with chunk sized to finish in
        // ~4s regardless of length. Prevents layout vibration by keeping each
        // frame's DOM churn small and predictable.
        const totalFrames = 120;
        const chunk = Math.max(3, Math.ceil(fullContent.length / totalFrames));
        const interval = 33;
        let i = 0;
        clearStreamTimer();
        streamTimerRef.current = window.setInterval(() => {
          i = Math.min(fullContent.length, i + chunk);
          const done = i >= fullContent.length;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === fallbackId
                ? { ...m, content: fullContent.slice(0, i), streaming: !done }
                : m
            )
          );
          if (done) {
            clearStreamTimer();
            resolve();
          }
        }, interval);
      });

      const storedContent = appendSearchMeta(fullContent, searchMeta);
      if (searchMeta) {
        setMessages((prev) =>
          prev.map((m) => (m.id === fallbackId ? { ...m, content: storedContent, streaming: false } : m))
        );
      }
      const aiResponse: Message = {
        id: fallbackId,
        content: storedContent,
        isUser: false,
        timestamp: aiTs,
      };

      if (tid && user && aiResponse.content) {
        const { error: insErr } = await supabase.from("messages").insert({
          thread_id: tid,
          user_id: user.id,
          role: "assistant",
          content: aiResponse.content,
        });
        if (insErr) console.error("persist ai msg failed", insErr);
        // touch thread updated_at + auto-title
        const patch: Record<string, unknown> = {};
        if (base.length === 0) patch.title = titleFromMessage(content);
        await supabase
          .from("threads")
          .update({ ...patch, updated_at: new Date().toISOString() })
          .eq("id", tid);
      }
    } catch (err: unknown) {
      if ((err as Error)?.name === "AbortError") return;
      const message = err instanceof Error ? err.message : "Something went wrong";
      toast.error("AI service unavailable", { description: message });
    } finally {
      if (progressTimer !== null) window.clearInterval(progressTimer);
      if (abortRef.current === requestController) {
        setIsTyping(false);
        clearStreamTimer();
        abortRef.current = null;
      }
    }
  }, [messages, threadId, user, model]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    clearStreamTimer();
    // Finalize any in-progress streaming message
    setMessages((prev) =>
      prev.map((m) => (m.streaming ? { ...m, streaming: false } : m))
    );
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
    progressLabel,
    sendMessage,
    stop,
    regenerate,
    editLastUser,
    clearChat,
  };
};
