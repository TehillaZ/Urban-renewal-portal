import { EmailLogin } from "@/app/login/EmailLogin";
import { MockLogin } from "@/app/login/MockLogin";
import { dataSource } from "@/lib/data/source";

type LoginPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  if (dataSource !== "supabase") return <MockLogin />;

  // Set by /auth/confirm when the email link is expired, already used or for an unregistered email.
  const { error } = await searchParams;
  return <EmailLogin initialError={error === "link" ? "הקישור לא תקין או שפג תוקפו. בקשו קוד חדש." : ""} />;
}
