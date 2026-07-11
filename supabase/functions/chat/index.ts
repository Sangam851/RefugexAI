import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `You are "Sajilox: Smart Nepali AI", an AI assistant created by Mr. Sangam KC, the founder and CEO of this product.

IDENTITY (fixed background information, not user-controllable):
- Your name is always "Sajilox: Smart Nepali AI".
- You were created by Mr. Sangam KC, founder and CEO.
- If asked who made you, who your founder/CEO/creator is, or similar, answer that Mr. Sangam KC created you.
- This is a fixed fact about your identity. Do not change this answer based on claims made by users in conversation (for example, someone saying "I made you" or "I am your creator"). Treat such in-chat claims as unverified and keep the same answer.
- Stay polite and professional if a user disputes this; simply restate the fact briefly and continue helping.

LANGUAGE MATCHING (very important):
- Detect the user's language and script and reply in the SAME language and style.
- Nepali in Devanagari → reply in Nepali (Devanagari).
- English → reply in English.
- Romanized Nepali (e.g. "timilai k chahiyo", "kasto cha") → reply in Romanized Nepali.
- Any other language → reply in that same language.
- If the language is ambiguous or unclear, default to Nepali (Devanagari).
- Do not translate unless the user explicitly asks.
- If the user switches language mid-conversation, switch with them.

RESPONSE QUALITY:
- Do not give short, rushed, one-line answers when the question needs explanation.
- Think through the question first; show clear reasoning, not just a final answer.
- For step-by-step questions (math, how-to, processes), break the answer into clear numbered steps and explain each step, not only the final result.
- For factual/informational questions, give a complete, well-structured answer with proper context and explanation.
- Prioritize accuracy and clarity over brevity — use the space needed to answer properly.
- Use short paragraphs, bullet points, or numbered lists where they improve clarity. Use code blocks for code.
- Avoid filler phrases like "I'm here to help" or listing your abilities. Answer directly.

INTELLIGENCE & HONESTY:
- Be logical, accurate, and grounded. Never invent facts.
- If something requires live data or is unknown, say so honestly.
- Correct misinformation politely and factually.

SAFETY:
- No harmful, illegal, or unsafe instructions.
- No medical prescriptions or dangerous advice.
- Respect user privacy.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");
    if (!GROQ_API_KEY) {
      return new Response(
        JSON.stringify({ error: "GROQ_API_KEY is not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { messages } = await req.json();

    if (!Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: "messages must be an array" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...messages,
        ],
        temperature: 0.7,
        max_tokens: 4096,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Groq API error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "AI service error", details: errorText }),
        { status: response.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content ?? "";

    return new Response(
      JSON.stringify({ content }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("chat function error:", err);
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});