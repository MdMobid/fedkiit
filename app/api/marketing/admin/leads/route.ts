import { handle, json } from "@/lib/api/express";
import { requireMarketingAdmin } from "@/lib/auth/marketing";
import {
  getAdminMarketingLeadsAndAnalytics,
  resolveRequestOrigin,
} from "@/lib/services/marketing";

/**
 * GET /api/marketing/admin/leads
 * Admin only: returns centralized marketing leads grouped by marketing member,
 * along with overall, member-wise, and event-wise analytics.
 */
export async function GET(request: Request) {
  return handle(async () => {
    await requireMarketingAdmin();

    const url = new URL(request.url);
    const sp = url.searchParams;
    const rawSort = sp.get("groupSort");
    const groupSort =
      rawSort === "leads" || rawSort === "converted" || rawSort === "rate"
        ? rawSort
        : "name";

    const result = await getAdminMarketingLeadsAndAnalytics({
      search: sp.get("search") ?? undefined,
      memberId: sp.get("memberId") ?? undefined,
      campaignId: sp.get("campaignId") ?? undefined,
      conversionStatus: sp.get("conversionStatus") ?? undefined,
      followUpStatus: sp.get("followUpStatus") ?? undefined,
      dateFrom: sp.get("dateFrom") ?? undefined,
      dateTo: sp.get("dateTo") ?? undefined,
      groupSort,
      originOverride: resolveRequestOrigin(request),
    });

    return json({
      success: true,
      data: result,
    });
  });
}
