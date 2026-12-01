import { handle, json } from "@/lib/api/express";
import { requireActiveMarketingMember } from "@/lib/auth/marketing";
import {
  getMemberMarketingDashboard,
  resolveRequestOrigin,
} from "@/lib/services/marketing";

/**
 * GET /api/marketing/my-dashboard
 * Active Marketing Member only: returns their unique QR code, referral link,
 * personal stats, and ONLY their own attributed leads.
 * Revoked or unassigned members receive 403.
 */
export async function GET(request: Request) {
  return handle(async () => {
    const { user, profile } = await requireActiveMarketingMember();

    const data = await getMemberMarketingDashboard({
      marketingMemberId: profile.id,
      userId: user.id,
      originOverride: resolveRequestOrigin(request),
    });

    return json({ success: true, data });
  });
}
