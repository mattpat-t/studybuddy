import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/** The demo journey a lecturer will take (PRD §11): landing → demo → match within 3 swipes → chat → seed reply. */

async function startDemo(page: Page) {
  await page.goto("/");
  // Wait for hydration: a click before React attaches its handlers does nothing.
  await page.waitForLoadState("networkidle");
  const demo = page.getByRole("button", { name: "Coba demo" }).first();
  await expect(async () => {
    await demo.click();
    await expect(page).toHaveURL(/\/cari$/, { timeout: 10_000 });
  }).toPass({ timeout: 40_000 });
  await expect(page.getByRole("heading", { name: "Cari temen nugas" })).toBeVisible();
}

async function axe(page: Page) {
  // Let entrance animations finish: half-faded text mid-animation reads as low contrast.
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  return results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s) · ${v.help}`);
}

test("demo: first match within 3 swipes, then chat with a scripted reply", async ({ page }) => {
  await startDemo(page);

  let matched = false;
  for (let i = 0; i < 3 && !matched; i++) {
    await page.getByRole("button", { name: "Ajak nugas" }).click();
    const dialog = page.getByRole("dialog");
    matched = await dialog.waitFor({ timeout: 4_000 }).then(() => true, () => false);
  }
  expect(matched, "akun demo harus match dalam ≤ 3 swipe").toBe(true);
  await expect(page.getByRole("heading", { name: /Kamu (match|gabung Sesi)!/ })).toBeVisible();

  // Undo is locked once a swipe became a match (Q7)
  await page.getByRole("button", { name: "Lanjut swipe" }).click();
  await expect(page.getByRole("button", { name: "Batalkan swipe terakhir" })).toBeDisabled();

  // Open the chat from the Sesi tab and wait for the seed member's scripted reply (Q16)
  await page.getByRole("navigation", { name: "Navigasi utama" }).getByRole("link", { name: /^Sesi/ }).click();
  await expect(page).toHaveURL(/\/sesi$/);
  await page.locator('a[href^="/sesi/"]').first().click();
  await expect(page.getByRole("region", { name: "Detail Sesi" })).toBeVisible();
  const chat = page.getByRole("list", { name: "Chat Sesi" });
  await expect(chat.locator("li").filter({ has: page.locator("img") }).first()).toBeVisible({ timeout: 15_000 });

  // Send a quick reply and see it appear as my bubble
  await page.getByRole("button", { name: "Otw! 🏃" }).click();
  await expect(chat.getByText("Otw! 🏃").last()).toBeVisible();
});

test("demo screens have no WCAG A/AA violations", async ({ page }) => {
  await page.goto("/");
  expect(await axe(page), "landing").toEqual([]);
  await startDemo(page);
  expect(await axe(page), "cari").toEqual([]);
  await page.goto("/sesi");
  expect(await axe(page), "sesi").toEqual([]);
  await page.goto("/profil");
  expect(await axe(page), "profil").toEqual([]);
  await page.goto("/rencana/baru");
  expect(await axe(page), "rencana").toEqual([]);
});

test("no horizontal scroll at 375px", async ({ page }) => {
  await page.goto("/");
  for (const path of ["/", "/masuk"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  }
  await startDemo(page);
  for (const path of ["/cari", "/sesi", "/profil", "/rencana/baru"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(375);
  }
});

test("Rencana form shows field errors and saves a valid Rencana", async ({ page }) => {
  await startDemo(page);
  await page.goto("/rencana/baru");
  await page.getByRole("button", { name: "Simpan Rencana" }).click();
  await expect(page.getByText("Pilih matkulnya dulu")).toBeVisible();
  await page.getByRole("group", { name: "Matkul" }).getByRole("button", { name: "PSD" }).click();
  await page.getByRole("button", { name: "Belajar umum", exact: true }).click();
  await page.getByRole("button", { name: "Simpan Rencana" }).click();
  await expect(page).toHaveURL(/\/cari$/);
});
