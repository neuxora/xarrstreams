import { useI18n } from "@/components/layout/LanguageProvider";

interface UpNextOverlayProps {
  seconds: number;
  title: string;
  nextEpisode: number;
  stillUrl?: string | null;
  onPlayNow: () => void;
  onCancel: () => void;
}

export function UpNextOverlay({
  seconds,
  title,
  nextEpisode,
  stillUrl,
  onPlayNow,
  onCancel,
}: UpNextOverlayProps) {
  const { t } = useI18n();
  return (
    <div role="dialog" aria-label={t.watch.upNext} className="next">
      {stillUrl && <img src={stillUrl} alt="" />}
      <div className="min-w-0">
        <span className="dim num">
          {t.watch.upNext}, {seconds}
        </span>
        <b>
          {nextEpisode}. {title}
        </b>
        <button type="button" className="lnk" onClick={onPlayNow}>
          {t.watch.playNow}
        </button>
        <button type="button" className="lnk" onClick={onCancel}>
          {t.watch.cancel}
        </button>
      </div>
    </div>
  );
}
