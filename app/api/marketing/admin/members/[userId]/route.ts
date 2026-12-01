import { z } from "zod";

import { body, expressError, handle, json } from "@/lib/api/express";
import { requireMarketingAdmin } from "@/lib/auth/marketing";
import {
  assignMarketingRole,
  removeMarketingMember,
  resolveRequestOrigin,
  revokeMarketingRole,
} from "@/lib/services/marketing";

const patchSchema = z.object({
  action: z.enum(["assign", "revoke"]),
});

/**
 * PATCH /api/marketing/admin/members/[userId]
 * Admin only: dynamically revokes or reactivates a member's Marketing role.
 * Revoking preserves all historical leads and referral attribution.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ userId: string }> },
) {
  return handle(async () => {
    const admin = await requireMarketingAdmin();
    const { userId } = await context.params;
    const raw = await body(request);
    const parsed = patchSchema.safeParse(raw);
    if (!parsed.success) {
      return expressError(400, "action must be 'assign' or 'revoke'");
    }

    if (parsed.data.action === "revoke") {
      const revoked = await revokeMarketingRole({
        userId,
        adminId: admin.id,
      });
      return json({
        success: true,
        message: "Marketing role revoked. Historical leads have been preserved.",
        data: revoked,
      });
    }

    const assigned = await assignMarketingRole({
      userId,
      adminId: admin.id,
      originOverride: resolveRequestOrigin(request),
    });

    return json({
      success: true,
      message: "Marketing role reactivated.",
      data: assigned,
    });
  });
}

/**
 * DELETE /api/marketing/admin/members/[userId]
 * Admin only: removes a marketing member (deletes if 0 leads; revokes if
 * historical leads exist so attribution is never lost).
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ userId: string }> },
) {
  return handle(async () => {
    const admin = await requireMarketingAdmin();
    const { userId } = await context.params;

    const result = await removeMarketingMember({
      userId,
      adminId: admin.id,
    });

    return json({
      success: true,
      message: result.message,
      data: result,
    });
  });
}
