// Sends a prep reminder the evening before each planned dinner. Called once a day by pg_cron.
import { createClient } from "jsr:@supabase/supabase-js@2";
import * as webpush from "jsr:@negrel/webpush@0.5.0";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

// Built-in dishes: [name EN, name AR, category, special prep EN, special prep AR]
const B: Record<string, [string, string, string, string?, string?]> = {
  shawarma: ["Chicken shawarma", "شاورما الدجاج", "chicken", "Marinate the chicken tonight for the best flavour.", "تبّل الدجاج الليلة لأفضل نكهة."],
  falafel: ["Falafel", "فلافل", "veg", "Soak the dried chickpeas in plenty of water tonight.", "انقع الحمص المجفف في ماء كثير الليلة."],
  hummus: ["Hummus with spiced beef", "حمص باللحمة", "meat"],
  fattoush: ["Fattoush", "فتوش", "veg"],
  tabbouleh: ["Tabbouleh", "تبولة", "veg"],
  mujaddara: ["Mujaddara", "مجدرة", "veg"],
  adas: ["Red lentil soup", "شوربة عدس", "veg"],
  musakhan: ["Musakhan", "مسخن", "chicken"],
  kofta: ["Kofta", "كفتة", "meat"],
  maqluba: ["Maqluba", "مقلوبة", "chicken"],
  kabsa: ["Chicken kabsa", "كبسة دجاج", "chicken"],
  mansaf: ["Mansaf", "منسف", "meat"],
  tawook: ["Shish tawook", "شيش طاووق", "chicken", "Marinate the chicken tonight.", "تبّل الدجاج الليلة."],
  fatteh: ["Fatteh hummus", "فتة حمص", "veg"],
  kousa: ["Stuffed zucchini", "كوسا محشي", "meat"],
  bamia: ["Okra and beef stew", "بامية باللحمة", "meat"],
  freekeh: ["Chicken and freekeh soup", "شوربة فريكة بالدجاج", "chicken"],
  kibbeh: ["Baked kibbeh", "كبة بالصينية", "meat"],
  sayadieh: ["Sayadieh fish", "صيادية سمك", "fish"],
  fatayer: ["Fatayer", "فطاير", "veg"],
  kunafa: ["Kunafa", "كنافة", "sweet"],
  mahalabia: ["Mahalabia", "مهلبية", "sweet", "You can make it tonight so it sets in the fridge.", "يمكنك تحضيرها الليلة لتتماسك في الثلاجة."],
  kabsalahm: ["Lamb kabsa", "كبسة لحم", "meat"],
  bazella: ["Pea and carrot stew", "يخنة بازيلا وجزر", "meat"],
  fasolia: ["White bean stew", "يخنة فاصوليا بيضاء", "meat"],
  shrimpnoodles: ["Shrimp noodles", "نودلز بالروبيان", "fish"],
  stroganoff: ["Chicken stroganoff", "دجاج ستروغانوف", "chicken"],
  lahmtray: ["Beef and vegetable tray", "صينية لحمة بالخضار", "meat"],
  potchicken: ["Chicken and potato tray", "صينية بطاطا ودجاج", "chicken", "You can marinate the chicken in lemon and garlic tonight.", "يمكنك تتبيل الدجاج بالليمون والثوم الليلة."],
  biryani: ["Chicken biryani", "برياني دجاج", "chicken", "Marinate the chicken in the yogurt and spices tonight.", "تبّل الدجاج بالزبادي والبهارات الليلة."],
  fajitas: ["Chicken fajitas", "فاهيتا دجاج", "chicken"],
  fishtray: ["Fish fillet tray", "صينية سمك فيليه", "fish"],
  fishshrimp: ["Baked fish with fried shrimp", "سمك بالفرن مع روبيان", "fish"],
  ruzbazella: ["Rice and peas with minced meat", "رز وبازيلا باللحمة", "meat"],
  lasagna: ["Lasagna", "لازانيا", "meat", "You can make the meat sauce tonight to save time tomorrow.", "يمكنك تحضير صلصة اللحم الليلة لتوفير الوقت غداً."],
  bolognese: ["Spaghetti bolognese", "سباغيتي بولونيز", "meat"],
  meatballs: ["Spaghetti and meatballs", "سباغيتي كرات اللحم", "meat"],
  alfredo: ["Chicken alfredo", "دجاج ألفريدو", "chicken"],
  grilledchicken: ["Grilled chicken breast with mash and mushroom sauce", "صدور دجاج مشوية مع بطاطا مهروسة وصلصة فطر", "chicken"],
  mushroomsoup: ["Mushroom soup", "شوربة فطر", "veg"],
  koshari: ["Egyptian koshari", "كشري مصري", "veg"],
  warakenab: ["Vine leaves with meat", "ورق عنب باللحمة", "meat"],
  warakenabveg: ["Vegetable vine leaves", "ورق عنب بالخضار", "veg"],
  mfarakebatata: ["Potato mfarakeh", "مفركة بطاطا", "meat"],
  mfarakekousa: ["Zucchini mfarakeh with meat", "مفركة كوسا بلحمة", "meat"],
  abushalhoub: ["Abu shalhoub", "أبو شلهوب", "meat"],
  burghulbandora: ["Bulgur with tomato", "برغل ببندورة", "veg"],
  fattehbatinjan: ["Eggplant fatteh", "فتة باذنجان", "meat"],
  koftatray: ["Kofta tray", "صينية كفتة", "meat"],
  reish: ["Lamb chops tray", "صينية ريش", "meat"],
  lambshoulder: ["Oven lamb shoulder", "كتف خاروف بالفرن", "meat", "Marinate the lamb shoulder tonight.", "تبّل كتف الخاروف الليلة."],
  freekehchicken: ["Freekeh and rice with chicken", "فريكة ورز على دجاج", "chicken"],
  chickenmandi: ["Oven chicken mandi", "مندي دجاج بالفرن", "chicken", "Marinate the chicken in the mandi spices tonight.", "تبّل الدجاج ببهارات المندي الليلة."],
  butterchicken: ["Butter chicken", "بتر تشيكن", "chicken", "Marinate the chicken in yogurt and spices tonight.", "تبّل الدجاج بالزبادي والبهارات الليلة."],
  molokhianaema: ["Minced molokhia with stuffed chicken", "ملوخية ناعمة ودجاج محشي", "chicken"],
  molokhiawaraq: ["Whole-leaf molokhia with chicken", "ملوخية ورق ودجاج", "chicken"],
};
const FREEZER: Record<string, [string, string]> = {
  chicken: ["Take the chicken out of the freezer if it's frozen.", "أخرج الدجاج من الفريزر إذا كان مجمّداً."],
  meat: ["Take the meat out of the freezer if it's frozen.", "أخرج اللحم من الفريزر إذا كان مجمّداً."],
  fish: ["Take the fish out of the freezer if it's frozen.", "أخرج السمك من الفريزر إذا كان مجمّداً."],
};
const PREP = /overnight|soak|marinat|the night before|day before|الليل|انقع|نقع|تتبيل|تبّل/i;

function dubaiDate(offsetDays: number) {
  const d = new Date(Date.now() + 4 * 3600e3 + offsetDays * 864e5);
  return d.toISOString().slice(0, 10);
}

Deno.serve(async (req) => {
  const { data: sec } = await admin.from("app_secrets").select("value").eq("name", "cron").maybeSingle();
  if (!sec || req.headers.get("x-cron-secret") !== sec.value) return new Response("no", { status: 401 });

  const tomorrow = dubaiDate(1);
  const { data: vk } = await admin.from("app_secrets").select("value").eq("name", "vapid").maybeSingle();
  if (!vk) return new Response("no keys", { status: 500 });
  const keys = await webpush.importVapidKeys(vk.value as webpush.ExportedVapidKeys, { extractable: false });
  const server = await webpush.ApplicationServer.new({ contactInformation: "mailto:noreply@sufra.app", vapidKeys: keys });

  const { data: plans } = await admin.from("docs").select("household_id,data").eq("key", "plan");
  let sent = 0;
  for (const p of plans || []) {
    const plan = (p.data || {}) as { days?: Record<string, string>; guests?: Record<string, { extra?: string[] }> };
    const ids = [plan.days?.[tomorrow], ...(plan.guests?.[tomorrow]?.extra || [])].filter(Boolean) as string[];
    if (!ids.length) continue;
    // Own recipes first, then ones shared by other families in the same library.
    const { data: lib } = await admin.from("households").select("library_id").eq("id", p.household_id).maybeSingle();
    const { data: fams } = await admin.from("households").select("id").eq("library_id", lib?.library_id || p.household_id);
    const famIds = [p.household_id, ...(fams || []).map((f) => f.id)];
    const { data: custom } = await admin.from("recipes").select("household_id,id,data").in("household_id", famIds).in("id", ids);
    const cmap: Record<string, unknown> = {};
    for (const c of custom || []) if (c.household_id !== p.household_id && !B[c.id] && !cmap[c.id]) cmap[c.id] = c.data;
    for (const c of custom || []) if (c.household_id === p.household_id) cmap[c.id] = c.data;
    const en: string[] = [], ar: string[] = [], names: string[] = [];
    const seenFreezer = new Set<string>();
    for (const id of ids) {
      const c = cmap[id] as { name?: string; cat?: string; steps?: string[] } | undefined;
      const b = B[id];
      const name = c?.name || b?.[0];
      if (!name) continue;
      names.push(name);
      const cat = c?.cat || b?.[2] || "";
      const step = (c?.steps || []).find((s) => PREP.test(s));
      if (step) { en.push(step); ar.push(""); }
      else if (b?.[3]) { en.push(b[3]); ar.push(b[4] || ""); }
      if (FREEZER[cat] && !seenFreezer.has(cat)) { seenFreezer.add(cat); en.push(FREEZER[cat][0]); ar.push(FREEZER[cat][1]); }
    }
    if (!en.length) continue;
    const title = `Tomorrow: ${names.join(" + ")}`.slice(0, 80);
    const body = (en.join(" ") + (ar.some(Boolean) ? "\n" + ar.filter(Boolean).join(" ") : "")).slice(0, 220);
    const { data: mem } = await admin.from("members").select("user_id").eq("household_id", p.household_id);
    const { data: subs } = await admin.from("push_subs").select("id,sub").in("user_id", (mem || []).map((m) => m.user_id));
    for (const s of subs || []) {
      try {
        await server.subscribe(s.sub as webpush.PushSubscription).pushTextMessage(JSON.stringify({ title, body, url: "./#plan" }), { urgency: webpush.Urgency.Normal, ttl: 43200 });
        sent++;
      } catch (e) {
        if (e instanceof webpush.PushMessageError && e.isGone()) await admin.from("push_subs").delete().eq("id", s.id);
      }
    }
  }
  return new Response(JSON.stringify({ sent, tomorrow }), { headers: { "Content-Type": "application/json" } });
});
