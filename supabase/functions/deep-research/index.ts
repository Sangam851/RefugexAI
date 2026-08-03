import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { meshApiKey, meshComplete, resolveModel } from "../_shared/mesh.ts";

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

async function tavilySearch(query: string, key: string) {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: key,
      query,
      search_depth: "advanced",
      include_answer: true,
      include_raw_content: false,
      max_results: 8,
    }),
  });
  if (!res.ok) throw new Error(`Tavily ${res.status}`);
  return (await res.json()) as { answer?: string; results: TavilyResult[] };
}

async function callGemini(prompt: string, key: string) {
  const url =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" +
    encodeURIComponent(key);
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4, maxOutputTokens: 8192 },
    }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
}

async function callGroq(prompt: string, key: string) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
      max_tokens: 4096,
    }),
  });
  if (!res.ok) throw new Error(`Groq ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

async function callAI(prompt: string, model?: string | null) {
  const gemini = Deno.env.get("GEMINI_API_KEY");
  const groq = Deno.env.get("GROQ_API_KEY");

  // Mesh is the primary backend; retrieved research context is injected into
  // the prompt before generation.
  if (meshApiKey()) {
    try {
      return await meshComplete({
        model: await resolveModel(model ?? null),
        messages: [{ role: "user", content: prompt }],
        temperature: 0.4,
        maxTokens: 8192,
        timeoutMs: 150_000,
      });
    } catch (e) {
      console.error("mesh deep-research generation failed, falling back", e);
    }
  }

  try {
    if (gemini) return await callGemini(prompt, gemini);
    if (groq) return await callGroq(prompt, groq);
  } catch (e) {
    console.error("primary research AI failed", e);
    if (groq) return await callGroq(prompt, groq);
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
    if (!query) {
      return new Response(JSON.stringify({ error: "query required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const TAVILY_API_KEY = Deno.env.get("TAVILY_API_KEY");
    let sources: TavilyResult[] = [];
    let tavilyAnswer = "";
    if (TAVILY_API_KEY) {
      try {
        const t = await tavilySearch(query, TAVILY_API_KEY);
        sources = t.results ?? [];
        tavilyAnswer = t.answer ?? "";
      } catch (e) {
        console.error("Tavily research failed, continuing with AI-only:", e);
      }
    }

    const context = sources
      .map((s, i) => `[${i + 1}] ${s.title}\nURL: ${s.url}\n${s.content}`)
      .join("\n\n");

    const prompt = `You are Sajilox.AI performing DEEP RESEARCH on the topic below. Produce a comprehensive, well-cited report in markdown with the EXACT section order:

# {Topic Title}

## Executive Summary
## Key Findings
## Background
## Analysis
## Advantages
## Limitations
## Future Outlook
## References

Rules:
- Use inline citations like [1], [2] that match the numbered sources.
- The References section MUST list each source as "N. [Title](URL)".
- Be objective, factual, and thorough. Use bullet points and short paragraphs.
- Detect the user's language and write the report in that language (translate section headings if needed).
- If sources are missing, state that clearly and use general knowledge.

TOPIC: ${query}

${tavilyAnswer ? `QUICK ANSWER: ${tavilyAnswer}\n` : ""}
SOURCES:
${context || "(no live sources — proceed from general knowledge)"}`;

    let report = await callAI(prompt, model);

    // Guarantee a References section with the actual URLs even if the model omitted them.
    if (sources.length && !/##\s*References/i.test(report)) {
      report += `\n\n## References\n${sources
        .map((s, i) => `${i + 1}. [${s.title || s.url}](${s.url})`)
        .join("\n")}`;
    }

    return new Response(
      JSON.stringify({ content: report, sources }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("deep-research error:", err);
    return new Response(
      JSON.stringify({ error: "Deep research is temporarily unavailable. Please try again." }),
      { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});