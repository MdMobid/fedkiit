import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/access";
import { isActiveMarketingMember } from "@/lib/auth/marketing";
import MarketingMemberDashboard from "@/components/Marketing/MarketingMemberDashboard";

export default async function Page() {
  const user = await getCurrentUser();

  if (!user) redirect("/Login?next=/profile/my-marketing");

  const active = await isActiveMarketingMember(user.id);
  if (!active) redirect("/profile");

  return <MarketingMemberDashboard />;
}
