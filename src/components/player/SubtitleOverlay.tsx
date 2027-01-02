import * as React from "react";
import {
  findActiveCues,
  getSubtitleSizeClass,
  type SubtitleCue,
  type SubtitleSize,
} from "@/lib/subtitles";
import { usePlaybackClock } from "@/lib/use-playback-clock";
import { cn } from "@/lib/utils";

interface SubtitleOverlayProps {
  cues: SubtitleCue[];
  currentTimeSec: number;
  playing: boolean;
  /** Jeda antarlaporan waktu dari player. */
  reportGapSec: number;
  offsetSec: number;
  size: SubtitleSize;
  enabled: boolean;
}

export function SubtitleOverlay({
  cues,
  currentTimeSec,
  playing,
  reportGapSec,
  offsetSec,
  size,
  enabled,
}: SubtitleOverlayProps) {
  const timeSec = usePlaybackClock(
    currentTimeSec,
    playing && enabled && cues.length > 0,
    reportGapSec
  );

  const activeCues = React.useMemo(() => {
    // Waktu 0 berarti player belum mulai.
    if (!enabled || cues.length === 0 || currentTimeSec <= 0) return [];
    return findActiveCues(cues, timeSec, offsetSec);
  }, [cues, currentTimeSec, timeSec, offsetSec, enabled]);

  if (!enabled || activeCues.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="off"
      className="pointer-events-none absolute inset-x-4 bottom-12 z-20 flex flex-col items-center justify-end gap-1 text-center sm:bottom-14 md:bottom-16"
    >
      {activeCues.map((cue) => (
        <div
          key={cue.id}
          className={cn(
            "max-w-[90%] whitespace-pre-line rounded-md bg-black/75 px-3 py-1 font-medium leading-snug text-[#FAFAFA] shadow-[0_2px_10px_rgba(0,0,0,0.85)] backdrop-blur-[2px]",
            getSubtitleSizeClass(size)
          )}
        >
          {cue.text}
        </div>
      ))}
    </div>
  );
}
