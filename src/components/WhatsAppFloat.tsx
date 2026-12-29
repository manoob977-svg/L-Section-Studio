"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const WHATSAPP_GROUP_URL =
  "https://chat.whatsapp.com/KVEjQGGxHRKLtgzo0Wt17y";

export function WhatsAppFloat() {
  const pathname = usePathname();
  const buttonRef = useRef<HTMLAnchorElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const dragMeta = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origLeft: 0,
    origTop: 0,
  });

  // Always reset to bottom-right corner on initial load / refresh and keep inside viewport on resize
  useEffect(() => {
    setPos(null);
    const handleResize = () => {
      setPos((prev) => {
        if (!prev) return null;
        const size = 56;
        const maxLeft = Math.max(8, window.innerWidth - size - 8);
        const maxTop = Math.max(8, window.innerHeight - size - 8);
        return {
          left: Math.min(Math.max(8, prev.left), maxLeft),
          top: Math.min(Math.max(8, prev.top), maxTop),
        };
      });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const el = buttonRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();

    el.setPointerCapture(e.pointerId);
    dragMeta.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origLeft: rect.left,
      origTop: rect.top,
    };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (!dragMeta.current.active) return;
    const dx = e.clientX - dragMeta.current.startX;
    const dy = e.clientY - dragMeta.current.startY;
    if (!dragMeta.current.moved && Math.hypot(dx, dy) > 6) {
      dragMeta.current.moved = true;
    }
    if (!dragMeta.current.moved) return;

    const el = buttonRef.current;
    const w = el?.offsetWidth || 56;
    const h = el?.offsetHeight || 56;
    const maxLeft = Math.max(8, window.innerWidth - w - 8);
    const maxTop = Math.max(8, window.innerHeight - h - 8);

    const nextLeft = Math.min(
      Math.max(8, dragMeta.current.origLeft + dx),
      maxLeft
    );
    const nextTop = Math.min(
      Math.max(8, dragMeta.current.origTop + dy),
      maxTop
    );
    setPos({ left: nextLeft, top: nextTop });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (!dragMeta.current.active) return;
    const el = buttonRef.current;
    if (el && el.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
    dragMeta.current.active = false;
    setDragging(false);
  };

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (dragMeta.current.moved) {
      e.preventDefault();
      dragMeta.current.moved = false;
    }
  };

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <a
      ref={buttonRef}
      href={WHATSAPP_GROUP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Join WhatsApp Group for Queries (Drag to move)"
      title="Join WhatsApp Group for Queries (Drag anywhere to move)"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={handleClick}
      onDragStart={(e) => e.preventDefault()}
      style={
        pos
          ? { left: `${pos.left}px`, top: `${pos.top}px` }
          : { right: "20px", bottom: "20px" }
      }
      className={`no-print group fixed z-50 flex h-14 w-14 touch-none select-none items-center justify-center rounded-full transition-transform hover:scale-105 ${
        dragging ? "cursor-grabbing scale-105" : "cursor-grab whatsapp-float-anim"
      }`}
    >
      <span className="pointer-events-none absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
        <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
      </span>

      <img
        src="/whatsapp-logo.webp"
        alt="WhatsApp Group for Queries"
        width={56}
        height={56}
        draggable={false}
        className="pointer-events-none h-14 w-14 object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.28)]"
      />
    </a>
  );
}
