import * as React from "react";

/**
 * Player hanya melapor sesekali, jadi waktu di antaranya dihitung sendiri. Dibatasi karena
 * sebagian player berhenti melapor saat pause tanpa memberi tahu.
 */
export function usePlaybackClock(
  currentTimeSec: number,
  running: boolean,
  /** Jeda antarlaporan waktu dari player. */
  reportGapSec: number
): number {
  const [elapsed, setElapsed] = React.useState({ since: 0, sec: 0 });

  React.useEffect(() => {
    setElapsed({ since: currentTimeSec, sec: 0 });
    if (!running) return;
    const maxGapSec = reportGapSec + 0.5;
    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      const sec = (performance.now() - startedAt) / 1000;
      setElapsed({ since: currentTimeSec, sec: Math.min(sec, maxGapSec) });
      if (sec >= maxGapSec) window.clearInterval(timer);
    }, 200);
    return () => window.clearInterval(timer);
  }, [currentTimeSec, reportGapSec, running]);

  // Hitungan dari laporan sebelumnya tidak boleh ditambahkan ke laporan baru, nanti baris yang salah berkedip.
  return currentTimeSec + (elapsed.since === currentTimeSec ? elapsed.sec : 0);
}
