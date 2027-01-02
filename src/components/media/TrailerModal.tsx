import * as React from "react";
import { Dialog, DialogFull, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/components/layout/LanguageProvider";
import { getAnimeTrailerKey } from "@/lib/anilist";
import type { MediaType } from "@/types/media";

interface TrailerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mediaType: MediaType;
  id: number;
  title: string;
  artUrl?: string | null;
}

export function TrailerModal({
  open,
  onOpenChange,
  mediaType,
  id,
  title,
  artUrl,
}: TrailerModalProps) {
  const isId = useI18n().locale === "id";
  const [loading, setLoading] = React.useState(false);
  const [youtubeKey, setYoutubeKey] = React.useState<string | null>(null);
  const [fetchedFor, setFetchedFor] = React.useState<string | null>(null);

  const targetKey = `${mediaType}:${id}`;

  React.useEffect(() => {
    if (!open || fetchedFor === targetKey) return;
    let cancelled = false;
    setLoading(true);

    // AniList memblokir Cloudflare Workers, jadi data anime diambil langsung dari browser.
    const request: Promise<{ youtubeKey?: string | null }> =
      mediaType === "anime"
        ? getAnimeTrailerKey(id).then((youtubeKey) => ({ youtubeKey }))
        : fetch(`/api/trailer?type=${mediaType}&id=${id}`).then((res) =>
            res.ok ? res.json() : { youtubeKey: null }
          );

    request
      .then((data) => {
        if (!cancelled) {
          setYoutubeKey(data.youtubeKey || null);
          setFetchedFor(targetKey);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setYoutubeKey(null);
          setFetchedFor(targetKey);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, targetKey, fetchedFor, mediaType, id]);

  const ytSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${title} official trailer`
  )}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogFull artUrl={artUrl}>
        <div className="tr">
          <div className="vid">
            {loading ? (
              <p role="status">{isId ? "Memuat trailer…" : "Loading trailer…"}</p>
            ) : open && youtubeKey ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${youtubeKey}?autoplay=1&rel=0`}
                title={`${title} official trailer`}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : (
              <p>
                {isId
                  ? "Trailer judul ini belum tersedia di sini. Coba cari di YouTube."
                  : "There is no trailer for this title here. Try searching on YouTube."}
              </p>
            )}
          </div>
          <div className="trb">
            <DialogTitle className="head">
              {isId ? "Trailer resmi" : "Official trailer"} {title}
            </DialogTitle>
            <a
              href={ytSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="lnk"
            >
              {isId ? "Cari di YouTube" : "Search on YouTube"}
            </a>
          </div>
        </div>
      </DialogFull>
    </Dialog>
  );
}
