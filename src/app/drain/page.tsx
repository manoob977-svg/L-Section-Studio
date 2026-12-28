"use client";

import React, { Suspense } from "react";
import { CadDrawingStudio } from "@/components/CadDrawingStudio";
import { EngineeringShell } from "@/components/EngineeringShell";

export default function DrainPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Drain Studio...</div>}>
      <EngineeringShell allowPublicView requirePaidPlan featureLabel="Drain L-Section CAD Studio">
        <CadDrawingStudio domain="drain" />
      </EngineeringShell>
    </Suspense>
  );
}
