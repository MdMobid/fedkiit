import { z } from "zod";

import { body, expressError, handle, json } from "@/lib/api/express";
import { requireMarketingAdmin } from "@/lib/auth/marketing";
import {
  getOrCreateMarketingConfig,
  updateMarketingConfig,
} from "@/lib/services/marketing";

const customFieldSchema = z.object({
  id: z.string().max(40),
  label: z.string().min(1).max(120),
  type: z.enum(["text", "textarea", "number", "select", "checkbox"]),
  placeholder: z.string().max(120).optional(),
  required: z.boolean(),
  options: z.array(z.string().max(80)).max(30).optional(),
});

const nativeFormConfigSchema = z.object({
  title: z.string().min(1).max(120),
  description: z.string().max(400),
  submitLabel: z.string().min(1).max(60),
  showEventPicker: z.boolean(),
  showCollege: z.boolean(),
  showRollNumber: z.boolean(),
  showYear: z.boolean(),
  customFields: z.array(customFieldSchema).max(25),
});

const updateConfigSchema = z.object({
  mode: z.enum(["NATIVE", "CAPTURE_AND_REDIRECT", "GOOGLE_FORM"]).optional(),
  googleFormUrl: z.string().max(1000).optional(),
  googleFormRefEntryId: z.string().max(60).optional(),
  activeCampaignId: z.string().max(40).nullable().optional(),
  nativeFormConfig: nativeFormConfigSchema.optional(),
  rotateWebhookSecret: z.boolean().optional(),
});

/**
 * GET /api/marketing/admin/config
 * Admin only: returns dynamic Google Form / lead capture settings & webhook secret.
 */
export async function GET() {
  return handle(async () => {
    await requireMarketingAdmin();
    const config = await getOrCreateMarketingConfig();
    return json({ success: true, data: config });
  });
}

/**
 * PATCH /api/marketing/admin/config
 * Admin only: updates Google Form URL, pre-fill entry ID, active event campaign,
 * mode toggle (NATIVE vs GOOGLE_FORM), or rotates the webhook secret — all
 * dynamically from the Admin Panel without touching code.
 */
export async function PATCH(request: Request) {
  return handle(async () => {
    const admin = await requireMarketingAdmin();
    const raw = await body(request);
    const parsed = updateConfigSchema.safeParse(raw);
    if (!parsed.success) {
      return expressError(400, parsed.error.issues[0]?.message ?? "Invalid settings");
    }

    const updated = await updateMarketingConfig({
      adminId: admin.id,
      ...parsed.data,
    });

    return json({
      success: true,
      message: parsed.data.rotateWebhookSecret
        ? "Webhook secret rotated. Update the secret in your Google Apps Script."
        : "Marketing form settings saved successfully.",
      data: updated,
    });
  });
}
