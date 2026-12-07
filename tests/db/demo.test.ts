import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { admin, makeUser } from "./helpers";

async function anchorWindow() {
  const { data: a } = await admin().from("demo_anchors").select("*").order("id").limit(1).single();
  const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  const [y, m, d] = today.split("-").map(Number);
  const toUtc = (hhmm: string) => {
    const [h, mi] = hhmm.split(":").map(Number);
    return new Date(Date.UTC(y, m - 1, d + a!.day_offset, h, mi - 7 * 60)).toISOString();
  };
  return { anchor: a!, mulai: toUtc(a!.jam_mulai), selesai: toUtc(a!.jam_selesai) };
}

describe("Demo account (Q2, Q16)", () => {
  it("is ready to demo: Rencana, instant match within 3 swipes, history and a scripted reply", async () => {
    // Three seed students on the first demo slot, same tugas
    const { anchor, mulai, selesai } = await anchorWindow();
    for (let i = 0; i < 3; i++) {
      const s = await makeUser({ seed: true });
      await admin().from("plans").insert({ owner_id: s.id, course_id: anchor.course_id, task_id: anchor.task_id, mulai, selesai, mode: "offline" });
    }

    const demo = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
    const { data: anon, error } = await demo.auth.signInAnonymously();
    expect(error).toBeNull();
    const { data: setup } = await demo.rpc("setup_demo_account");
    expect(setup.result).toBe("ok");

    const { data: profile } = await demo.from("profiles").select("is_demo,demo_expires_at").eq("id", anon.user!.id).single();
    expect(profile!.is_demo).toBe(true);
    expect(new Date(profile!.demo_expires_at).getTime()).toBeGreaterThan(Date.now() + 23 * 3600_000);

    const { data: cards } = await demo.rpc("deck_for", { p_limit: 50 });
    let matched: string | undefined;
    for (const card of cards.slice(0, 3)) {
      const { data: r } = await demo.rpc("swipe", {
        p_my_plan: card.my_plan_id,
        p_arah: "kanan",
        p_target_plan: card.target_plan_id,
        p_target_session: card.target_session_id,
      });
      if (r.result === "match" || r.result === "gabung") {
        matched = r.session_id;
        break;
      }
    }
    expect(matched).toBeDefined();

    const { data: reply } = await demo.rpc("demo_seed_reply", { p_session: matched });
    expect(reply.result).toBe("ok");

    const { data: kudos } = await demo.from("kudos").select("stiker_key").eq("untuk_id", anon.user!.id);
    expect(kudos!.length).toBeGreaterThan(0);
  });

  it("a real user cannot run the demo setup", async () => {
    const real = await makeUser();
    const { error } = await real.db.rpc("setup_demo_account");
    expect(error).not.toBeNull();
  });
});
