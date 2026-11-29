"use client";

import * as React from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useI18n } from "@/components/layout/LanguageProvider";
import { getDiaryEntry } from "@/lib/storage";
import { cn } from "@/lib/utils";
import type { MediaType } from "@/types/media";

type CardFormat = "story" | "landscape";

interface ShareCardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mediaKey: string;
  mediaType: MediaType;
  title: string;
  year: string;
  rating: number;
  genres: string[];
  posterUrl: string | null;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function loadImageFromSrc(
  src: string,
  useCors = false
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useCors) {
      img.crossOrigin = "anonymous";
    }
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Poster load failed"));
    img.src = src;
  });
}

async function loadImageViaFetch(
  src: string
): Promise<{ img: HTMLImageElement; objectUrl: string }> {
  const res = await fetch(src, {
    mode: "cors",
    cache: "no-store",
    credentials: "omit",
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await loadImageFromSrc(objectUrl, false);
    return { img, objectUrl };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

async function loadPosterImage(
  url: string
): Promise<{ img: HTMLImageElement; objectUrl: string | null }> {
  try {
    return await loadImageViaFetch(url);
  } catch {
    const proxyUrl = `/api/poster-proxy?url=${encodeURIComponent(url)}`;
    try {
      return await loadImageViaFetch(proxyUrl);
    } catch {
      const img = await loadImageFromSrc(proxyUrl, true);
      return { img, objectUrl: null };
    }
  }
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    ctx.drawImage(img, dx, dy, dw, dh);
    return;
  }
  const srcRatio = img.naturalWidth / img.naturalHeight;
  const dstRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (srcRatio > dstRatio) {
    sw = img.naturalHeight * dstRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else if (srcRatio < dstRatio) {
    sh = img.naturalWidth / dstRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

export function ShareCardDialog({
  open,
  onOpenChange,
  mediaKey,
  mediaType,
  title,
  year,
  rating,
  genres,
  posterUrl,
}: ShareCardDialogProps) {
  const { t } = useI18n();
  const [canvasEl, setCanvasEl] = React.useState<HTMLCanvasElement | null>(
    null
  );
  const [format, setFormat] = React.useState<CardFormat>("story");
  const [rendering, setRendering] = React.useState(false);

  const width = format === "story" ? 1080 : 1280;
  const height = format === "story" ? 1920 : 720;

  React.useEffect(() => {
    if (!open || !canvasEl) return;
    let cancelled = false;

    const renderCard = async () => {
      const ctx = canvasEl.getContext("2d");
      if (!ctx) return;

      setRendering(true);
      let loadedObjectUrl: string | null = null;
      try {
        canvasEl.width = width;
        canvasEl.height = height;

        // Dark cinema canvas background
        ctx.fillStyle = "#09090B";
        ctx.fillRect(0, 0, width, height);

        const glow = ctx.createRadialGradient(
          width * 0.85,
          height * 0.12,
          40,
          width * 0.85,
          height * 0.12,
          Math.max(width, height) * 0.65
        );
        glow.addColorStop(0, "rgba(225, 29, 72, 0.24)");
        glow.addColorStop(1, "rgba(9, 9, 11, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);

        let posterImg: HTMLImageElement | null = null;
        if (posterUrl) {
          try {
            const loaded = await loadPosterImage(posterUrl);
            posterImg = loaded.img;
            loadedObjectUrl = loaded.objectUrl;
          } catch {
            posterImg = null;
          }
        }
        if (cancelled) return;

      const diary = getDiaryEntry(mediaKey);
      const personalRating = diary?.rating || 0;
      const ratingSource = mediaType === "anime" ? "ANILIST" : "TMDB";

      if (format === "story") {
        const posterW = 680;
        const posterH = 1020;
        const posterX = (width - posterW) / 2;
        const posterY = 170;

        ctx.fillStyle = "#141418";
        ctx.fillRect(posterX - 4, posterY - 4, posterW + 8, posterH + 8);
        if (posterImg) {
          drawCoverImage(ctx, posterImg, posterX, posterY, posterW, posterH);
        } else {
          ctx.fillStyle = "#1E1E24";
          ctx.fillRect(posterX, posterY, posterW, posterH);
        }

        ctx.fillStyle = "#E11D48";
        ctx.font = "700 28px sans-serif";
        ctx.fillText(
          `${mediaType.toUpperCase()}${year ? `  ·  ${year}` : ""}`,
          90,
          1310
        );

        ctx.fillStyle = "#FAFAFA";
        ctx.font = "700 62px sans-serif";
        const titleLines = wrapTextLines(ctx, title, width - 180, 2);
        titleLines.forEach((line, i) => {
          ctx.fillText(line, 90, 1390 + i * 74);
        });

        const metaY = 1390 + titleLines.length * 74 + 28;
        ctx.fillStyle = "#A1A1AA";
        ctx.font = "500 32px sans-serif";
        const genreLine =
          genres.slice(0, 3).join(" · ") || t.shareCard.featuredStream;
        ctx.fillText(genreLine, 90, metaY);

        ctx.fillStyle = "#FACC15";
        ctx.font = "700 34px sans-serif";
        const scoreParts: string[] = [];
        if (rating > 0) scoreParts.push(`${ratingSource} ${rating}/10`);
        if (personalRating > 0) {
          scoreParts.push(
            `${t.shareCard.myRating} ${"★".repeat(personalRating)}`
          );
        }
        if (scoreParts.length > 0) {
          ctx.fillText(scoreParts.join("   ·   "), 90, metaY + 64);
        }

        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(90, 1740, width - 180, 2);

        ctx.fillStyle = "#F7F4EF";
        ctx.font = "700 34px sans-serif";
        ctx.fillText("XARRSTREAMS", 90, 1810);
        ctx.fillStyle = "#A1A1AA";
        ctx.font = "500 26px sans-serif";
        ctx.fillText("xarrstreams.neuxie.my.id", width - 420, 1810);
      } else {
        const posterW = 360;
        const posterH = 540;
        const posterX = 90;
        const posterY = 90;

        ctx.fillStyle = "#141418";
        ctx.fillRect(posterX - 4, posterY - 4, posterW + 8, posterH + 8);
        if (posterImg) {
          drawCoverImage(ctx, posterImg, posterX, posterY, posterW, posterH);
        } else {
          ctx.fillStyle = "#1E1E24";
          ctx.fillRect(posterX, posterY, posterW, posterH);
        }

        const textX = 510;
        const maxW = width - textX - 90;

        ctx.fillStyle = "#E11D48";
        ctx.font = "700 24px sans-serif";
        ctx.fillText(
          `${mediaType.toUpperCase()}${year ? `  ·  ${year}` : ""}`,
          textX,
          175
        );

        ctx.fillStyle = "#FAFAFA";
        ctx.font = "700 54px sans-serif";
        const titleLines = wrapTextLines(ctx, title, maxW, 3);
        titleLines.forEach((line, i) => {
          ctx.fillText(line, textX, 245 + i * 66);
        });

        const metaY = 245 + titleLines.length * 66 + 24;
        ctx.fillStyle = "#A1A1AA";
        ctx.font = "500 28px sans-serif";
        ctx.fillText(
          genres.slice(0, 3).join(" · ") || t.shareCard.featuredStream,
          textX,
          metaY
        );

        ctx.fillStyle = "#FACC15";
        ctx.font = "700 30px sans-serif";
        const scoreParts: string[] = [];
        if (rating > 0) scoreParts.push(`${ratingSource} ${rating}/10`);
        if (personalRating > 0) {
          scoreParts.push(
            `${t.shareCard.myRating} ${"★".repeat(personalRating)}`
          );
        }
        if (scoreParts.length > 0) {
          ctx.fillText(scoreParts.join("   ·   "), textX, metaY + 56);
        }

        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(textX, 550, maxW, 2);

        ctx.fillStyle = "#F7F4EF";
        ctx.font = "700 28px sans-serif";
        ctx.fillText("XARRSTREAMS", textX, 610);
        ctx.fillStyle = "#A1A1AA";
        ctx.font = "500 22px sans-serif";
        ctx.fillText("xarrstreams.neuxie.my.id", width - 360, 610);
      }
      } finally {
        if (loadedObjectUrl) {
          URL.revokeObjectURL(loadedObjectUrl);
        }
        setRendering(false);
      }
    };

    void renderCard();

    return () => {
      cancelled = true;
    };
  }, [
    open,
    canvasEl,
    format,
    width,
    height,
    mediaKey,
    mediaType,
    title,
    year,
    rating,
    genres,
    posterUrl,
    t.shareCard,
  ]);

  const handleDownload = () => {
    if (!canvasEl) return;
    try {
      const dataUrl = canvasEl.toDataURL("image/png");
      const safeName = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const link = document.createElement("a");
      link.download = `xarrstreams-${safeName || "card"}-${format}.png`;
      link.href = dataUrl;
      link.click();
      toast.success(t.shareCard.downloaded);
    } catch {
      toast.error(t.shareCard.exportFailed);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t.shareCard.title}</DialogTitle>
          <DialogDescription>{t.shareCard.description}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label={t.shareCard.formatAria}
            className="flex gap-2"
          >
            <button
              type="button"
              onClick={() => setFormat("story")}
              aria-pressed={format === "story"}
              className={cn(
                "min-h-[38px] cursor-pointer rounded-xl px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                format === "story"
                  ? "bg-[#F7F4EF] text-[#09090B]"
                  : "border border-white/10 bg-[#141418] text-[#A1A1AA] hover:text-[#FAFAFA]"
              )}
            >
              {t.shareCard.story}
            </button>
            <button
              type="button"
              onClick={() => setFormat("landscape")}
              aria-pressed={format === "landscape"}
              className={cn(
                "min-h-[38px] cursor-pointer rounded-xl px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                format === "landscape"
                  ? "bg-[#F7F4EF] text-[#09090B]"
                  : "border border-white/10 bg-[#141418] text-[#A1A1AA] hover:text-[#FAFAFA]"
              )}
            >
              {t.shareCard.landscape}
            </button>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={handleDownload}
            disabled={rendering}
          >
            {rendering ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {t.shareCard.downloadPng}
          </Button>
        </div>

        <div className="flex justify-center rounded-2xl border border-white/[0.08] bg-[#09090B] p-3">
          <canvas
            ref={setCanvasEl}
            role="img"
            aria-label={`Share card preview for ${title}`}
            className={cn(
              "rounded-xl border border-white/10 shadow-2xl",
              format === "story"
                ? "max-h-[420px] w-auto"
                : "w-full max-w-[480px] h-auto"
            )}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
