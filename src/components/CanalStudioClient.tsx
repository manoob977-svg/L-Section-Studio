"use client";

import React, { Suspense } from "react";
import { CadDrawingStudio } from "@/components/CadDrawingStudio";
import { EngineeringShell } from "@/components/EngineeringShell";

export function CanalStudioClient({
  defaultMode = "new",
}: {
  defaultMode?: "new" | "revised";
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Canal Studio...</div>}>
      <EngineeringShell
        allowPublicView
        requirePaidPlan
        featureLabel="Canal L-Section CAD Studio"
      >
        <CadDrawingStudio domain="canal" defaultMode={defaultMode} />
      </EngineeringShell>
    </Suspense>
  );
}
