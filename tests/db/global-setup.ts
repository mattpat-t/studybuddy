import { execSync } from "node:child_process";

// Reads the local Supabase stack's URL and keys so tests can talk to it.
// Requires `npx supabase start` to be running.
export default function setup() {
  let raw: string;
  try {
    raw = execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    throw new Error("Supabase lokal belum jalan. Jalankan `npx supabase start` dulu.");
  }
  const status = JSON.parse(raw.slice(raw.indexOf("{")));
  process.env.SUPABASE_URL = status.API_URL;
  process.env.SUPABASE_ANON_KEY = status.ANON_KEY ?? status.PUBLISHABLE_KEY;
  process.env.SUPABASE_SERVICE_ROLE_KEY = status.SERVICE_ROLE_KEY ?? status.SECRET_KEY;
}
