import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { meshApiKey, meshComplete, resolveModel, type MeshMessage } from "../_shared/mesh.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";

async function verifyAuth(req: Request) {
  const auth = req.headers.get("Authorization") ?? req.headers.get("authorization");
  if (!auth?.toLowerCase().startsWith("bearer ")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { Authorization: auth, apikey: Deno.env.get("SUPABASE_ANON_KEY") ?? "" },
  });
  if (!res.ok) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  return null;
}

type TavilyResult = { title: string; url: string; content: string };

async function tavilySearch(query: string, key: string, depth: "basic" | "advanced" = "basic") {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: key,
      query,
      search_depth: depth,
      include_answer: true,
      max_results: depth === "advanced" ? 8 : 6,
    }),
  });
  if (!res.ok) throw new Error(`Tavily ${res.status}: ${await res.text()}`);
  return (await res.json()) as { answer?: string; results: TavilyResult[] };
}

async function callGroq(messages: Array<{ role: string; content: string }>, key: string) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages,
      temperature: 0.5,
      max_tokens: 3072,
    }),
  });
  if (!res.ok) throw new Error(`Groq ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

async function callGemini(messages: Array<{ role: string; content: string }>, key: string) {
  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
  const sys = messages.find((m) => m.role === "system")?.content ?? "";
  const url =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" +
    encodeURIComponent(key);
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { role: "system", parts: [{ text: sys }] },
      contents,
      generationConfig: { temperature: 0.5, maxOutputTokens: 4096 },
    }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
}

async function callAI(messages: Array<{ role: string; content: string }>, model?: string | null) {
  const groq = Deno.env.get("GROQ_API_KEY");
  const gemini = Deno.env.get("GEMINI_API_KEY");

  // Mesh is the primary backend: retrieved web context is injected into the
  // messages above and generated through the same Mesh path as normal chat.
  if (meshApiKey()) {
    try {
      return await meshComplete({
        model: await resolveModel(model ?? null),
        messages: messages as MeshMessage[],
        temperature: 0.5,
        maxTokens: 3072,
      });
    } catch (e) {
      console.error("mesh web-search generation failed, falling back", e);
    }
  }

  try {
    if (groq) return await callGroq(messages, groq);
    if (gemini) return await callGemini(messages, gemini);
  } catch (e) {
    console.error("primary AI failed", e);
    if (gemini) return await callGemini(messages, gemini);
  }
  throw new Error("No AI provider available");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const unauth = await verifyAuth(req);
  if (unauth) return unauth;

  try {
    const body = await req.json().catch(() => ({}));
    const query = String(body?.query ?? "").slice(0, 2000).trim();
    const model = typeof body?.model === "string" ? body.model.slice(0, 120) : null;
    const history = Array.isArray(body?.history) ? body.history.slice(-10) : [];
    if (!query) {
      return new Response(JSON.stringify({ error: "query required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const TAVILY_API_KEY = Deno.env.get("TAVILY_API_KEY");
    let sources: TavilyResult[] = [];
    let quickAnswer = "";
    if (TAVILY_API_KEY) {
      try {
        const t = await tavilySearch(query, TAVILY_API_KEY, "basic");
        sources = t.results ?? [];
        quickAnswer = t.answer ?? "";
      } catch (e) {
        console.error("Tavily search failed, falling back to AI-only:", e);
      }
    }

    const context = sources
      .map((s, i) => `[${i + 1}] ${s.title}\nURL: ${s.url}\n${s.content}`)
      .join("\n\n");

    const system = `You are Sajilox.AI with live web-search capability. Answer the user's question using the SEARCH RESULTS below when relevant. Be accurate, concise, and well-structured with markdown. If the results are insufficient, say so and answer from general knowledge. Detect the user's language and reply in the same language.

CITATION RULES:
- Place inline numbered citations like [1] or [2] immediately after the specific sentence or claim they support, matching the numbered SEARCH RESULTS.
- Do NOT add a "Sources", "References" or link list section at the end — the app renders sources separately.

After the answer, output a final line exactly in this format with 3 short related follow-up questions:
FOLLOWUPS: question one | question two | question three

SEARCH RESULTS:
${context || "(no live results available — answer from general knowledge and note this)"}

${quickAnswer ? `TAVILY QUICK ANSWER: ${quickAnswer}` : ""}`;

    const messages = [
      { role: "system", content: system },
      ...history
        .filter((m: any) => m?.role === "user" || m?.role === "assistant")
        .map((m: any) => ({ role: m.role, content: String(m.content ?? "").slice(0, 4000) })),
      { role: "user", content: query },
    ];

    const raw = await callAI(messages, model);

    // Split off the trailing FOLLOWUPS line so it never renders in the answer.
    let answer = raw;
    let followups: string[] = [];
    const fu = raw.match(/^\s*FOLLOWUPS:\s*(.+)$/im);
    if (fu) {
      answer = raw.replace(fu[0], "").trim();
      followups = fu[1]
        .split("|")
        .map((q) => q.replace(/^[-*\d.\s]+/, "").trim())
        .filter(Boolean)
        .slice(0, 4);
    }

    return new Response(
      JSON.stringify({ content: answer, sources, followups }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("web-search error:", err);
    return new Response(
      JSON.stringify({ error: "Web search is temporarily unavailable. Please try again." }),
      { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});