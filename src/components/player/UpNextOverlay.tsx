"use client";

import { Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface UpNextOverlayProps {
  seconds: number;
  title: string;
  nextEpisode: number;
  onPlayNow: () => void;
  onCancel: () => void;
}

export function UpNextOverlay({
  seconds,
  title,
  nextEpisode,
  onPlayNow,
  onCancel,
}: UpNextOverlayProps) {
  return (
    <div
      role="dialog"
      aria-label="Up next episode countdown"
      className="mx-auto mt-3 flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E11D48]/35 bg-[#121215]/95 px-4 py-3 shadow-2xl"
    >
      <div className="space-y-0.5">
        <p className="text-xs font-medium text-[#FDA4AF] tabular-nums">
          Up Next in {seconds}s
        </p>
        <p className="text-sm font-semibold text-[#FAFAFA]">
          {title} · Episode {nextEpisode}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button type="button" size="sm" onClick={onPlayNow}>
          <Play className="h-3.5 w-3.5 fill-current" />
          Play Next Now
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={onCancel}>
          <X className="h-3.5 w-3.5" />
          Cancel
        </Button>
      </div>
    </div>
  );
}
