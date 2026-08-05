import type { Thread } from "@/hooks/useThreads";
import { IMAGE_OPEN, IMAGE_CLOSE } from "@/lib/attachment";

const PREFIX = "sajilox.threads.";

export const cacheKey = (userId?: string | null) => `${PREFIX}${userId ?? "anon"}`;

/** Removes base64 image blobs so a large history still fits in localStorage. */
function slim(threads: Thread[]): Thread[] {
  return threads.map((t) => ({
    ...t,
    messages: t.messages.map((m) => {
      if (!m.content.startsWith(IMAGE_OPEN)) return m;
      const close = m.content.indexOf(IMAGE_CLOSE, IMAGE_OPEN.length);
      if (close === -1) return m;
      return { ...m, content: m.content.slice(close + IMAGE_CLOSE.length).replace(/^\n/, "") };
    }),
  }));
}

export function loadThreadCache(userId?: string | null): Thread[] {
  try {
    const raw = localStorage.getItem(cacheKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((t) => t && typeof t.id === "string").map((t) => ({
      id: t.id,
      title: typeof t.title === "string" ? t.title : "New chat",
      pinned: Boolean(t.pinned),
      messages: Array.isArray(t.messages) ? t.messages : [],
      updatedAt: Number(t.updatedAt) || Date.now(),
      createdAt: Number(t.createdAt) || Date.now(),
    })) as Thread[];
  } catch {
    return [];
  }
}

/** Writes the conversation list to localStorage. Returns false if it could not
 *  be saved (quota, private mode, disabled storage) so the caller can warn. */
export function saveThreadCache(userId: string | null | undefined, threads: Thread[]): boolean {
  const key = cacheKey(userId);
  try {
    localStorage.setItem(key, JSON.stringify(threads));
    return true;
  } catch {
    try {
      localStorage.setItem(key, JSON.stringify(slim(threads)));
      return true;
    } catch {
      return false;
    }
  }
}

/** Server rows win, but any locally-cached thread/messages not yet reflected
 *  on the server (e.g. a message saved moments ago) are preserved. */
export function mergeThreads(cached: Thread[], server: Thread[]): Thread[] {
  const byId = new Map(server.map((t) => [t.id, t]));
  for (const c of cached) {
    const s = byId.get(c.id);
    if (!s) continue;
    if (c.messages.length > s.messages.length) {
      byId.set(c.id, { ...s, messages: c.messages, title: s.title || c.title });
    }
  }
  return [...byId.values()].sort((a, b) => b.updatedAt - a.updatedAt);
}
