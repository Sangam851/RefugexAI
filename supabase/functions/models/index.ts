import { listEnabledModels, meshApiKey, DEFAULT_MODEL_ID } from "../_shared/mesh.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";

async function isAuthed(req: Request) {
  const auth = req.headers.get("Authorization") ?? req.headers.get("authorization");
  if (!auth?.toLowerCase().startsWith("bearer ")) return false;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { Authorization: auth, apikey: Deno.env.get("SUPABASE_ANON_KEY") ?? "" },
  });
  return res.ok;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  if (!(await isAuthed(req))) return json({ error: "Unauthorized" }, 401);
  if (!meshApiKey()) return json({ error: "AI service is not configured" }, 503);

  try {
    const models = await listEnabledModels();
    // Official Mesh ids and names are passed through unchanged.
    return json({
      defaultModel: models.some((m) => m.id === DEFAULT_MODEL_ID)
        ? DEFAULT_MODEL_ID
        : models[0]?.id ?? null,
      models: models.map((m) => ({
        id: m.id,
        name: m.name,
        brand: m.brand,
        contextLength: m.context_length ?? null,
        vision: (m.input_modalities ?? []).includes("image"),
      })),
    });
  } catch (err) {
    console.error("models function error:", err);
    return json({ error: "Model list is temporarily unavailable" }, 502);
  }
});