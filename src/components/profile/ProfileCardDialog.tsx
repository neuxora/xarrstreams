"use client";

import * as React from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/layout/LanguageProvider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getBadgeById,
  getBadgeName,
  getTierProgress,
} from "@/lib/gamification";

interface ProfileCardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  username: string;
  xp: number;
  streakDays: number;
  equippedBadge: string | null;
  unlockedBadges: string[];
}

export function ProfileCardDialog({
  open,
  onOpenChange,
  name,
  username,
  xp,
  streakDays,
  equippedBadge,
  unlockedBadges,
}: ProfileCardDialogProps) {
  const { locale, t } = useI18n();
  const [canvasEl, setCanvasEl] = React.useState<HTMLCanvasElement | null>(
    null
  );
  const [rendering, setRendering] = React.useState(false);

  React.useEffect(() => {
    if (!open || !canvasEl) return;
    const ctx = canvasEl.getContext("2d");
    if (!ctx) return;

    setRendering(true);
    const width = 1200;
    const height = 675;
    canvasEl.width = width;
    canvasEl.height = height;

    const progress = getTierProgress(xp);
    const badge = getBadgeById(equippedBadge);
    const badgeTitle = badge
      ? getBadgeName(badge, locale)
      : t.profile.noTitleEquipped;

    // Background & cinema glow
    ctx.fillStyle = "#09090B";
    ctx.fillRect(0, 0, width, height);

    const glow = ctx.createRadialGradient(
      width * 0.82,
      height * 0.18,
      40,
      width * 0.82,
      height * 0.18,
      width * 0.7
    );
    glow.addColorStop(0, "rgba(225, 29, 72, 0.28)");
    glow.addColorStop(1, "rgba(9, 9, 11, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Outer frame
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, width - 72, height - 72);

    // Avatar circle with tier ring
    const cx = 175;
    const cy = 200;
    const radius = 82;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 8, 0, Math.PI * 2);
    ctx.strokeStyle = progress.tier.color;
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#141418";
    ctx.fill();

    const initial = (name.trim()[0] || "X").toUpperCase();
    ctx.fillStyle = "#FAFAFA";
    ctx.font = "700 68px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initial, cx, cy + 4);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    // Tier pill
    ctx.fillStyle = progress.tier.color;
    ctx.font = "700 24px sans-serif";
    ctx.fillText(
      `LV.${progress.level}  ·  ${progress.tier.name.toUpperCase()}`,
      310,
      145
    );

    // Name & handle
    ctx.fillStyle = "#FAFAFA";
    ctx.font = "700 54px sans-serif";
    ctx.fillText(name.slice(0, 26), 310, 208);

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "500 26px sans-serif";
    ctx.fillText(`@${username || "guest"}  ·  ${badgeTitle}`, 310, 254);

    // XP Bar
    const barX = 95;
    const barY = 345;
    const barW = width - 190;
    const barH = 20;
    ctx.fillStyle = "#1E1E24";
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = progress.tier.color;
    ctx.fillRect(
      barX,
      barY,
      Math.max(16, (barW * progress.progressPct) / 100),
      barH
    );

    ctx.fillStyle = "#FAFAFA";
    ctx.font = "700 26px sans-serif";
    ctx.fillText(`${xp.toLocaleString()} XP`, barX, 326);

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "500 22px sans-serif";
    const rightLabel = progress.nextTier
      ? `${progress.nextTierXp.toLocaleString()} XP (${progress.nextTier.name})`
      : t.profile.maxTierReached;
    const m = ctx.measureText(rightLabel).width;
    ctx.fillText(rightLabel, barX + barW - m, 326);

    // Stats strip
    ctx.fillStyle = "#FAFAFA";
    ctx.font = "700 32px sans-serif";
    ctx.fillText(`${streakDays}d`, barX, 445);
    ctx.fillText(`${unlockedBadges.length}/12`, barX + 260, 445);

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "500 22px sans-serif";
    ctx.fillText(t.profile.streakLabel, barX, 480);
    ctx.fillText(t.profile.badgesTitle, barX + 260, 480);

    // Divider & Footer
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(barX, 535, barW, 2);

    ctx.fillStyle = "#F7F4EF";
    ctx.font = "700 28px sans-serif";
    ctx.fillText("XARRSTREAMS", barX, 592);

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "500 22px sans-serif";
    const footerUrl =
      username && username !== "guest"
        ? `xarrstreams.neuxie.my.id/u/${username}`
        : "xarrstreams.neuxie.my.id";
    const urlW = ctx.measureText(footerUrl).width;
    ctx.fillText(footerUrl, barX + barW - urlW, 592);

    setRendering(false);
  }, [
    open,
    canvasEl,
    name,
    username,
    xp,
    streakDays,
    equippedBadge,
    unlockedBadges,
    locale,
    t.profile,
  ]);

  const handleDownload = () => {
    if (!canvasEl) return;
    try {
      const link = document.createElement("a");
      link.download = `xarrstreams-profile-${username || "guest"}.png`;
      link.href = canvasEl.toDataURL("image/png");
      link.click();
      toast.success(t.shareCard.downloaded);
    } catch {
      toast.error(t.shareCard.exportFailed);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t.profile.downloadRankCard}</DialogTitle>
          <DialogDescription>{t.profile.profileTitle}</DialogDescription>
        </DialogHeader>

        <div className="flex justify-end">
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
            aria-label={`Profile rank card for ${name}`}
            className="h-auto w-full max-w-[560px] rounded-xl border border-white/10 shadow-2xl"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
