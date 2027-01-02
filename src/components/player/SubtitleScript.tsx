import * as React from "react";
import { Minus, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/layout/LanguageProvider";
import {
  formatOffsetSec,
  lastStartedCue,
  type SubtitleCue,
  type SubtitleSize,
} from "@/lib/subtitles";
import { usePlaybackClock } from "@/lib/use-playback-clock";

const SIZE_OPTIONS: Array<{ value: SubtitleSize; px: number; id: string; en: string }> = [
  { value: "sm", px: 15, id: "Kecil", en: "Small" },
  { value: "md", px: 19, id: "Normal", en: "Normal" },
  { value: "lg", px: 24, id: "Besar", en: "Large" },
  { value: "xl", px: 30, id: "Ekstra", en: "Extra" },
];

// Hanya baris di sekitar posisi menonton, supaya naskah tidak membocorkan cerita.
const LINES_BEFORE = 14;
const LINES_AFTER = 18;
/** Selama penonton menggulir atau membidik baris, naskah tidak ikut bergerak. */
const HOLD_MS = 4000;

export function SubtitleSizePicker({
  size,
  onSizeChange,
}: {
  size: SubtitleSize;
  onSizeChange: (size: SubtitleSize) => void;
}) {
  const isId = useI18n().locale === "id";
  return (
    <div className="uk" role="group" aria-label={isId ? "Ukuran subtitle" : "Subtitle size"}>
      {SIZE_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          aria-pressed={size === opt.value}
          aria-label={opt[isId ? "id" : "en"]}
          title={opt[isId ? "id" : "en"]}
          style={{ fontSize: opt.px }}
          onClick={() => onSizeChange(opt.value)}
        >
          Aa
        </button>
      ))}
    </div>
  );
}

interface SubtitleScriptProps {
  cues: SubtitleCue[];
  name: string;
  detail: string;
  translating: boolean;
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  offsetSec: number;
  onOffsetChange: (nextOffset: number) => void;
  size: SubtitleSize;
  onSizeChange: (size: SubtitleSize) => void;
  currentTimeSec: number;
  playing: boolean;
  reportGapSec: number;
  onPick: () => void;
  onRemove: () => void;
  onClose: () => void;
}

export function SubtitleScript({
  cues,
  name,
  detail,
  translating,
  enabled,
  onEnabledChange,
  offsetSec,
  onOffsetChange,
  size,
  onSizeChange,
  currentTimeSec,
  playing,
  reportGapSec,
  onPick,
  onRemove,
  onClose,
}: SubtitleScriptProps) {
  const isId = useI18n().locale === "id";
  const started = currentTimeSec > 0;
  const timeSec = usePlaybackClock(currentTimeSec, playing && started, reportGapSec);
  const current = started ? lastStartedCue(cues, timeSec - offsetSec) : -1;
  const [anchor, setAnchor] = React.useState(Math.max(0, current));
  const [offsetDraft, setOffsetDraft] = React.useState(offsetSec.toFixed(1));
  const listRef = React.useRef<HTMLDivElement>(null);
  const heldUntilRef = React.useRef(0);

  React.useEffect(() => {
    setOffsetDraft(offsetSec.toFixed(1));
  }, [offsetSec]);

  React.useEffect(() => {
    if (Date.now() >= heldUntilRef.current) setAnchor(Math.max(0, current));
  }, [current]);

  React.useLayoutEffect(() => {
    const list = listRef.current;
    const line = list?.querySelector<HTMLElement>(`[data-line="${anchor}"]`);
    if (list && line) {
      list.scrollTop = line.offsetTop - (list.clientHeight - line.offsetHeight) / 2;
    }
  }, [anchor]);

  const hold = () => {
    heldUntilRef.current = Date.now() + HOLD_MS;
  };

  const syncTo = (cue: SubtitleCue) => {
    heldUntilRef.current = 0;
    const previous = offsetSec;
    const next = Math.max(-300, Math.min(300, Math.round((timeSec - cue.startTime) * 10) / 10));
    onOffsetChange(next);
    toast.success(
      isId
        ? `Subtitle disamakan (${formatOffsetSec(next)}).`
        : `Subtitles synced (${formatOffsetSec(next)}).`,
      {
        action: {
          label: isId ? "Urungkan" : "Undo",
          onClick: () => onOffsetChange(previous),
        },
      }
    );
  };

  const applyOffsetInput = () => {
    const parsed = Number(offsetDraft.replace(",", "."));
    if (!offsetDraft.trim() || !Number.isFinite(parsed)) {
      setOffsetDraft(offsetSec.toFixed(1));
      return;
    }
    const clamped = Math.max(-300, Math.min(300, Math.round(parsed * 10) / 10));
    onOffsetChange(clamped);
    setOffsetDraft(clamped.toFixed(1));
  };

  const from = Math.max(0, anchor - LINES_BEFORE);

  return (
    <>
      <div className="kp">
        <div>
          <h2 className="head" title={name}>
            {name}
          </h2>
          <small className="dim" title={detail}>
            {detail}
          </small>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={isId ? "Tampilkan subtitle" : "Show subtitles"}
          className="sw"
          onClick={() => onEnabledChange(!enabled)}
        >
          <i />
        </button>
        <button type="button" className="soft" onClick={onPick}>
          {isId ? "Ganti" : "Change"}
        </button>
        <button
          type="button"
          className="ic"
          aria-label={isId ? "Tutup panel subtitle" : "Close subtitle panel"}
          onClick={onClose}
        >
          <X className="h-5 w-5" strokeWidth={1.75} />
        </button>
      </div>

      <div
        ref={listRef}
        className="naskah"
        role="group"
        aria-label={isId ? "Baris subtitle" : "Subtitle lines"}
        onWheel={hold}
        onTouchMove={hold}
        onPointerMove={hold}
        onFocus={hold}
        onKeyDown={hold}
      >
        {cues.slice(from, anchor + LINES_AFTER + 1).map((cue, i) => (
          <button
            key={from + i}
            type="button"
            data-line={from + i}
            aria-current={from + i === current || undefined}
            disabled={!started}
            onClick={() => syncTo(cue)}
          >
            {cue.text}
          </button>
        ))}
      </div>

      <p className="tip">
        {!started
          ? isId
            ? "Putar videonya dulu supaya subtitle ikut berjalan."
            : "Play the video first so the subtitles can follow it."
          : translating
            ? isId
              ? "Bagian yang belum diterjemahkan tampil dalam bahasa aslinya."
              : "Parts not translated yet show in the original language."
            : isId
              ? "Tidak pas? Klik kalimat yang sedang kamu dengar."
              : "Out of sync? Click the line you are hearing."}
      </p>

      <div className="alat">
        <div className="wk">
          <button
            type="button"
            className="ic"
            aria-label={isId ? "Percepat 0,5 detik" : "0.5 seconds earlier"}
            title="G"
            onClick={() => onOffsetChange(offsetSec - 0.5)}
          >
            <Minus className="h-5 w-5" />
          </button>
          <input
            type="text"
            inputMode="decimal"
            className="num"
            aria-label={isId ? "Geser dalam detik" : "Shift in seconds"}
            value={offsetDraft}
            onChange={(e) => setOffsetDraft(e.target.value)}
            onBlur={applyOffsetInput}
            onKeyDown={(e) => {
              if (e.key === "Enter") applyOffsetInput();
            }}
          />
          <button
            type="button"
            className="ic"
            aria-label={isId ? "Lambatkan 0,5 detik" : "0.5 seconds later"}
            title="H"
            onClick={() => onOffsetChange(offsetSec + 0.5)}
          >
            <Plus className="h-5 w-5" />
          </button>
          <button
            type="button"
            className="ic"
            disabled={offsetSec === 0}
            aria-label={isId ? "Kembalikan ke 0" : "Reset to 0"}
            onClick={() => onOffsetChange(0)}
          >
            <RotateCcw className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>
        <SubtitleSizePicker size={size} onSizeChange={onSizeChange} />
        <button
          type="button"
          className="ic"
          aria-label={isId ? "Hapus subtitle" : "Remove subtitles"}
          onClick={onRemove}
        >
          <Trash2 className="h-5 w-5" strokeWidth={1.75} />
        </button>
      </div>
    </>
  );
}
