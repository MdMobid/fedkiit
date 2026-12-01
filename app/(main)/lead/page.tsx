"use client";

import { Suspense } from "react";

import MarketingLeadForm from "@/components/Marketing/MarketingLeadForm";
import { Loading } from "@/src/microInteraction";

export default function LeadPage() {
  return (
    <Suspense fallback={<Loading />}>
      <MarketingLeadForm />
    </Suspense>
  );
}
