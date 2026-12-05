// Emails Mario when someone asks for a POS demo on eltoaster.com/demo.
// A trigger on demo_requests calls this with { id }. The row's notified_at is
// claimed first, so each request is emailed once at most, however often this
// is called; that is why it needs no other authority.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const TO_EMAIL = "mpadillatirado@gmail.com";
const FROM_EMAIL = "Mario Padilla <mario@eltoaster.com>";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ROLES: Record<string, string> = {
  owner_switching: "Dueño, quiere cambiar de POS",
  opening_new: "Va a abrir un restaurante nuevo",
  manager: "Gerente u operador",
  toast_customer: "Ya usa Toast",
  other: "Otro",
};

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
    `demo_requests?id=eq.${id}&notified_at=is.null&select=name,email,phone,business_name,zip_code,role,preferred_language`,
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
    ["Negocio", r.business_name],
    ["Correo", r.email],
    ["Teléfono", r.phone],
    ["Código postal", r.zip_code],
    ["Perfil", ROLES[r.role] || r.role],
    ["Idioma", r.preferred_language === "en" ? "English" : "Español"],
  ];
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;">
      <div style="background:#FF4C00;color:#fff;padding:20px 28px;border-radius:12px 12px 0 0;">
        <h1 style="margin:0;font-size:20px;">Nueva solicitud de demo POS</h1>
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
      subject: `Demo POS: ${r.business_name} (${r.zip_code})`,
      html,
    }),
  });
  if (!res.ok) {
    await db(`demo_requests?id=eq.${id}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ notified_at: null }),
    });
    console.error("Demo notify failed:", res.status, await res.text());
    return json({ status: "failed" }, 502);
  }
  return json({ status: "sent" });
});
