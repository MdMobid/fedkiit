import { NextResponse } from "next/server";
import * as XLSX from "xlsx";

import { handle } from "@/lib/api/express";
import { requireMarketingAdmin } from "@/lib/auth/marketing";
import { getAdminMarketingLeadsAndAnalytics } from "@/lib/services/marketing";

/**
 * GET /api/marketing/admin/leads/export
 * Admin only: exports filtered marketing leads as an Excel (.xlsx) workbook
 * organized and grouped by Marketing Member, plus a Member Analytics summary sheet.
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

    const { groups, analytics } = await getAdminMarketingLeadsAndAnalytics({
      search: sp.get("search") ?? undefined,
      memberId: sp.get("memberId") ?? undefined,
      campaignId: sp.get("campaignId") ?? undefined,
      conversionStatus: sp.get("conversionStatus") ?? undefined,
      followUpStatus: sp.get("followUpStatus") ?? undefined,
      dateFrom: sp.get("dateFrom") ?? undefined,
      dateTo: sp.get("dateTo") ?? undefined,
      groupSort,
      originOverride: url.origin,
    });

    const customKeys = new Set<string>();
    for (const group of groups) {
      for (const lead of group.leads) {
        for (const key of Object.keys(lead.customAnswers ?? {})) {
          customKeys.add(key);
        }
      }
    }
    const orderedCustomKeys = Array.from(customKeys);

    const leadRows: Array<Record<string, string | number>> = [];
    for (const group of groups) {
      for (const lead of group.leads) {
        const customCols: Record<string, string> = {};
        for (const key of orderedCustomKeys) {
          customCols[key] = lead.customAnswers?.[key] ?? "";
        }
        leadRows.push({
          "Marketing Member": group.memberName,
          "Marketing Member ID": group.marketingUserId,
          "Referral Code": group.referralCode,
          "Lead Name": lead.name,
          Email: lead.email,
          Phone: lead.phone,
          College: lead.college ?? "",
          "Roll Number": lead.rollNumber ?? "",
          Year: lead.year ?? "",
          ...customCols,
          "Event / Campaign":
            lead.matchedEventName || lead.campaignName || "General",
          "Conversion Status": lead.conversionStatus,
          "Matched Registration ID": lead.registrationId ?? "",
          "Registration / Converted Date": lead.convertedAt
            ? new Date(lead.convertedAt).toLocaleString("en-IN")
            : "",
          "Follow-up Status": lead.followUpStatus,
          "Follow-up Notes": lead.followUpNotes ?? "",
          "Last Followed Up": lead.lastFollowedUpAt
            ? new Date(lead.lastFollowedUpAt).toLocaleString("en-IN")
            : "",
          "Lead Created Date": new Date(lead.createdAt).toLocaleString("en-IN"),
        });
      }
    }

    const summaryRows = analytics.memberPerformance.map((m) => ({
      "Marketing Member": m.name,
      Email: m.email,
      Role: m.access,
      "Referral Code": m.referralCode,
      Status: m.isActive ? "Active" : "Revoked",
      "Total Leads": m.totalLeads,
      "Converted Leads": m.convertedLeads,
      "Pending Leads": m.pendingLeads,
      "Review Required": m.reviewLeads,
      "Conversion Rate (%)": m.conversionRate,
    }));

    const workbook = XLSX.utils.book_new();
    const leadsSheet = XLSX.utils.json_to_sheet(
      leadRows.length > 0
        ? leadRows
        : [{ Message: "No marketing leads match the current filters" }],
    );
    const summarySheet = XLSX.utils.json_to_sheet(
      summaryRows.length > 0
        ? summaryRows
        : [{ Message: "No marketing members assigned yet" }],
    );

    XLSX.utils.book_append_sheet(workbook, leadsSheet, "Leads By Member");
    XLSX.utils.book_append_sheet(workbook, summarySheet, "Member Analytics");

    const buffer = XLSX.write(workbook, {
      type: "buffer",
      bookType: "xlsx",
    }) as Buffer;

    const stamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="FED-KIIT-Marketing-Leads-${stamp}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  });
}
