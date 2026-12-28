"use client";

import React, { Suspense } from "react";
import { DashboardConsoleView } from "@/components/DashboardConsoleView";
import { EngineeringShell } from "@/components/EngineeringShell";

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading dashboard...</div>}>
      <EngineeringShell allowPublicView>
        <DashboardConsoleView />
      </EngineeringShell>
    </Suspense>
  );
}
