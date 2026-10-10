import { DeveloperSettingsView } from "@/app/developer/settings/DeveloperSettingsView";
import { getCompanySettings } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function DeveloperSettingsPage() {
  const company = await getCompanySettings();
  return <DeveloperSettingsView key={company?.id ?? "none"} company={company} />;
}
