"use client";

import React, { Suspense } from "react";
import { EngineeringShell } from "@/components/EngineeringShell";
import { IntervalCalculatorWorkspace } from "@/components/IntervalCalculatorWorkspace";

export default function CalculatorPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Interval Calculator...</div>}>
      <EngineeringShell allowPublicView>
        <IntervalCalculatorWorkspace />
      </EngineeringShell>
    </Suspense>
  );
}
