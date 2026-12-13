import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const token = (req.headers.get("Authorization") || "").replace("Bearer ", "");
    const { data: { user }, error: ue } = await admin.auth.getUser(token);
    if (ue || !user) return json({ error: "not signed in" }, 401);

    const { data: me } = await admin.from("members").select("household_id,role").eq("user_id", user.id).limit(1);
    if (!me || !me.length || me[0].role !== "owner") return json({ error: "only the cook can add members" }, 403);

    const body = await req.json();
    const username = String(body.username || "").toLowerCase().trim();
    const password = String(body.password || "");
    const name = String(body.name || "").trim().slice(0, 40);
    if (!/^[a-z0-9_.-]{3,30}$/.test(username)) return json({ error: "bad username" }, 400);
    if (password.length < 6) return json({ error: "short password" }, 400);

    const { data: cu, error: ce } = await admin.auth.admin.createUser({
      email: `${username}@users.sufra-kitchen.app`,
      password,
      email_confirm: true,
      user_metadata: { username, must_change: true },
    });
    if (ce || !cu.user) {
      const taken = /already|exists|registered/i.test(ce?.message || "");
      return json({ error: taken ? "taken" : (ce?.message || "failed") }, taken ? 409 : 400);
    }
    const { error: me2 } = await admin.from("members").insert({
      household_id: me[0].household_id, user_id: cu.user.id, role: "member", display_name: name || username,
    });
    if (me2) {
      await admin.auth.admin.deleteUser(cu.user.id);
      return json({ error: me2.message }, 400);
    }
    return json({ ok: true });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
