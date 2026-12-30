"use client";

import Link from "next/link";
import React, { Suspense } from "react";
import { CheckCircle2 } from "lucide-react";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EngineeringShell, useAccessStatus } from "@/components/EngineeringShell";
import { SiteFooter } from "@/components/SiteFooter";
import { SubscriptionPaywall } from "@/components/SubscriptionPaywall";
import { formatRemainingTime } from "@/lib/plans";

function PricingContent() {
  const { accessStatus, refreshAccessStatus } = useAccessStatus();

  return (
    <div className="space-y-4">
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Pricing & Packages", href: "/pricing" },
          ]}
        />
      </div>

      {!accessStatus.authenticated && (
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-500/40 bg-sky-500/10 px-4 py-3 text-xs text-[var(--text-primary)]">
            <span>
              <strong>Previewing Packages:</strong> Sign in with Gmail or Email to submit your Raast / JazzCash Transaction ID and activate timed access.
            </span>
            <Link
              href="/login"
              className="rounded-xl bg-[var(--brand-primary)] px-3.5 py-1.5 font-bold text-white hover:bg-[var(--brand-hover)]"
            >
              Sign In to Activate →
            </Link>
          </div>
        </div>
      )}

      {accessStatus.subscription && (
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/40 bg-[var(--ok-bg)] px-4 py-3 text-xs text-[var(--ok-fg)]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              <span>
                <strong>Current Active Package:</strong>{" "}
                {accessStatus.subscription.plan_name} •{" "}
                <strong>
                  {formatRemainingTime(
                    accessStatus.subscription.expires_at,
                    accessStatus.serverNow
                  )}
                </strong>{" "}
                (Buying another plan below will extend your expiry time!)
              </span>
            </div>
          </div>
        </div>
      )}

      <SubscriptionPaywall
        accessStatus={accessStatus}
        onRefreshStatus={refreshAccessStatus}
        featureLabel="All L-Section Engineering Tools"
      />

      <div className="mx-auto max-w-6xl space-y-4 px-4 pb-6 sm:px-6">
        <SiteFooter />
        <AdSlot slotId="bottom_banner" />
      </div>
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Plans...</div>}>
      <EngineeringShell allowPublicView>
        <PricingContent />
      </EngineeringShell>
    </Suspense>
  );
}
