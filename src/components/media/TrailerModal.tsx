"use client";

import * as React from "react";
import { Clapperboard, ExternalLink, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { getAnimeTrailerKey } from "@/lib/anilist";
import type { MediaType } from "@/types/media";

interface TrailerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mediaType: MediaType;
  id: number;
  title: string;
}

export function TrailerModal({
  open,
  onOpenChange,
  mediaType,
  id,
  title,
}: TrailerModalProps) {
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
      <DialogContent className="max-w-3xl overflow-hidden p-0">
        <DialogHeader className="border-b border-white/[0.08] px-6 py-4">
          <DialogTitle className="flex items-center gap-2">
            <Clapperboard className="h-4 w-4 text-[#FAFAFA]" strokeWidth={1.75} />
            <span>Official Trailer — {title}</span>
          </DialogTitle>
          <DialogDescription>
            Preview official trailer video before streaming.
          </DialogDescription>
        </DialogHeader>

        <div className="p-6">
          {loading ? (
            <div className="flex aspect-video w-full items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#09090B] text-sm text-[#A1A1AA]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading official trailer...</span>
            </div>
          ) : open && youtubeKey ? (
            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.08] bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${youtubeKey}?autoplay=1&rel=0`}
                title={`${title} official trailer`}
                className="absolute inset-0 h-full w-full border-0"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          ) : (
            <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-xl border border-white/[0.08] bg-[#09090B] p-6 text-center text-sm text-[#A1A1AA]">
              <p>Official trailer is unavailable in metadata for this title.</p>
              <Button asChild variant="secondary" size="sm">
                <a href={ytSearchUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" />
                  Search on YouTube
                </a>
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
