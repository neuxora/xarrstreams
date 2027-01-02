import * as React from "react";
import {
  findActiveCues,
  getSubtitleSizeClass,
  type SubtitleCue,
  type SubtitleSize,
} from "@/lib/subtitles";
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
  const [elapsed, setElapsed] = React.useState({ since: 0, sec: 0 });
  // Hitungan dari laporan sebelumnya tidak boleh ditambahkan ke laporan baru, nanti baris yang salah berkedip.
  const elapsedSec = elapsed.since === currentTimeSec ? elapsed.sec : 0;

  // Player hanya melapor sesekali, jadi waktu di antaranya dihitung sendiri. Dibatasi karena
  // sebagian player berhenti melapor saat pause tanpa memberi tahu.
  React.useEffect(() => {
    setElapsed({ since: currentTimeSec, sec: 0 });
    if (!playing || !enabled || cues.length === 0) return;
    const maxGapSec = reportGapSec + 0.5;
    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      const sec = (performance.now() - startedAt) / 1000;
      setElapsed({ since: currentTimeSec, sec: Math.min(sec, maxGapSec) });
      if (sec >= maxGapSec) window.clearInterval(timer);
    }, 200);
    return () => window.clearInterval(timer);
  }, [cues.length, currentTimeSec, enabled, playing, reportGapSec]);

  const activeCues = React.useMemo(() => {
    // Waktu 0 berarti player belum mulai.
    if (!enabled || cues.length === 0 || currentTimeSec <= 0) return [];
    return findActiveCues(cues, currentTimeSec + elapsedSec, offsetSec);
  }, [cues, currentTimeSec, elapsedSec, offsetSec, enabled]);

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
