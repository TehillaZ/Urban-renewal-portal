import { InviteEnter } from "@/app/auth/invite/InviteEnter";
import { peekLoginLink } from "@/lib/auth/loginLinks";
import { supabaseAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type InvitePageProps = { searchParams: Promise<{ token?: string }> };

// A personal login link lands here. Opening the page doesn't use the link (WhatsApp and other apps open links to
// build a preview) — only the "enter" button does.
export default async function InvitePage({ searchParams }: InvitePageProps) {
  const { token = "" } = await searchParams;
  const email = token ? await peekLoginLink(token) : null;
  let name = "";
  if (email) {
    const { data } = await supabaseAdmin().from("residents").select("name").eq("email", email).maybeSingle();
    name = data?.name.split(" ")[0] ?? "";
  }
  return <InviteEnter token={token} valid={Boolean(email)} name={name} />;
}
