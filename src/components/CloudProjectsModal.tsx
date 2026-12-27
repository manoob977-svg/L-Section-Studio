"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FolderOpen, Loader2, Trash2, X } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type { ProjectCategory, UnifiedSavedProject } from "@/types/l-section";

interface CloudProjectsModalProps {
  open: boolean;
  onClose: () => void;
  filterCategory?: ProjectCategory | "all";
  onLoadProject: (project: UnifiedSavedProject) => void;
}

export function CloudProjectsModal({
  open,
  onClose,
  filterCategory = "all",
  onLoadProject,
}: CloudProjectsModalProps) {
  const configured = isSupabaseConfigured();
  const [projects, setProjects] = useState<UnifiedSavedProject[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/projects");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load cloud projects.");
      const list = (data.projects ?? []) as UnifiedSavedProject[];
      setProjects(
        filterCategory === "all"
          ? list
          : list.filter((p) => p.category === filterCategory)
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load cloud projects."
      );
    } finally {
      setLoading(false);
    }
  }, [filterCategory]);

  useEffect(() => {
    if (open && configured) {
      fetchProjects();
    }
  }, [open, configured, fetchProjects]);

  if (!open) return null;

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/projects?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.id !== id));
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between rounded-t-2xl border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Supabase Cloud Projects
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Load or manage your saved Canal, Drain, and Interval L-Section projects.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          {!configured ? (
            <div className="rounded-xl border border-amber-500/30 bg-[var(--warn-bg)] p-4 text-xs text-[var(--warn-fg)]">
              <p className="font-bold">Supabase Environment Variables Not Configured</p>
              <p className="mt-1">
                Configure <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in <code>.env.local</code> or Vercel Project Settings, and run{" "}
                <code>supabase/migrations/001_unified_l_section_schema.sql</code> in Supabase SQL Editor. Meanwhile, you can use local JSON Save/Load and auto-saved browser storage!
              </p>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center py-10 text-xs text-[var(--text-muted)]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading saved cloud projects...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-500/30 bg-[var(--milestone-bg)] p-4 text-xs text-[var(--milestone-fg)]">
              {error}
            </div>
          ) : projects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-hairline)] p-8 text-center text-xs text-[var(--text-muted)]">
              No saved cloud projects found for this category yet. Click &ldquo;Save to Cloud&rdquo; to store your first project.
            </div>
          ) : (
            <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {projects.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-3"
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {p.title}
                      </p>
                      <span className="rounded-full bg-[var(--brand-primary)]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--brand-primary)]">
                        {p.category}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {p.channel_type || "Channel"} • Updated{" "}
                      {new Date(p.updated_at).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadProject(p);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--brand-hover)]"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="rounded-lg border border-[var(--border-hairline)] p-1.5 text-[var(--text-muted)] hover:border-red-500/40 hover:text-red-500"
                      title="Delete project"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
