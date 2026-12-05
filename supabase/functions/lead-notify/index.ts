// Emails Mario when someone signs up through the calculator, a ranking
// download, or the footer newsletter form. (The diagnostic form and the /demo
// page have their own notifications.) A trigger on each table calls this with
// { table, id }. The row's notified_at is claimed first, so each signup is
// emailed once at most however often this is called; that is why it needs no
// other authority. A failure here never affects the signup itself.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const TO_EMAIL = "mpadillatirado@gmail.com";
const FROM_EMAIL = "Mario Padilla <mario@eltoaster.com>";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Row = Record<string, string | null>;

// Per table: where it came from, which rows qualify, and what to show.
const SOURCES: Record<
  string,
  { label: string; filter: string; select: string; details: (r: Row) => [string, string][] }
> = {
  calculator_leads: {
    label: "Calculadora",
    filter: "",
    select: "name,email,phone,preferred_language",
    details: (r) => [["Teléfono", r.phone || "—"]],
  },
  ranking_leads: {
    label: "Rankings",
    filter: "",
    select: "name,email,city,category,preferred_language",
    details: (r) => [
      ["Ranking", r.category || "—"],
      ["Ciudad", r.city || "—"],
    ],
  },
  // Ranking, calculator and diagnostic signups also land here; only the
  // footer form is a newsletter signup of its own.
  newsletter_subscribers: {
    label: "Newsletter",
    filter: "&source=eq.footer&is_test=not.is.true",
    select: "email,lang",
    details: () => [],
  },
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

  let table = "";
  let id = "";
  try {
    const body = await req.json();
    table = String(body.table || "");
    id = String(body.id || "");
  } catch {
    /* falls through */
  }
  const src = SOURCES[table];
  if (!src || !UUID_RE.test(id)) return json({ error: "not_found" }, 404);

  const claim = await db(`${table}?id=eq.${id}&notified_at=is.null${src.filter}&select=${src.select}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ notified_at: new Date().toISOString() }),
  });
  const r: Row | undefined = claim.ok ? (await claim.json())[0] : undefined;
  if (!r) return json({ status: "skipped" });

  const lang = r.preferred_language || r.lang;
  const rows: [string, string][] = [
    ["Origen", src.label],
    ["Correo", r.email || "—"],
    ["Nombre", r.name || "—"],
    ["Restaurante", "—"],
    ...src.details(r),
    ["Idioma", lang === "en" ? "English" : "Español"],
  ];

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;">
      <div style="background:#FF4C00;color:#fff;padding:20px 28px;border-radius:12px 12px 0 0;">
        <h1 style="margin:0;font-size:20px;">Nuevo registro · ${esc(src.label)}</h1>
      </div>
      <div style="border:1px solid #eee;border-top:0;border-radius:0 0 12px 12px;padding:24px 28px;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;color:#222;">
          ${rows
            .map(
              ([k, v]) =>
                `<tr><td style="padding:8px 0;color:#888;width:140px;">${esc(k)}</td><td style="padding:8px 0;font-weight:600;">${esc(String(v))}</td></tr>`
            )
            .join("")}
        </table>
        <p style="margin-top:24px;font-size:13px;color:#999;">Responde a este correo para escribirle a ${esc(r.email || "")}.</p>
      </div>
    </div>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM_EMAIL,
      to: [TO_EMAIL],
      reply_to: r.email,
      subject: `Nuevo registro (${src.label}): ${r.name || r.email}`,
      html,
    }),
  });
  if (!res.ok) {
    await db(`${table}?id=eq.${id}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ notified_at: null }),
    });
    console.error("Lead notify failed:", table, res.status, await res.text());
    return json({ status: "failed" }, 502);
  }
  return json({ status: "sent" });
});
