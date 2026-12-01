import { z } from "zod";

import { body, expressError, handle, json } from "@/lib/api/express";
import {
  submitMarketingLead,
  verifyMarketingWebhookSecret,
} from "@/lib/services/marketing";

const webhookLeadSchema = z.object({
  referralCode: z.string().min(1, "referralCode is required").max(40),
  name: z.string().min(2, "name is required").max(120),
  email: z.string().email("valid email is required").max(160),
  phone: z.string().min(7, "valid phone is required").max(25),
  college: z.string().max(120).optional().nullable(),
  rollNumber: z.string().max(40).optional().nullable(),
  year: z.string().max(30).optional().nullable(),
  campaignId: z.string().max(40).optional().nullable(),
  campaignName: z.string().max(120).optional().nullable(),
});

/**
 * POST /api/marketing/webhook/google-form
 *
 * Called automatically by Google Apps Script whenever a lead submits the
 * configured Google Form. Authenticated via `x-marketing-webhook-secret`
 * (compared in constant time against the secret stored in MarketingConfig).
 *
 * Saves the lead into MongoDB (`marketing_leads`) grouped under the referring
 * marketing member, where it immediately appears in the Admin Spreadsheet and
 * automatically converts when the lead registers for a FED KIIT event.
 */
export async function POST(request: Request) {
  return handle(async () => {
    const secret =
      request.headers.get("x-marketing-webhook-secret") ??
      request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

    const authorized = await verifyMarketingWebhookSecret(secret);
    if (!authorized) {
      return expressError(401, "Invalid or missing marketing webhook secret");
    }

    const raw = await body(request);
    const parsed = webhookLeadSchema.safeParse(raw);
    if (!parsed.success) {
      return expressError(
        400,
        parsed.error.issues[0]?.message ?? "Invalid webhook payload",
      );
    }

    const result = await submitMarketingLead(parsed.data);

    return json(
      {
        success: true,
        message: result.deduplicated
          ? "Lead deduplicated and updated"
          : "Lead saved from Google Form",
        data: result,
      },
      result.deduplicated ? 200 : 201,
    );
  });
}
