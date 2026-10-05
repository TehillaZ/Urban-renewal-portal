// Registers an email that may log in (email OTP). Uses the secret key from .env.local.
//   npm run user:add -- <email> admin
//   npm run user:add -- <email> developer            (company: the first company in the database)
//   npm run user:add -- <email> resident <phone>     (sets the email on the resident with that phone)
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split(/\r?\n/)
    .filter((line) => /^[A-Z_]+=/.test(line))
    .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1).trim()]),
);

const [rawEmail, role, phone] = process.argv.slice(2);
const email = rawEmail?.trim().toLowerCase();
if (!email?.includes("@") || !["admin", "developer", "resident"].includes(role) || (role === "resident" && !phone)) {
  console.error("Usage: npm run user:add -- <email> <admin|developer|resident> [resident phone]");
  process.exit(1);
}

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (role === "resident") {
  const { data, error } = await supabase.from("residents").update({ email }).eq("phone", phone).select("name");
  if (error) fail(`Failed: ${error.message}`);
  if (!data.length) fail(`No resident with phone ${phone}`);
  console.log(`${email} can now log in as resident ${data[0].name}`);
} else {
  let companyId = null;
  if (role === "developer") {
    const { data: company } = await supabase.from("companies").select("id, name").order("created_at").limit(1).single();
    if (!company) fail("No company in the database — run npm run db:push:seed first");
    companyId = company.id;
    console.log(`Company: ${company.name}`);
  }
  const { error } = await supabase.from("staff").upsert({ email, role, company_id: companyId });
  if (error) fail(`Failed: ${error.message}`);
  console.log(`${email} can now log in as ${role}`);
}
