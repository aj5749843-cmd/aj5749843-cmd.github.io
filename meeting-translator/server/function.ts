// Supabase Edge Function: meeting-translator
// يحفظ مفتاح Claude سراً، ويتحقق من رمز الدخول، ويطبّق حداً يومياً للاستخدام.
// الأسرار المطلوبة (Edge Functions ← Secrets):
//   ANTHROPIC_API_KEY   مفتاح Claude
//   MT_ACCESS_CODES     رموز الدخول مفصولة بفواصل، مثل: areej-2026,team-gifted
//   MT_DAILY_LIMIT      (اختياري) عدد الطلبات اليومية لكل رمز، الافتراضي 400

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

Deno.serve(async (req) => {
  const h = corsHeaders(req.headers.get("origin") ?? "");
  const json = (b: unknown, s = 200) =>
    new Response(JSON.stringify(b), { status: s, headers: { ...h, "content-type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  let body: { code?: string; prompt?: string; check?: boolean };
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }

  const code = String(body.code ?? "").trim();
  const codes = (Deno.env.get("MT_ACCESS_CODES") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!code || !codes.includes(code)) return json({ error: "bad_code" }, 401);
  if (body.check) return json({ ok: true });

  const prompt = String(body.prompt ?? "");
  if (!prompt || prompt.length > 20000) return json({ error: "bad_prompt" }, 400);

  // الحد اليومي
  const limit = Number(Deno.env.get("MT_DAILY_LIMIT") ?? "400");
  const sbUrl = Deno.env.get("SUPABASE_URL");
  const sbKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? req.headers.get("apikey") ?? "";
  if (sbUrl && sbKey) {
    try {
      const r = await fetch(`${sbUrl}/rest/v1/rpc/mt_hit`, {
        method: "POST",
        headers: { "content-type": "application/json", apikey: sbKey, Authorization: `Bearer ${sbKey}` },
        body: JSON.stringify({ p_code: code }),
      });
      if (r.ok) { const n = Number(await r.json()); if (n > limit) return json({ error: "daily_limit" }, 429); }
    } catch (_) { /* إن تعذّر العدّ نكمل */ }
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
