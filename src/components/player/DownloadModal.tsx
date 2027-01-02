import * as React from "react";
import { Dialog, DialogFull, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/components/layout/LanguageProvider";
import { buildStreamripUrl, STREAMRIP_BASE } from "@/lib/streamrip";
import type { MediaType } from "@/types/media";

interface DownloadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mediaType: MediaType;
  id: number;
  title: string;
  season?: number;
  episode?: number;
  onEnablePlayerDownload?: () => void;
  loading?: boolean;
  error?: boolean;
  posterUrl?: string | null;
}

export function DownloadModal({
  open,
  onOpenChange,
  mediaType,
  id,
  title,
  season = 1,
  episode = 1,
  onEnablePlayerDownload,
  loading = false,
  error = false,
  posterUrl,
}: DownloadModalProps) {
  const isId = useI18n().locale === "id";
  const streamripUrl = React.useMemo(() => {
    if (mediaType === "movie") return buildStreamripUrl({ mediaType: "movie", id });
    if (mediaType === "tv") {
      return buildStreamripUrl({ mediaType: "tv", id, season, episode });
    }
    return buildStreamripUrl({ mediaType: "anime", id, episode });
  }, [mediaType, id, season, episode]);

  const heading =
    mediaType === "tv"
      ? `${title} S${season} E${episode}`
      : mediaType === "anime"
        ? `${title} episode ${episode}`
        : title;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogFull artUrl={posterUrl}>
        <div className="un">
          <div className="unl">
            {posterUrl && <img src={posterUrl} alt="" />}
            <DialogTitle className="head">
              {isId ? "Unduh" : "Download"} {heading}
            </DialogTitle>
            <a
              href={streamripUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="solid"
            >
              {isId ? "Buka di tab baru" : "Open in a new tab"}
            </a>
            {onEnablePlayerDownload && (
              <button
                type="button"
                className="soft"
                onClick={() => {
                  onEnablePlayerDownload();
                  onOpenChange(false);
                }}
              >
                {isId
                  ? "Aktifkan download di player"
                  : "Turn on download in the player"}
              </button>
            )}
            {mediaType === "anime" && (
              <a
                href={STREAMRIP_BASE}
                target="_blank"
                rel="noopener noreferrer"
                className="lnk"
              >
                {isId ? "Cari di Streamrip" : "Search on Streamrip"}
              </a>
            )}
            <p className="dim">
              {isId
                ? "Pilihan unduhan berasal dari Streamrip. Kalau bidangnya kosong, buka di tab baru."
                : "Downloads come from Streamrip. If the area stays empty, open it in a new tab."}
            </p>
          </div>
          <div className="unr">
            {loading ? (
              <p role="status">
                {isId ? "Memuat pilihan unduhan…" : "Loading downloads…"}
              </p>
            ) : error ? (
              <p role="alert">
                {isId
                  ? "Pilihan unduhan tidak bisa dimuat di sini. Buka di tab baru."
                  : "Downloads could not be loaded here. Open them in a new tab."}
              </p>
            ) : (
              open && (
                <iframe
                  src={streamripUrl}
                  title={`Download ${title}`}
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              )
            )}
          </div>
        </div>
      </DialogFull>
    </Dialog>
  );
}
