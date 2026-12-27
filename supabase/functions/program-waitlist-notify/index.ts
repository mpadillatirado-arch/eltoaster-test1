// Emails Mario when someone joins the AI program waitlist on
// eltoaster.com/programa-ia. A trigger on program_waitlist calls this with { id }. The row's notified_at is
// claimed first, so each request is emailed once at most, however often this
// is called; that is why it needs no other authority.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const TO_EMAIL = "mpadillatirado@gmail.com";
const FROM_EMAIL = "Mario Padilla <mario@eltoaster.com>";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const LOC: Record<string, string> = { "1": "1 sucursal", "2-3": "2 a 3", "4+": "4 o más", none: "Aún no tiene restaurante" };
const AI: Record<string, string> = { never: "Nunca ha usado IA", sometimes: "La ha probado", weekly: "La usa cada semana" };

const db = (path: string, init: RequestInit = {}) =>
  fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_ROLE_KEY as string,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (!RESEND_API_KEY) return json({ error: "no_resend_key" }, 500);

  let id = "";
  try {
    id = String((await req.json()).id || "");
  } catch {
    /* falls through */
  }
  if (!UUID_RE.test(id)) return json({ error: "not_found" }, 404);

  const claim = await db(
    `program_waitlist?id=eq.${id}&notified_at=is.null&select=name,email,phone,restaurant_name,city,locations,ai_level,goal,preferred_language`,
    {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ notified_at: new Date().toISOString() }),
    }
  );
  const r = claim.ok ? (await claim.json())[0] : undefined;
  if (!r) return json({ status: "skipped" });

  const rows: [string, string][] = [
    ["Nombre", r.name],
    ["Restaurante", r.restaurant_name],
    ["Ciudad", r.city],
    ["Correo", r.email],
    ["Teléfono", r.phone],
    ["Sucursales", LOC[r.locations] || r.locations],
    ["Uso de IA", AI[r.ai_level] || r.ai_level],
    ["Quiere resolver", r.goal || "—"],
    ["Idioma", r.preferred_language === "en" ? "English" : "Español"],
  ];
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;">
      <div style="background:#FF4C00;color:#fff;padding:20px 28px;border-radius:12px 12px 0 0;">
        <h1 style="margin:0;font-size:20px;">Nuevo registro: Programa de IA</h1>
      </div>
      <div style="border:1px solid #eee;border-top:0;border-radius:0 0 12px 12px;padding:24px 28px;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;color:#222;">
          ${rows
            .map(
              ([k, v]) =>
                `<tr><td style="padding:8px 0;color:#888;width:140px;">${esc(k)}</td><td style="padding:8px 0;font-weight:600;">${esc(String(v ?? "—"))}</td></tr>`
            )
            .join("")}
        </table>
        <p style="margin-top:24px;font-size:13px;color:#999;">Responde a este correo para escribirle a ${esc(r.email)}.</p>
      </div>
    </div>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM_EMAIL,
      to: [TO_EMAIL],
      reply_to: r.email,
      subject: `Programa IA: ${r.name} · ${r.restaurant_name}`,
      html,
    }),
  });
  if (!res.ok) {
    await db(`program_waitlist?id=eq.${id}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ notified_at: null }),
    });
    console.error("Program notify failed:", res.status, await res.text());
    return json({ status: "failed" }, 502);
  }
  return json({ status: "sent" });
});
