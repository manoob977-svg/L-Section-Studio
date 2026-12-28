"use client";

import React from "react";
import { getThemeImageSrc } from "@/lib/storage";
import { useUiTheme } from "@/lib/use-ui-theme";
import { Breadcrumbs, type BreadcrumbItem } from "./Breadcrumbs";

interface PageHeaderBannerProps {
  badge?: string;
  title: string;
  subtitle: React.ReactNode;
  imageSrc: string;
  imageAlt: string;
  actions?: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
}

export function PageHeaderBanner({
  badge,
  title,
  subtitle,
  imageSrc,
  imageAlt,
  actions,
  breadcrumbs,
}: PageHeaderBannerProps) {
  const theme = useUiTheme();
  const resolvedSrc = getThemeImageSrc(imageSrc, theme);
  const isLight = theme === "light";

  return (
    <div className="no-print relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-sm">
      <div className="grid grid-cols-1 items-center gap-4 p-4 sm:p-5 md:grid-cols-12">
        <div className="md:col-span-8">
          {breadcrumbs && breadcrumbs.length > 0 && (
            <div className="mb-2">
              <Breadcrumbs items={breadcrumbs} />
            </div>
          )}
          {badge && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-primary)]/30 bg-[var(--brand-primary)]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[var(--brand-primary)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-primary)]" />
              {badge}
            </span>
          )}
          <h1 className="mt-2 text-lg font-extrabold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            {title}
          </h1>
          {typeof subtitle === "string" ? (
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
              {subtitle}
            </p>
          ) : (
            <div className="mt-2 max-w-3xl space-y-2 text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
              {subtitle}
            </div>
          )}
          {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
        </div>

        {/* Dedicated Digital Engineering Illustration (Switches Light vs Dark) */}
        <div className="md:col-span-4">
          <div
            className={`relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] shadow-inner ${
              isLight ? "bg-slate-50" : "bg-slate-950"
            }`}
          >
            <img
              src={resolvedSrc}
              alt={imageAlt}
              width={1344}
              height={756}
              decoding="async"
              className="h-full w-full object-cover"
            />
            {!isLight && badge && (
              <>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                <div className="pointer-events-none absolute bottom-2 left-2.5 rounded-md bg-slate-950/75 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-cyan-300 backdrop-blur-xs">
                  {badge}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
