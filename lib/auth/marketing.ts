import "server-only";

import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/api/errors";
import { requireUser, isAdmin, type SafeUser } from "@/lib/auth/access";

/**
 * Roles that are NOT eligible to be assigned as active OC Marketing Members.
 * Plain participants, alumni, and ex-members are excluded; all active OC
 * roles (TECHNICAL, CREATIVE, MARKETING, OPERATIONS, PR_AND_FINANCE,
 * HUMAN_RESOURCE, SENIOR_EXECUTIVE_*, DEPUTY_DIRECTOR_*, DIRECTOR_*,
 * PRESIDENT, VICEPRESIDENT, ADMIN) are eligible.
 */
export const INELIGIBLE_OC_ROLES = new Set<string>([
  "USER",
  "ALUMNI",
  "EX_MEMBER",
]);

export function isEligibleOcMember(access: string): boolean {
  return Boolean(access) && !INELIGIBLE_OC_ROLES.has(access);
}

/**
 * Returns the active MarketingMember profile for a user, or null if they are
 * not assigned or have been revoked.
 */
export async function getActiveMarketingMember(userId: string) {
  return prisma.marketingMember.findFirst({
    where: { userId, isActive: true },
  });
}

export async function isActiveMarketingMember(userId: string): Promise<boolean> {
  const member = await getActiveMarketingMember(userId);
  return member !== null;
}

/** Asserts the caller is an Admin. */
export async function requireMarketingAdmin(): Promise<SafeUser> {
  const user = await requireUser();
  if (!isAdmin(user)) {
    throw new ApiError(403, "Admin access is required for marketing management");
  }
  return user;
}

/** Asserts the caller holds an active Marketing Member assignment. */
export async function requireActiveMarketingMember() {
  const user = await requireUser();
  const profile = await getActiveMarketingMember(user.id);
  if (!profile) {
    throw new ApiError(
      403,
      "Active marketing member access is required. Contact an admin if your role was revoked.",
    );
  }
  return { user, profile };
}
