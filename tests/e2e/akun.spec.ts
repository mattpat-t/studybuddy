import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

/**
 * Email + password accounts (local stack only: these create real accounts, so don't point them at production).
 * Covers: sign-up → onboarding with angkatan → Rencana → deck, field errors, wrong password,
 * Edit profil showing on the other person's card, and two real accounts matching.
 */

const PASSWORD = "password-e2e-123";
const unique = (p: string) => `${p}${randomUUID().slice(0, 6)}`;

async function ready(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

async function signUp(page: Page, nama: string) {
  const email = `${nama.toLowerCase()}@e2e.test`;
  await ready(page, "/daftar");
  await page.getByLabel("Nama panggilan").fill(nama);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page).toHaveURL(/\/onboarding$/, { timeout: 20_000 });
  return email;
}

/** Onboarding: Kalkulus 1 + angkatan, one sticker, then a Rencana on the last date chip (13 days ahead, 13.00–16.00). */
async function onboard(page: Page) {
  await page.getByRole("group", { name: "Matkul yang diambil" }).getByRole("button", { name: "Kalkulus 1" }).click();
  const next = page.getByRole("button", { name: "Lanjut" });
  await expect(next).toBeDisabled(); // angkatan is required (Q6)
  await page.getByRole("group", { name: "Angkatan" }).getByRole("button", { name: "2026" }).click();
  await next.click();
  await page.getByRole("group", { name: "Stiker gaya belajar" }).getByRole("button", { name: "Pomodoro" }).click();
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page.getByRole("button", { name: "Belajar umum", exact: true }).click();
  await page.getByRole("group", { name: "Tanggal" }).getByRole("button").last().click();
  await page.getByRole("button", { name: "Selesai, cari temen!" }).click();
  await expect(page).toHaveURL(/\/cari$/, { timeout: 20_000 });
}

/** Skip cards until the top one belongs to `nama`, so the test doesn't depend on deck order. */
async function bringToTop(page: Page, nama: string) {
  const top = page.locator('[aria-roledescription="tumpukan kartu"] [role="group"]:not([aria-hidden="true"])').first();
  for (let i = 0; i < 40; i++) {
    await expect(top).toBeVisible();
    if ((await top.getAttribute("aria-label"))?.includes(nama)) return top;
    await page.getByRole("button", { name: "Lewati" }).click();
    await page.waitForTimeout(350);
  }
  throw new Error(`Kartu ${nama} tidak ketemu di deck`);
}

test("sign-up shows field errors, then creates an account that goes through onboarding to the deck", async ({ page }) => {
  await ready(page, "/daftar");
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page.getByText("Isi nama panggilanmu dulu")).toBeVisible();
  await expect(page.getByText("Format email belum benar")).toBeVisible();
  await expect(page.getByText("Password minimal 8 karakter")).toBeVisible();

  await signUp(page, unique("Daftar"));
  await onboard(page);
  await expect(page.getByRole("heading", { name: "Cari temen nugas" })).toBeVisible();

  await page.goto("/profil");
  await expect(page.getByText("Angkatan 2026")).toBeVisible();
});

test("the same email can't sign up twice, and a wrong password is refused", async ({ browser }) => {
  const first = await browser.newPage();
  const nama = unique("Ganda");
  const email = await signUp(first, nama);
  await first.close();

  const page = await browser.newPage();
  await ready(page, "/daftar");
  await page.getByLabel("Nama panggilan").fill("Orang Lain");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page.getByText("Email ini sudah terdaftar")).toBeVisible();

  await ready(page, "/masuk");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("password-salah-999");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.getByText("Email atau password salah")).toBeVisible();

  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/(onboarding|cari)$/, { timeout: 20_000 });
});

test("Google sign-in is hidden and Coba demo is still offered", async ({ page }) => {
  for (const path of ["/", "/masuk", "/daftar"]) {
    await ready(page, path);
    await expect(page.getByText(/google/i)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Coba demo" }).first()).toBeVisible();
  }
});

test("two real accounts match each other, and an edited bio shows on the card", async ({ browser }) => {
  const a = await browser.newPage();
  const b = await browser.newPage();
  const namaA = unique("Asli A");
  const namaB = unique("Asli B");
  const bio = `Bio unik ${randomUUID().slice(0, 4)}`;

  await signUp(a, namaA.replace(" ", ""));
  await onboard(a);
  await signUp(b, namaB.replace(" ", ""));
  await onboard(b);

  // B edits their profile; A should see the new bio on B's card
  await ready(b, "/profil/edit");
  await b.getByLabel("Bio").fill(bio);
  await b.getByRole("button", { name: "Acak avatar" }).click();
  await b.getByRole("button", { name: "Simpan profil" }).click();
  await expect(b).toHaveURL(/\/profil$/);
  await expect(b.getByText(`“${bio}”`)).toBeVisible(); // the Profil page quotes the bio

  await ready(a, "/cari");
  const cardB = await bringToTop(a, namaB.replace(" ", ""));
  await expect(cardB.getByText(bio)).toBeVisible();
  await a.getByRole("button", { name: "Ajak nugas" }).click();
  await expect(a.getByText(/Ajakan terkirim/)).toBeVisible();

  await ready(b, "/cari");
  await bringToTop(b, namaA.replace(" ", ""));
  await b.getByRole("button", { name: "Ajak nugas" }).click();
  await expect(b.getByRole("heading", { name: "Kamu match!" })).toBeVisible();
});

test("someone already in the demo can still open Daftar and sign up for a real account", async ({ page }) => {
  await ready(page, "/");
  await page.getByRole("button", { name: "Coba demo" }).first().click();
  await expect(page).toHaveURL(/\/cari$/, { timeout: 20_000 });

  // Daftar / Masuk used to bounce a demo account straight back to the demo deck
  await ready(page, "/");
  await page.getByRole("link", { name: "Daftar / Masuk" }).click();
  await expect(page).toHaveURL(/\/daftar$/);
  await expect(page.getByText("Kamu sedang pakai akun demo.")).toBeVisible();
  await ready(page, "/masuk");
  await expect(page.getByText("Kamu sedang pakai akun demo.")).toBeVisible();

  const nama = unique("DariDemo");
  await ready(page, "/daftar");
  await page.getByLabel("Nama panggilan").fill(nama);
  await page.getByLabel("Email").fill(`${nama.toLowerCase()}@e2e.test`);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page).toHaveURL(/\/onboarding$/, { timeout: 20_000 });
  await onboard(page);
  await page.goto("/profil");
  await expect(page.getByRole("heading", { name: nama })).toBeVisible();
  await expect(page.getByText("Akun demo · hilang dalam 24 jam")).toHaveCount(0);
});
