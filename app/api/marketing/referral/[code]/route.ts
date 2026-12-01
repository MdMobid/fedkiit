import { handle, json } from "@/lib/api/express";
import { enforceRateLimit, RATE_LIMITS } from "@/lib/api/rate-limit";
import { validateReferralCode } from "@/lib/services/marketing";

/**
 * GET /api/marketing/referral/[code]
 * Public (rate-limited): validates a referral code server-side without exposing
 * any sensitive personal info of the marketing member.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> },
) {
  return handle(async () => {
    const { code } = await context.params;
    await enforceRateLimit({
      ...RATE_LIMITS.marketingReferralLookup,
      subject: code.slice(0, 32),
    });

    const result = await validateReferralCode(code);
    if (!result.valid) {
      return json({ success: false, valid: false, message: result.reason }, 404);
    }

    return json({
      success: true,
      valid: true,
      data: {
        mode: result.mode,
        redirectUrl: result.redirectUrl,
        referralCode: result.referralCode,
        referredByFirstName: result.referredByFirstName,
        nativeFormConfig:
          "nativeFormConfig" in result ? result.nativeFormConfig : null,
        events: result.events,
      },
    });
  });
}
