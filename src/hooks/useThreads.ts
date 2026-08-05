import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { toast } from "sonner";
import { titleFromMessage } from "@/lib/attachment";
import { loadThreadCache, saveThreadCache, mergeThreads } from "@/lib/threadCache";

export interface StoredMessage {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: string;
}

export interface Thread {
  id: string;
  title: string;
  messages: StoredMessage[];
  pinned: boolean;
  updatedAt: number;
  createdAt: number;
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function useThreads() {
  const { user } = useAuth();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);
  const warnedRef = useRef(false);
  const hydratedRef = useRef(false);

  // 1) Instant hydration from localStorage so the sidebar survives a refresh.
  useEffect(() => {
    const cached = loadThreadCache(user?.id);
    hydratedRef.current = true;
    if (cached.length) {
      setThreads(cached);
      setLoading(false);
    }
  }, [user?.id]);

  // 2) Persist every change immediately.
  useEffect(() => {
    if (!hydratedRef.current) return;
    const ok = saveThreadCache(user?.id, threads);
    if (!ok && !warnedRef.current) {
      warnedRef.current = true;
      toast.warning("Couldn't save chat history locally", {
        description: "Your browser storage is full or unavailable.",
      });
    }
  }, [threads, user?.id]);

  const loadAll = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    const { data: threadRows, error: tErr } = await supabase
      .from("threads")
      .select("id, title, pinned, created_at, updated_at")
      .order("updated_at", { ascending: false });
    if (tErr) {
      toast.error("Failed to load chats", { description: tErr.message });
      setLoading(false);
      return;
    }
    const ids = (threadRows ?? []).map((t) => t.id);
    let msgsByThread: Record<string, StoredMessage[]> = {};
    if (ids.length) {
      const { data: msgRows, error: mErr } = await supabase
        .from("messages")
        .select("id, thread_id, role, content, created_at")
        .in("thread_id", ids)
        .order("created_at", { ascending: true });
      if (mErr) {
        toast.error("Failed to load messages", { description: mErr.message });
      } else {
        for (const m of msgRows ?? []) {
          (msgsByThread[m.thread_id] ??= []).push({
            id: m.id,
            content: m.content,
            isUser: m.role === "user",
            timestamp: fmtTime(m.created_at),
          });
        }
      }
    }
    const serverThreads: Thread[] = (threadRows ?? []).map((t) => ({
        id: t.id,
        title: t.title,
        pinned: t.pinned,
        messages: msgsByThread[t.id] ?? [],
        updatedAt: new Date(t.updated_at).getTime(),
        createdAt: new Date(t.created_at).getTime(),
    }));
    setThreads((prev) => mergeThreads(prev, serverThreads));
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const createThread = useCallback(
    async (initialTitle = "New chat"): Promise<Thread | null> => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("threads")
        .insert({ user_id: user.id, title: initialTitle })
        .select()
        .single();
      if (error || !data) {
        toast.error("Failed to create chat", { description: error?.message });
        return null;
      }
      const t: Thread = {
        id: data.id,
        title: data.title,
        pinned: data.pinned,
        messages: [],
        updatedAt: new Date(data.updated_at).getTime(),
        createdAt: new Date(data.created_at).getTime(),
      };
      setThreads((prev) => [t, ...prev]);
      return t;
    },
    [user]
  );

  const deleteThread = useCallback(async (id: string) => {
    setThreads((prev) => prev.filter((t) => t.id !== id));
    const { error } = await supabase.from("threads").delete().eq("id", id);
    if (error) toast.error("Delete failed", { description: error.message });
  }, []);

  const togglePin = useCallback(
    async (id: string) => {
      const current = threads.find((t) => t.id === id);
      if (!current) return;
      const next = !current.pinned;
      setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, pinned: next } : t)));
      const { error } = await supabase.from("threads").update({ pinned: next }).eq("id", id);
      if (error) toast.error("Pin failed", { description: error.message });
    },
    [threads]
  );

  const renameThread = useCallback(async (id: string, title: string) => {
    const clean = title.trim() || "Untitled";
    setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, title: clean } : t)));
    const { error } = await supabase.from("threads").update({ title: clean }).eq("id", id);
    if (error) toast.error("Rename failed", { description: error.message });
  }, []);

  // Called by useChat after each successful send to reconcile local view.
  const setMessages = useCallback((id: string, messages: StoredMessage[]) => {
    setThreads((prev) => {
      const found = prev.find((t) => t.id === id);
      if (!found) return prev;
      if (
        found.messages.length === messages.length &&
        found.messages.every((m, i) => m.content === messages[i]?.content)
      ) {
        return prev;
      }
      const firstUser = messages.find((m) => m.isUser);
      const title =
        found.title === "New chat" && firstUser
          ? titleFromMessage(firstUser.content)
          : found.title;
      return prev.map((t) =>
        t.id === id ? { ...t, messages, title, updatedAt: Date.now() } : t
      );
    });
  }, []);

  return {
    threads,
    loading,
    createThread,
    deleteThread,
    togglePin,
    renameThread,
    setMessages,
    reload: loadAll,
  };
}