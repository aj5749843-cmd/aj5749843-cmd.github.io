// Supabase Edge Function: meeting-translator
// يحفظ مفتاح Claude سراً، ويتيح الأداة للجميع مع حدود يومية، ويتحقق من رموز الدخول إن وُجدت.
// الأسرار (Edge Functions ← Secrets):
//   ANTHROPIC_API_KEY       مفتاح Claude
//   MT_ACCESS_CODES         (اختياري) رموز دخول مفصولة بفواصل، لها حد أعلى
//   MT_DAILY_LIMIT          (اختياري) حد الطلبات اليومية لكل رمز، الافتراضي 400
//   MT_PUBLIC_PER_VISITOR   (اختياري) حد الطلبات اليومية لكل زائر دون رمز، الافتراضي 60
//   MT_PUBLIC_DAILY         (اختياري) حد الطلبات اليومية لكل الزوار معاً، الافتراضي 500

const ALLOWED = ["https://aj5749843-cmd.github.io"];
const MODEL = "claude-haiku-5-5";

function corsHeaders(origin: string) {
  return {
    "Access-Control-Allow-Origin": ALLOWED.includes(origin) ? origin : ALLOWED[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

async function sha(t: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 24);
}

async function hit(key: string, apikey: string): Promise<number | null> {
  const url = Deno.env.get("SUPABASE_URL");
  const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? apikey;
  if (!url || !k) return null;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/mt_hit`, {
      method: "POST",
      headers: { "content-type": "application/json", apikey: k, Authorization: `Bearer ${k}` },
      body: JSON.stringify({ p_code: key }),
    });
    if (!r.ok) return null;
    return Number(await r.json());
  } catch (_) { return null; }
}

Deno.serve(async (req) => {
  const h = corsHeaders(req.headers.get("origin") ?? "");
  const json = (b: unknown, s = 200) =>
    new Response(JSON.stringify(b), { status: s, headers: { ...h, "content-type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  let body: { code?: string; prompt?: string; check?: boolean };
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }

  const apikey = req.headers.get("apikey") ?? "";
  const code = String(body.code ?? "").trim();
  const prompt = String(body.prompt ?? "");

  if (code) {
    const codes = (Deno.env.get("MT_ACCESS_CODES") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    if (!codes.includes(code)) return json({ error: "bad_code" }, 401);
    if (body.check) return json({ ok: true });
    if (!prompt || prompt.length > 20000) return json({ error: "bad_prompt" }, 400);
    const n = await hit(code, apikey);
    if (n !== null && n > Number(Deno.env.get("MT_DAILY_LIMIT") ?? "400")) return json({ error: "daily_limit" }, 429);
  } else {
    if (!prompt || prompt.length > 12000) return json({ error: "bad_prompt" }, 400);
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("cf-connecting-ip") || "unknown";
    const all = await hit("pub:all", apikey);
    if (all === null) return json({ error: "unavailable" }, 503);
    if (all > Number(Deno.env.get("MT_PUBLIC_DAILY") ?? "500")) return json({ error: "public_limit" }, 429);
    const mine = await hit("pub:" + (await sha(ip)), apikey);
    if (mine !== null && mine > Number(Deno.env.get("MT_PUBLIC_PER_VISITOR") ?? "60")) return json({ error: "visitor_limit" }, 429);
  }

  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json({ error: "server_key_missing" }, 500);
  const ar = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: MODEL, max_tokens: 2000, messages: [{ role: "user", content: prompt }] }),
  });
  const j = await ar.json().catch(() => ({}));
  if (!ar.ok) return json({ error: "upstream", status: ar.status, message: j?.error?.message ?? "" }, 502);
  const text = (j.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
  return json({ text });
});
