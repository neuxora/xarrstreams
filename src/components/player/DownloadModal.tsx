"use client";

import * as React from "react";
import { Download, ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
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
}: DownloadModalProps) {
  const streamripUrl = React.useMemo(() => {
    if (mediaType === "movie") return buildStreamripUrl({ mediaType: "movie", id });
    if (mediaType === "tv") {
      return buildStreamripUrl({ mediaType: "tv", id, season, episode });
    }
    return buildStreamripUrl({ mediaType: "anime", id, episode });
  }, [mediaType, id, season, episode]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden">
        <DialogHeader className="border-b border-white/[0.08] px-6 py-4">
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-4 w-4 text-[#FAFAFA]" strokeWidth={1.75} />
            <span>Download — {title}</span>
          </DialogTitle>
          <DialogDescription>
            Multi-mirror downloads powered by Streamrip. If a mirror does not
            appear below, open Streamrip in a new tab.
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 py-4">
          {loading ? (
            <div className="flex h-[360px] items-center justify-center rounded-xl border border-white/[0.08] bg-[#09090B] text-sm text-[#A1A1AA]">
              Loading download mirrors...
            </div>
          ) : error ? (
            <div className="flex h-[240px] flex-col items-center justify-center gap-3 rounded-xl border border-white/[0.08] bg-[#09090B] p-6 text-center text-sm text-[#A1A1AA]">
              <p>Could not load inline download frame.</p>
              <Button asChild variant="secondary">
                <a
                  href={streamripUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="h-4 w-4" />
                  Buka di Tab Baru
                </a>
              </Button>
            </div>
          ) : (
            /* Lazy-loaded ONLY when Dialog is open */
            open && (
              <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#09090B]">
                <iframe
                  src={streamripUrl}
                  title={`Download ${title}`}
                  className="h-[400px] w-full border-0"
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
            )
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#09090B]/70 px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            {onEnablePlayerDownload && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  onEnablePlayerDownload();
                  onOpenChange(false);
                }}
              >
                Aktifkan Download di Player
              </Button>
            )}
            {mediaType === "anime" && (
              <Button asChild variant="outline" size="sm">
                <a
                  href={STREAMRIP_BASE}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Cari di Streamrip (Tab Baru)
                </a>
              </Button>
            )}
          </div>

          <Button asChild variant="default" size="sm">
            <a
              href={streamripUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Buka di Tab Baru
            </a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
