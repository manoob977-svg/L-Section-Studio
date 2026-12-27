"use client";

import React, { useEffect, useState } from "react";
import { ADSTERRA_SLOTS, type AdSlotId } from "@/lib/ads-config";

interface AdSlotProps {
  slotId: AdSlotId;
  className?: string;
}

function buildSandboxedAdDoc(htmlSnippet: string): string {
  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        overflow: hidden;
        background: transparent;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
      }
    </style>
  </head>
  <body>${htmlSnippet}</body>
</html>`;
}

export function AdSlot({ slotId, className = "" }: AdSlotProps) {
  const slot = ADSTERRA_SLOTS[slotId];
  const [mounted, setMounted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const activeSize = isDesktop ? slot.desktopSize : slot.mobileSize;
  const activeHtml = isDesktop ? slot.desktopHtml : slot.mobileHtml;

  return (
    <aside
      aria-label={slot.label}
      className={`no-print mx-auto flex w-full max-w-full flex-col items-center justify-center py-1 ${className}`}
    >
      <div
        style={{
          width: "100%",
          maxWidth: `${activeSize.width}px`,
          minHeight: `${activeSize.height}px`,
        }}
        className="flex items-center justify-center overflow-hidden rounded-xl border border-[var(--border-hairline)]/70 bg-[var(--bg-subtle)]/60"
      >
        {mounted && activeHtml ? (
          <iframe
            key={`${slotId}-${isDesktop ? "desktop" : "mobile"}`}
            title={`${slot.label} (${activeSize.name})`}
            srcDoc={buildSandboxedAdDoc(activeHtml)}
            width={activeSize.width}
            height={activeSize.height}
            scrolling="no"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
            className="block max-w-full border-0"
          />
        ) : (
          <div className="flex flex-col items-center justify-center px-3 py-1 text-center">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
              Advertisement • {activeSize.name}
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
