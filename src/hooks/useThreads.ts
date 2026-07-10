import { useCallback, useEffect, useState } from "react";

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
  folder?: string;
  updatedAt: number;
  createdAt: number;
}

const STORAGE_KEY = "nepali-gpt.threads.v1";

function loadThreads(): Thread[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Thread[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persist(threads: Thread[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
  } catch {
    /* ignore quota */
  }
}

export function makeThreadId() {
  return `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function useThreads() {
  const [threads, setThreads] = useState<Thread[]>(() => loadThreads());

  useEffect(() => {
    persist(threads);
  }, [threads]);

  const createThread = useCallback((initialTitle = "New chat"): Thread => {
    const now = Date.now();
    const t: Thread = {
      id: makeThreadId(),
      title: initialTitle,
      messages: [],
      pinned: false,
      updatedAt: now,
      createdAt: now,
    };
    setThreads((prev) => [t, ...prev]);
    return t;
  }, []);

  const updateThread = useCallback((id: string, patch: Partial<Thread>) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: Date.now() } : t))
    );
  }, []);

  const deleteThread = useCallback((id: string) => {
    setThreads((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const togglePin = useCallback((id: string) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === id ? { ...t, pinned: !t.pinned, updatedAt: Date.now() } : t))
    );
  }, []);

  const renameThread = useCallback((id: string, title: string) => {
    updateThread(id, { title: title.trim() || "Untitled" });
  }, [updateThread]);

  const setMessages = useCallback((id: string, messages: StoredMessage[]) => {
    setThreads((prev) => {
      const found = prev.find((t) => t.id === id);
      if (!found) return prev;
      const title =
        found.title === "New chat" && messages.find((m) => m.isUser)
          ? messages.find((m) => m.isUser)!.content.slice(0, 60)
          : found.title;
      return prev.map((t) =>
        t.id === id ? { ...t, messages, title, updatedAt: Date.now() } : t
      );
    });
  }, []);

  return {
    threads,
    createThread,
    updateThread,
    deleteThread,
    togglePin,
    renameThread,
    setMessages,
  };
}