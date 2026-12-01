import { redirect } from "next/navigation";

import { getCurrentUser, isAdmin } from "@/lib/auth/access";
import MarketingAdminDashboard from "@/components/Marketing/MarketingAdminDashboard";

export default async function Page() {
  const user = await getCurrentUser();

  if (!user) redirect("/Login?next=/profile/marketing");
  if (!isAdmin(user)) redirect("/profile");

  return <MarketingAdminDashboard />;
}
