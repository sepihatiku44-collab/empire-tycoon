// The only way a company reaches the cloud. Checks each save against the last one with the game's own rules.
// rules.js is built from src/ by build.sh; the import is pinned to a commit so what runs here never changes by itself.
import { createClient } from "npm:@supabase/supabase-js@2";
import { decideSaveRevision } from "./revisions.js";
import { rules } from "https://cdn.jsdelivr.net/gh/sepihatiku44-collab/empire-tycoon@e2e7c29dd0da928ede0f5e68c2157c3a0aec2f58/supabase/functions/save/rules.js";

const guard = rules();
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
const must = (r: { data: any; error: any }) => { if (r.error) throw r.error; return r.data };
const parse = (t: string) => { try { return JSON.parse(t) } catch { return null } };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  try {
    if (req.method === "GET") return reply({ ready: guard.check(null, guard.fresh(), null, Date.now()).why === "" });
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
    const { data: who } = await db.auth.getUser(token);
    if (!who?.user) return reply({ error: "Sign in first" }, 401);
    const id = who.user.id, body = await req.json(), text = String(body.data || "");
    if (text.length > 190000 || !Number.isSafeInteger(body.saved)) return reply({ error: "Bad request" }, 400);
    const row = must(await db.from("saves").select("saved,data,meta,trusted").eq("user_id", id).maybeSingle());
    const back = (extra: object) => reply({ ...extra, saved: row?.saved, data: row?.data });
    // Atomic revision policy: identical payload retries are safe; timestamps alone are not.
    const decision = decideSaveRevision(row, body, text);
    if (decision === "invalid") return reply({ error: "Invalid save revision" }, 400);
    if (decision === "replay") return reply({ ok: true });
    if (decision === "clash") return row ? back({ clash: true }) : reply({ clash: true, saved: 0, data: null }, 409);
    if (decision === "stale") return row ? back({ refused: "Save timestamp must advance" }) : reply({ refused: "Save timestamp must advance" });
    const next = parse(text), prev = row ? parse(row.data) : null, now = Date.now();
    const r = guard.check(prev, next, row?.meta ?? null, now);
    if (r.why) {
      must(await db.from("save_refusals").insert({ user_id: id, why: r.why }));
      return row ? back({ refused: r.why }) : reply({ refused: r.why });
    }
    const trusted = row ? row.trusted : r.trusted, put = { saved: body.saved, data: text, meta: r.meta, worth: r.net, trusted };
    if (row) { const hit = must(await db.from("saves").update(put).eq("user_id", id).eq("saved", row.saved).select("saved")); if (!hit.length) {\n      const latest = must(await db.from("saves").select("saved,data").eq("user_id", id).maybeSingle());\n      return reply({ clash: true, saved: latest?.saved ?? 0, data: latest?.data ?? null }, 409);\n    } }
    else {
      must(await db.from("saves").insert({ user_id: id, ...put }));
      // a rich company that was never checked is kept, but stays off the leaderboard until the developer allows it
      if (!trusted) must(await db.from("tax_accounts").upsert({ user_id: id, flagged: true }));
    }
    if (next.set?.share) {
      const city = next.set.shareCity ? { hq: next.hq, dist: next.dist, maps: next.maps, b: Object.fromEntries(Object.entries(next.b).map(([k, b]: any) => [k, [b.k, b.l]])) } : null;
      must(await db.from("players").upsert({ user_id: id, name: String(next.name || "").slice(0, 24).trim() || "Company", worth: Math.max(0, Math.round(r.net!)), score: Math.max(0, Math.round(r.score!)), city, updated_at: new Date().toISOString() }));
    }
    return reply({ ok: true });
  } catch (e) { console.error(e); return reply({ error: "Server error" }, 500) }
});
