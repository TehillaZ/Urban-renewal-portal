// Applies supabase/migrations (+ seed with --seed) to the Supabase project in SUPABASE_DB_URL (.env.local).
// The connection string is passed straight to the CLI and never printed.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split(/\r?\n/)
    .filter((line) => /^[A-Z_]+=/.test(line))
    .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1).trim()]),
);

if (!env.SUPABASE_DB_URL) {
  console.error("SUPABASE_DB_URL is missing in .env.local (Supabase → Connect → Session pooler).");
  process.exit(1);
}

const args = ["supabase", "db", "push", "--db-url", env.SUPABASE_DB_URL, "--yes"];
if (process.argv.includes("--seed")) args.push("--include-seed");

const result = spawnSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
process.exit(result.status ?? 1);
