import { describe, expect, it } from "vitest";
import { durasiBareng, hariIniWib, jam, overlapMinutes, wibToDate } from "./time";
import { tiltFor } from "./sticker";

const t = (iso: string) => new Date(iso);

describe("overlapMinutes", () => {
  it("counts the shared window", () => {
    expect(overlapMinutes(t("2026-12-02T02:00Z"), t("2026-12-02T05:00Z"), t("2026-12-02T04:00Z"), t("2026-12-02T07:00Z"))).toBe(60);
  });
  it("is zero when windows only touch", () => {
    expect(overlapMinutes(t("2026-12-02T02:00Z"), t("2026-12-02T04:00Z"), t("2026-12-02T04:00Z"), t("2026-12-02T06:00Z"))).toBe(0);
  });
});

describe("WIB formatting", () => {
  it("shows WIB wall-clock time", () => {
    expect(jam("2026-12-02T06:00:00Z")).toBe("13.00");
  });
  it("round-trips a WIB date and time", () => {
    expect(wibToDate("2026-12-02", 13 * 60).toISOString()).toBe("2026-12-02T06:00:00.000Z");
  });
  it("knows the WIB date just after UTC midnight shift", () => {
    expect(hariIniWib(t("2026-12-01T18:30:00Z"))).toBe("2026-12-02");
  });
});

describe("durasiBareng", () => {
  it.each([
    [45, "bareng 45 menit"],
    [60, "bareng 1 jam"],
    [90, "bareng 1,5 jam"],
    [180, "bareng 3 jam"],
  ])("%i menit -> %s", (m, s) => expect(durasiBareng(m)).toBe(s));
});

describe("tiltFor", () => {
  it("is stable and within ±3°", () => {
    for (const id of ["a", "b4c1", "0f9e-11", "zzz"]) {
      expect(tiltFor(id)).toBe(tiltFor(id));
      expect(Math.abs(tiltFor(id))).toBeLessThanOrEqual(3);
    }
  });
});
