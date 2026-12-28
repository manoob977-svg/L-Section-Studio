"use client";

import React, { Suspense } from "react";
import { CadDrawingStudio } from "@/components/CadDrawingStudio";
import { EngineeringShell } from "@/components/EngineeringShell";

export default function CanalPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Canal Studio...</div>}>
      <EngineeringShell allowPublicView requirePaidPlan featureLabel="Canal L-Section CAD Studio">
        <CadDrawingStudio domain="canal" />
      </EngineeringShell>
    </Suspense>
  );
}
