import { z } from "zod";

import { body, expressError, handle, json } from "@/lib/api/express";
import { requireMarketingAdmin } from "@/lib/auth/marketing";
import {
  assignMarketingRole,
  listEligibleOcMembers,
  listMarketingMembersWithStats,
  resolveRequestOrigin,
} from "@/lib/services/marketing";

const assignSchema = z.object({
  userId: z.string().min(1, "userId is required"),
});

/**
 * GET /api/marketing/admin/members
 * Admin only: returns all eligible OC members + all assigned/revoked marketing
 * members with per-member lead & conversion stats.
 */
export async function GET(request: Request) {
  return handle(async () => {
    await requireMarketingAdmin();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? undefined;
    const origin = resolveRequestOrigin(request);

    const [eligibleMembers, marketingMembers] = await Promise.all([
      listEligibleOcMembers(search),
      listMarketingMembersWithStats(origin),
    ]);

    return json({
      success: true,
      data: {
        eligibleMembers,
        marketingMembers,
      },
    });
  });
}

/**
 * POST /api/marketing/admin/members
 * Admin only: dynamically assigns (or reactivates) the Marketing role for an
 * existing OC member and creates/preserves their unique referral code.
 */
export async function POST(request: Request) {
  return handle(async () => {
    const admin = await requireMarketingAdmin();
    const raw = await body(request);
    const parsed = assignSchema.safeParse(raw);
    if (!parsed.success) {
      return expressError(400, parsed.error.issues[0]?.message ?? "Invalid input");
    }

    const assigned = await assignMarketingRole({
      userId: parsed.data.userId,
      adminId: admin.id,
      originOverride: resolveRequestOrigin(request),
    });

    return json(
      {
        success: true,
        message: assigned.reactivated
          ? `Marketing role reactivated for ${assigned.name}`
          : `Marketing role assigned to ${assigned.name}`,
        data: assigned,
      },
      201,
    );
  });
}
