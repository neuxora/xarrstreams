"use client";

import * as React from "react";
import { AvatarWithBorder } from "@/components/profile/AvatarWithBorder";
import {
  AVATAR_BORDERS,
  getBorderName,
  getBorderUnlockLabel,
  isBorderUnlocked,
} from "@/lib/gamification";
import { cn } from "@/lib/utils";
import type { AppLocale } from "@/types/media";

type BorderFilter = "all" | "unlocked" | "locked";

interface BorderGallerySectionProps {
  locale: AppLocale;
  title: string;
  subtitle: string;
  filterLabels: {
    all: string;
    unlocked: string;
    locked: string;
  };
  statusLabels: {
    equipped: string;
    preview: string;
    locked: string;
  };
  avatarSrc?: string | null;
  fallbackInitial: string;
  activeXp: number;
  activeBadges: string[];
  activeIsAdmin: boolean;
  equippedBorderId: string | null;
  previewBorderId: string | null;
  onSelectBorder: (borderId: string, unlocked: boolean) => void | Promise<void>;
  onHoverBorder: (borderId: string | null) => void;
}

export function BorderGallerySection({
  locale,
  title,
  subtitle,
  filterLabels,
  statusLabels,
  avatarSrc,
  fallbackInitial,
  activeXp,
  activeBadges,
  activeIsAdmin,
  equippedBorderId,
  previewBorderId,
  onSelectBorder,
  onHoverBorder,
}: BorderGallerySectionProps) {
  const [filter, setFilter] = React.useState<BorderFilter>("all");

  const filteredBorders = React.useMemo(() => {
    return AVATAR_BORDERS.filter((border) => {
      const unlocked = isBorderUnlocked(border, {
        xp: activeXp,
        unlockedBadges: activeBadges,
        isAdmin: activeIsAdmin,
      });
      if (filter === "unlocked") return unlocked;
      if (filter === "locked") return !unlocked;
      return true;
    });
  }, [activeXp, activeBadges, activeIsAdmin, filter]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
            {title}
          </h2>
          <p className="text-xs text-[#A1A1AA]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["all", "unlocked", "locked"] as const).map((mode) => {
            const active = filter === mode;
            const label =
              mode === "all"
                ? filterLabels.all
                : mode === "unlocked"
                  ? filterLabels.unlocked
                  : filterLabels.locked;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(mode)}
                className={cn(
                  "min-h-[34px] cursor-pointer rounded-full px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                  active
                    ? "bg-[#F7F4EF] text-[#09090B]"
                    : "border border-white/10 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredBorders.map((border) => {
          const unlocked = isBorderUnlocked(border, {
            xp: activeXp,
            unlockedBadges: activeBadges,
            isAdmin: activeIsAdmin,
          });
          const equipped = equippedBorderId === border.id;
          const previewing = previewBorderId === border.id;

          return (
            <button
              key={border.id}
              type="button"
              onClick={() => void onSelectBorder(border.id, unlocked)}
              onMouseEnter={() => onHoverBorder(border.id)}
              onMouseLeave={() => onHoverBorder(null)}
              onFocus={() => onHoverBorder(border.id)}
              onBlur={() => onHoverBorder(null)}
              className={cn(
                "flex cursor-pointer items-center gap-4 rounded-2xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                equipped
                  ? "border-[#F7F4EF] bg-[#17171B]"
                  : previewing
                    ? "border-[#FACC15] bg-[#17171B]"
                    : unlocked
                      ? "border-white/[0.08] bg-[#121215] hover:border-white/20"
                      : "border-white/[0.05] bg-[#0B0B0E] opacity-80 hover:border-white/15"
              )}
            >
              <AvatarWithBorder
                src={avatarSrc}
                alt={getBorderName(border, locale)}
                fallbackInitial={fallbackInitial}
                tierColor={border.accent}
                borderId={border.id}
                size="md"
              />

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-[#FAFAFA]">
                    {getBorderName(border, locale)}
                  </span>
                  <span className="shrink-0 text-[10px] font-medium text-[#A1A1AA]">
                    {equipped
                      ? statusLabels.equipped
                      : previewing
                        ? statusLabels.preview
                        : !unlocked
                          ? statusLabels.locked
                          : ""}
                  </span>
                </div>
                <p className="text-xs leading-snug text-[#A1A1AA]">
                  {getBorderUnlockLabel(border, locale)}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
