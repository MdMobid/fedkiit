import { handle, json } from "@/lib/api/express";
import { getCurrentUser, isAdmin } from "@/lib/auth/access";
import { getActiveMarketingMember } from "@/lib/auth/marketing";

/**
 * GET /api/marketing/status
 *
 * Returns the signed-in user's dynamic marketing permissions so the sidebar
 * and dashboards stay in sync without requiring a logout/re-login.
 */
export async function GET() {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) {
      return json({
        success: true,
        data: {
          isAdmin: false,
          isMarketingMember: false,
          referralCode: null,
        },
      });
    }

    const activeProfile = await getActiveMarketingMember(user.id);

    return json({
      success: true,
      data: {
        isAdmin: isAdmin(user),
        isMarketingMember: Boolean(activeProfile),
        referralCode: activeProfile?.referralCode ?? null,
      },
    });
  });
}
