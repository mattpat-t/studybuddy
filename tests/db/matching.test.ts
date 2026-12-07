import { describe, expect, it } from "vitest";
import { admin, at, course, deck, makePlan, makeUser, openGroupSession, swipe, task } from "./helpers";

describe("R1: deck shows only same matkul with ≥ 60 minutes overlap", () => {
  it("shows a Rencana that overlaps exactly 60 minutes", async () => {
    const me = await makeUser();
    const other = await makeUser();
    await makePlan(me, { mulai: at(9), selesai: at(12) });
    const theirs = await makePlan(other, { mulai: at(11), selesai: at(14) });
    const cards = await deck(me);
    expect(cards.map((c) => c.target_plan_id)).toContain(theirs);
    expect(cards.find((c) => c.target_plan_id === theirs)!.irisan_menit).toBe(60);
  });

  it("hides a Rencana that overlaps 59 minutes", async () => {
    const me = await makeUser();
    const other = await makeUser();
    await makePlan(me, { mulai: at(9), selesai: at(12) });
    const theirs = await makePlan(other, { mulai: at(11, 1), selesai: at(14) });
    expect((await deck(me)).map((c) => c.target_plan_id)).not.toContain(theirs);
  });

  it("hides a Rencana for a different matkul", async () => {
    const me = await makeUser();
    const other = await makeUser();
    await makePlan(me, { kode: "KALK1", mulai: at(9), selesai: at(12) });
    const theirs = await makePlan(other, { kode: "DDP1", mulai: at(9), selesai: at(12) });
    expect((await deck(me)).map((c) => c.target_plan_id)).not.toContain(theirs);
  });

  it("hides cards already swiped from the same Rencana", async () => {
    const me = await makeUser();
    const other = await makeUser();
    const mine = await makePlan(me, { mulai: at(9), selesai: at(12) });
    const theirs = await makePlan(other, { mulai: at(9), selesai: at(12) });
    await swipe(me, mine, "kiri", { plan: theirs });
    expect((await deck(me)).map((c) => c.target_plan_id)).not.toContain(theirs);
  });

  it("orders same tugas first, then longer overlap", async () => {
    const ti4 = await task("KALK1", "TI-4 Integral Tentu");
    const me = await makeUser();
    const [a, b, c] = [await makeUser(), await makeUser(), await makeUser()];
    await makePlan(me, { task: ti4, mulai: at(8), selesai: at(16) });
    const longOther = await makePlan(a, { mulai: at(8), selesai: at(16) }); // 8h, different tugas
    const shortSame = await makePlan(b, { task: ti4, mulai: at(9), selesai: at(10, 30) }); // 1.5h, same tugas
    const midOther = await makePlan(c, { mulai: at(10), selesai: at(13) }); // 3h
    const ids = (await deck(me)).map((x) => x.target_plan_id).filter((x) => [longOther, shortSame, midOther].includes(x!));
    expect(ids).toEqual([shortSame, longOther, midOther]);
  });
});

describe("R2/R4/R5: a match needs two right swipes and creates exactly one Sesi", () => {
  it("first right swipe is an Ajakan, second is a match", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const pa = await makePlan(a, { mulai: at(9), selesai: at(13), mode: "bebas", lokasi: "" });
    const pb = await makePlan(b, { mulai: at(10), selesai: at(15), mode: "offline", lokasi: "Perpus lt. 2" });
    expect((await swipe(a, pa, "kanan", { plan: pb })).result).toBe("ajakan");
    const r = await swipe(b, pb, "kanan", { plan: pa });
    expect(r.result).toBe("match");

    const db = admin();
    const { data: s } = await db.from("sessions").select("*").eq("id", r.session_id!).single();
    expect(new Date(s.mulai).toISOString()).toBe(at(10)); // R4: overlap window
    expect(new Date(s.selesai).toISOString()).toBe(at(13));
    expect(s.mode).toBe("offline"); // host (b) is offline
    expect(s.lokasi).toBe("Perpus lt. 2");

    const { data: members } = await db.from("session_members").select("profile_id,peran").eq("session_id", r.session_id!);
    expect(members).toHaveLength(2);
    expect(members!.find((m) => m.peran === "host")!.profile_id).toBe(b.id);

    const { data: plans } = await db.from("plans").select("status").in("id", [pa, pb]);
    expect(plans!.every((p) => p.status === "match")).toBe(true); // R5
    expect((await deck(a)).map((c) => c.target_plan_id)).not.toContain(pb);
  });

  it("R4: when the host is Bebas, the Sesi takes the other mode", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const pa = await makePlan(a, { mulai: at(9), selesai: at(12), mode: "online" });
    const pb = await makePlan(b, { mulai: at(9), selesai: at(12), mode: "bebas" });
    await swipe(a, pa, "kanan", { plan: pb });
    const r = await swipe(b, pb, "kanan", { plan: pa });
    const { data: s } = await admin().from("sessions").select("mode").eq("id", r.session_id!).single();
    expect(s!.mode).toBe("online");
  });

  it("simultaneous right swipes produce exactly one Sesi", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const pa = await makePlan(a, { mulai: at(9), selesai: at(12) });
    const pb = await makePlan(b, { mulai: at(9), selesai: at(12) });
    const results = await Promise.all([swipe(a, pa, "kanan", { plan: pb }), swipe(b, pb, "kanan", { plan: pa })]);
    expect(results.map((r) => r.result).sort()).toEqual(["ajakan", "match"]);
    const { count } = await admin().from("session_members").select("*", { count: "exact", head: true }).eq("profile_id", a.id);
    expect(count).toBe(1);
  });

  it("an Ajakan whose Rencana already ended cannot match", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const pa = await makePlan(a, { mulai: at(9), selesai: at(12) });
    const pb = await makePlan(b, { mulai: at(9), selesai: at(12) });
    await swipe(a, pa, "kanan", { plan: pb });
    await admin().from("plans").update({ mulai: at(1, 0, -1), selesai: at(3, 0, -1) }).eq("id", pa); // a's Rencana is now in the past
    expect((await swipe(b, pb, "kanan", { plan: pa })).result).toBe("ajakan");
  });
});

describe("R3: group Sesi caps at 5 members", () => {
  it("lets people join until 5, then rejects and hides the card", async () => {
    const host = await makeUser();
    const partner = await makeUser();
    const sid = await openGroupSession(host, partner, at(9), at(12));

    for (let i = 0; i < 3; i++) {
      const u = await makeUser();
      const p = await makePlan(u, { mulai: at(9), selesai: at(12) });
      expect((await deck(u)).map((c) => c.target_session_id)).toContain(sid);
      expect((await swipe(u, p, "kanan", { session: sid })).result).toBe("gabung");
    }

    const sixth = await makeUser();
    const p6 = await makePlan(sixth, { mulai: at(9), selesai: at(12) });
    expect((await deck(sixth)).map((c) => c.target_session_id)).not.toContain(sid);
    expect((await swipe(sixth, p6, "kanan", { session: sid })).result).toBe("penuh");
    const { count } = await admin().from("session_members").select("*", { count: "exact", head: true }).eq("session_id", sid);
    expect(count).toBe(5);
  });
});

describe("R7: blocked users never see each other", () => {
  it("hides blocked people from the deck in both directions", async () => {
    const a = await makeUser();
    const b = await makeUser();
    await makePlan(a, { mulai: at(9), selesai: at(12) });
    const pb = await makePlan(b, { mulai: at(9), selesai: at(12) });
    await b.db.from("blocks").insert({ blocker_id: b.id, blocked_id: a.id });
    expect((await deck(a)).map((c) => c.target_plan_id)).not.toContain(pb);
  });

  it("hides a group Sesi that contains someone I blocked", async () => {
    const host = await makeUser();
    const partner = await makeUser();
    const sid = await openGroupSession(host, partner, at(9), at(12));
    const me = await makeUser();
    await makePlan(me, { mulai: at(9), selesai: at(12) });
    await me.db.from("blocks").insert({ blocker_id: me.id, blocked_id: partner.id });
    expect((await deck(me)).map((c) => c.target_session_id)).not.toContain(sid);
  });

  it("hides chat messages from a blocked member", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const pa = await makePlan(a, { mulai: at(9), selesai: at(12) });
    const pb = await makePlan(b, { mulai: at(9), selesai: at(12) });
    await swipe(a, pa, "kanan", { plan: pb });
    const { session_id } = await swipe(b, pb, "kanan", { plan: pa });
    await b.db.from("messages").insert({ session_id, sender_id: b.id, isi: "halo" });
    await a.db.from("blocks").insert({ blocker_id: a.id, blocked_id: b.id });
    const { data } = await a.db.from("messages").select("isi,sender_id").eq("session_id", session_id!);
    expect(data!.filter((m) => m.sender_id === b.id)).toHaveLength(0);
  });
});

describe("Seed and demo visibility (Q3)", () => {
  it("real users never see seed users; demo users only see seed users", async () => {
    const real = await makeUser();
    const seed = await makeUser({ seed: true });
    const demo = await makeUser({ demo: true });
    const otherReal = await makeUser();
    await makePlan(real, { mulai: at(9), selesai: at(12) });
    await makePlan(demo, { mulai: at(9), selesai: at(12) });
    const seedPlan = await makePlan(seed, { mulai: at(9), selesai: at(12) });
    const realPlan = await makePlan(otherReal, { mulai: at(9), selesai: at(12) });

    const realDeck = (await deck(real)).map((c) => c.target_plan_id);
    expect(realDeck).toContain(realPlan);
    expect(realDeck).not.toContain(seedPlan);

    const demoDeck = (await deck(demo)).map((c) => c.target_plan_id);
    expect(demoDeck).toContain(seedPlan);
    expect(demoDeck).not.toContain(realPlan);
  });
});

describe("Undo (Q7)", () => {
  it("undoes a skip and an unanswered Ajakan, but not a match", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const pa = await makePlan(a, { mulai: at(9), selesai: at(12) });
    const pb = await makePlan(b, { mulai: at(9), selesai: at(12) });

    await swipe(a, pa, "kiri", { plan: pb });
    expect((await a.db.rpc("undo_swipe", {})).data.result).toBe("dibatalkan");
    expect((await deck(a)).map((c) => c.target_plan_id)).toContain(pb);

    await swipe(b, pb, "kanan", { plan: pa });
    expect((await b.db.rpc("undo_swipe", {})).data.result).toBe("dibatalkan");

    await swipe(b, pb, "kanan", { plan: pa });
    await swipe(a, pa, "kanan", { plan: pb }); // match
    expect((await a.db.rpc("undo_swipe", {})).data.result).toBe("terkunci");
  });
});

describe("Editing and leaving (Q6)", () => {
  it("changing a Rencana's time cancels its pending Ajakan", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const pa = await makePlan(a, { mulai: at(9), selesai: at(12) });
    const pb = await makePlan(b, { mulai: at(9), selesai: at(13) });
    await swipe(a, pa, "kanan", { plan: pb });
    await a.db.from("plans").update({ mulai: at(10), selesai: at(13) }).eq("id", pa);
    expect((await swipe(b, pb, "kanan", { plan: pa })).result).toBe("ajakan");
  });

  it("a matched Rencana cannot be edited", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const pa = await makePlan(a, { mulai: at(9), selesai: at(12) });
    const pb = await makePlan(b, { mulai: at(9), selesai: at(12) });
    await swipe(a, pa, "kanan", { plan: pb });
    await swipe(b, pb, "kanan", { plan: pa });
    await a.db.from("plans").update({ mulai: at(10) }).eq("id", pa);
    const { data } = await admin().from("plans").select("mulai").eq("id", pa).single();
    expect(new Date(data!.mulai).toISOString()).toBe(at(9));
  });

  it("a 1-on-1 Sesi is cancelled when one member leaves", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const pa = await makePlan(a, { mulai: at(9), selesai: at(12) });
    const pb = await makePlan(b, { mulai: at(9), selesai: at(12) });
    await swipe(a, pa, "kanan", { plan: pb });
    const { session_id } = await swipe(b, pb, "kanan", { plan: pa });
    expect((await a.db.rpc("leave_session", { p_session: session_id })).data.result).toBe("batal");
    const { data: s } = await admin().from("sessions").select("status").eq("id", session_id!).single();
    expect(s!.status).toBe("batal");
  });

  it("when the host leaves a group, the earliest member becomes host", async () => {
    const host = await makeUser();
    const partner = await makeUser();
    const sid = await openGroupSession(host, partner, at(9), at(12));
    const u = await makeUser();
    await swipe(u, await makePlan(u, { mulai: at(9), selesai: at(12) }), "kanan", { session: sid });
    expect((await host.db.rpc("leave_session", { p_session: sid })).data.result).toBe("keluar");
    const { data } = await admin().from("session_members").select("profile_id").eq("session_id", sid).eq("peran", "host").single();
    expect(data!.profile_id).toBe(partner.id);
  });
});

describe("R6: kudos after the Sesi, once per pair, within 7 days", () => {
  async function pastSession(endedHoursAgo: number) {
    const a = await makeUser();
    const b = await makeUser();
    const db = admin();
    const selesai = new Date(Date.now() - endedHoursAgo * 3600_000);
    const mulai = new Date(selesai.getTime() - 2 * 3600_000);
    const { data: s } = await db
      .from("sessions")
      .insert({ course_id: await course("KALK1"), mulai: mulai.toISOString(), selesai: selesai.toISOString(), mode: "offline" })
      .select("id")
      .single();
    const { error } = await db.from("session_members").insert([
      { session_id: s!.id, profile_id: a.id, peran: "host" },
      { session_id: s!.id, profile_id: b.id, peran: "anggota" },
    ]);
    if (error) throw error;
    return { a, b, sid: s!.id as string };
  }

  it("accepts one kudos per pair and rejects a duplicate", async () => {
    const { a, b, sid } = await pastSession(1);
    expect((await a.db.rpc("give_kudos", { p_session: sid, p_untuk: b.id, p_stiker: "tepat_waktu" })).error).toBeNull();
    expect((await a.db.rpc("give_kudos", { p_session: sid, p_untuk: b.id, p_stiker: "bawa_snack" })).error).not.toBeNull();
  });

  it("rejects kudos before the Sesi ends", async () => {
    const { a, b, sid } = await pastSession(-2); // ends 2 hours from now
    expect((await a.db.rpc("give_kudos", { p_session: sid, p_untuk: b.id, p_stiker: "tepat_waktu" })).error).not.toBeNull();
  });

  it("rejects kudos more than 7 days after", async () => {
    const { a, b, sid } = await pastSession(24 * 8);
    expect((await a.db.rpc("give_kudos", { p_session: sid, p_untuk: b.id, p_stiker: "tepat_waktu" })).error).not.toBeNull();
  });
});

describe("RLS: chat is private to members", () => {
  it("an outsider cannot read or post in a Sesi chat", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const outsider = await makeUser();
    const pa = await makePlan(a, { mulai: at(9), selesai: at(12) });
    const pb = await makePlan(b, { mulai: at(9), selesai: at(12) });
    await swipe(a, pa, "kanan", { plan: pb });
    const { session_id } = await swipe(b, pb, "kanan", { plan: pa });
    const { data } = await outsider.db.from("messages").select("*").eq("session_id", session_id!);
    expect(data).toHaveLength(0);
    const { error } = await outsider.db.from("messages").insert({ session_id, sender_id: outsider.id, isi: "nyusup" });
    expect(error).not.toBeNull();
  });
});
