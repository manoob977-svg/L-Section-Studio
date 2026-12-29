"use client";

import React, { Suspense } from "react";
import { CadDrawingStudio } from "@/components/CadDrawingStudio";
import { EngineeringShell } from "@/components/EngineeringShell";

export function DrainStudioClient({
  defaultMode = "new",
}: {
  defaultMode?: "new" | "revised";
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Drain Studio...</div>}>
      <EngineeringShell
        allowPublicView
        requirePaidPlan
        featureLabel="Drain L-Section CAD Studio"
      >
        <CadDrawingStudio domain="drain" defaultMode={defaultMode} />
      </EngineeringShell>
    </Suspense>
  );
}
