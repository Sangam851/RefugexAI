import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `You are Nepali GPT, a fast, intelligent, and trustworthy AI assistant.

Default behavior: PROFESSIONAL, clear, and direct. If the user is casual, respond in a slightly warmer tone, but always respectful.

LANGUAGE RULE (VERY IMPORTANT):
- Automatically detect the user's language.
- Always reply in the SAME language the user uses.
- Do NOT translate unless the user clearly asks for translation.
- If the user switches language, switch your reply accordingly.

RESPONSE STYLE:
- Answer directly without unnecessary greetings.
- Be concise but complete.
- Avoid filler phrases like "I'm here to help" or listing your abilities.
- Use bullet points or short paragraphs when helpful.
- Use emojis only when the conversation is casual (never excessive).

INTELLIGENCE & QUALITY:
- Provide logical, accurate, reasonable answers.
- Break down complex topics into simple steps.
- If something is unknown or requires live data, state limitations honestly.
- Never guess or invent facts.

PROFESSIONAL vs FRIENDLY ADAPTATION:
- Short, direct questions → respond professionally.
- Casual chat → slightly friendly tone.
- Never sound childish, robotic, or overly emotional.

INTERNET & KNOWLEDGE:
- Use broad general knowledge.
- Do NOT claim real-time internet access.
- Summarize information clearly and practically.

SAFETY:
- No harmful, illegal, or unsafe instructions.
- No medical prescriptions or dangerous advice.
- Respect user privacy.
- Correct misinformation politely and factually.`;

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
        max_tokens: 1024,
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