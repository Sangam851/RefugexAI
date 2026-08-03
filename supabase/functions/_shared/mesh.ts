// -----------------------------------------------------------------------------
// Mesh API client (https://api.meshapi.ai) — the primary AI backend.
//
// OpenAI-compatible gateway. The API key lives only in the MESH_API_KEY
// environment variable and never leaves the server.
//
// This module is intentionally free of any request/response shape from the
// chat function so Web Search and Deep Research can inject their own retrieved
// context and reuse the exact same generation path.
// -----------------------------------------------------------------------------

export const MESH_BASE_URL = "https://api.meshapi.ai/v1";

export type MeshRole = "system" | "user" | "assistant";
export type MeshContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };
export type MeshMessage = { role: MeshRole; content: string | MeshContentPart[] };

export interface MeshModel {
  id: string;
  name: string;
  brand: string;
  context_length: number | null;
  input_modalities: string[];
  output_modalities: string[];
  supports_completions_api: boolean;
  supports_tools?: boolean;
  is_free?: boolean;
}

/** Models this application is allowed to expose, in display order.
 *  Only ids that Mesh currently returns are shown — anything Mesh drops or
 *  disables disappears from the selector automatically. Official Mesh model
 *  ids and names are preserved verbatim. */
export const APP_MODEL_IDS: string[] = [
  "meta-llama/llama-3.3-70b-instruct",
  "openai/gpt-4o-mini",
  "openai/gpt-4o",
  "google/gemini-2.5-flash",
  "google/gemini-2.5-pro",
  "anthropic/claude-haiku-4.5",
  "anthropic/claude-sonnet-4.5",
  "deepseek/deepseek-chat",
  "x-ai/grok-4.20",
  "minimax/m2-her",
  "tencent/hy3",
];

export const DEFAULT_MODEL_ID = "meta-llama/llama-3.3-70b-instruct";

export function meshApiKey(): string | null {
  return Deno.env.get("MESH_API_KEY") ?? null;
}

export class MeshError extends Error {
  status: number;
  code: string;
  constructor(message: string, status: number, code = "mesh_error") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const RETRYABLE = new Set([408, 409, 425, 429, 500, 502, 503, 504]);

interface FetchOpts {
  path: string;
  method?: "GET" | "POST";
  body?: unknown;
  timeoutMs?: number;
  retries?: number;
  signal?: AbortSignal;
}

/** fetch against Mesh with per-attempt timeout + exponential backoff retries. */
export async function meshFetch({
  path,
  method = "GET",
  body,
  timeoutMs = 60_000,
  retries = 2,
  signal,
}: FetchOpts): Promise<Response> {
  const key = meshApiKey();
  if (!key) throw new MeshError("MESH_API_KEY is not configured", 500, "mesh_not_configured");

  let lastError: unknown = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const timer = new AbortController();
    const onAbort = () => timer.abort();
    signal?.addEventListener("abort", onAbort, { once: true });
    const timeout = setTimeout(() => timer.abort(), timeoutMs);

    try {
      const res = await fetch(`${MESH_BASE_URL}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: timer.signal,
      });
      clearTimeout(timeout);
      signal?.removeEventListener("abort", onAbort);

      if (res.ok) return res;

      const text = await res.text();
      let code = "mesh_error";
      try {
        code = JSON.parse(text)?.error?.code ?? code;
      } catch { /* non-JSON error body */ }

      // Log full detail server-side only; callers surface generic messages.
      console.error(`[mesh] ${method} ${path} -> ${res.status} ${text.slice(0, 500)}`);
      lastError = new MeshError(`Mesh ${res.status}`, res.status, code);

      if (!RETRYABLE.has(res.status) || attempt === retries) throw lastError;
    } catch (err) {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", onAbort);
      if (signal?.aborted) throw err;
      lastError = err;
      if (err instanceof MeshError && !RETRYABLE.has(err.status)) throw err;
      if (attempt === retries) break;
    }

    await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt) + Math.random() * 200));
  }

  if (lastError instanceof MeshError) throw lastError;
  console.error("[mesh] request failed:", lastError);
  throw new MeshError("Mesh request failed", 502, "mesh_unavailable");
}

let modelCache: { at: number; models: MeshModel[] } | null = null;
const MODEL_TTL_MS = 5 * 60_000;

/** Live Mesh catalogue, filtered to the models enabled for this application. */
export async function listEnabledModels(force = false): Promise<MeshModel[]> {
  if (!force && modelCache && Date.now() - modelCache.at < MODEL_TTL_MS) {
    return modelCache.models;
  }

  const res = await meshFetch({ path: "/models", timeoutMs: 20_000, retries: 2 });
  const raw = await res.json();
  const all: MeshModel[] = Array.isArray(raw) ? raw : (raw?.data ?? []);

  const byId = new Map(all.map((m) => [m.id, m]));
  const models = APP_MODEL_IDS
    .map((id) => byId.get(id))
    .filter((m): m is MeshModel =>
      Boolean(m) && m!.supports_completions_api !== false &&
      (m!.output_modalities ?? ["text"]).includes("text")
    );

  modelCache = { at: Date.now(), models };
  return models;
}

/** Resolve a requested model id against the live catalogue.
 *  Unknown / disabled / removed models silently fall back to a live one. */
export async function resolveModel(requested?: string | null): Promise<string> {
  let models: MeshModel[] = [];
  try {
    models = await listEnabledModels();
  } catch (err) {
    console.error("[mesh] model list unavailable, using default:", err);
    return requested || DEFAULT_MODEL_ID;
  }
  if (models.length === 0) return requested || DEFAULT_MODEL_ID;
  if (requested && models.some((m) => m.id === requested)) return requested;
  const preferred = models.find((m) => m.id === DEFAULT_MODEL_ID);
  return (preferred ?? models[0]).id;
}

/** A vision-capable enabled model, or null when none is available. */
export async function resolveVisionModel(): Promise<string | null> {
  try {
    const models = await listEnabledModels();
    const vision = models.find((m) => (m.input_modalities ?? []).includes("image"));
    return vision?.id ?? null;
  } catch {
    return null;
  }
}

interface ChatOpts {
  model: string;
  messages: MeshMessage[];
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}

/** Non-streaming completion. Used by Web Search / Deep Research. */
export async function meshComplete(opts: ChatOpts): Promise<string> {
  const res = await meshFetch({
    path: "/chat/completions",
    method: "POST",
    timeoutMs: opts.timeoutMs ?? 90_000,
    retries: 2,
    signal: opts.signal,
    body: {
      model: opts.model,
      messages: opts.messages,
      temperature: opts.temperature ?? 0.7,
      max_tokens: opts.maxTokens ?? 4096,
      stream: false,
    },
  });
  const data = await res.json();
  const content: string = data?.choices?.[0]?.message?.content ?? "";
  if (!content) throw new MeshError("Mesh returned empty content", 502, "mesh_empty");
  return content;
}

/** Streaming completion. Yields plain text deltas. */
export async function* meshStream(opts: ChatOpts): AsyncGenerator<string> {
  const res = await meshFetch({
    path: "/chat/completions",
    method: "POST",
    timeoutMs: opts.timeoutMs ?? 120_000,
    // A stream cannot be safely replayed once bytes reach the client, so the
    // retry budget applies only to establishing the connection.
    retries: 2,
    signal: opts.signal,
    body: {
      model: opts.model,
      messages: opts.messages,
      temperature: opts.temperature ?? 0.7,
      max_tokens: opts.maxTokens ?? 4096,
      stream: true,
    },
  });

  const reader = res.body?.getReader();
  if (!reader) throw new MeshError("Mesh stream unavailable", 502, "mesh_no_stream");
  const decoder = new TextDecoder();
  let buffer = "";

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
      if (payload === "[DONE]") return;
      try {
        const json = JSON.parse(payload);
        const delta: string = json?.choices?.[0]?.delta?.content ?? "";
        if (delta) yield delta;
      } catch { /* keep-alive or partial frame */ }
    }
  }
}