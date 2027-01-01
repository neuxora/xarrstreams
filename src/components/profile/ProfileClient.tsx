"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import {
  Award,
  Check,
  Flame,
  ImageDown,
  Lock,
  Save,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/layout/LanguageProvider";
import { AvatarWithBorder } from "@/components/profile/AvatarWithBorder";
import { BorderGallerySection } from "@/components/profile/BorderGallerySection";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ACHIEVEMENT_BADGES,
  getBadgeById,
  getBadgeDesc,
  getBadgeName,
  getBorderById,
  getBorderName,
  getBorderUnlockLabel,
  getTierProgress,
  XP_RULES,
} from "@/lib/gamification";

const ProfileCardDialog = dynamic(
  () =>
    import("@/components/profile/ProfileCardDialog").then(
      (m) => m.ProfileCardDialog
    ),
  { ssr: false }
);
import {
  DEFAULT_LOCAL_PROFILE,
  getLocalProfile,
  getLocalXpEvents,
  saveLocalProfile,
  STORAGE_SYNC_EVENT,
  type LocalProfileState,
  type LocalXpEventItem,
} from "@/lib/storage";
import { cn } from "@/lib/utils";

type BadgeFilter = "all" | "unlocked" | "locked";

export function ProfileClient() {
  const { locale, t } = useI18n();

  const [mounted, setMounted] = React.useState(false);
  const [localProfile, setLocalProfile] = React.useState<LocalProfileState>(
    DEFAULT_LOCAL_PROFILE
  );
  const [localEvents, setLocalEvents] = React.useState<LocalXpEventItem[]>([]);

  const [nameInput, setNameInput] = React.useState("");
  const [bioInput, setBioInput] = React.useState("");
  const [badgeFilter, setBadgeFilter] = React.useState<BadgeFilter>("all");
  const [previewBorderId, setPreviewBorderId] = React.useState<string | null>(
    null
  );
  const [hoverBorderId, setHoverBorderId] = React.useState<string | null>(null);
  const [cardOpen, setCardOpen] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const syncLocal = () => {
      setLocalProfile(getLocalProfile());
      setLocalEvents(getLocalXpEvents());
    };
    syncLocal();
    window.addEventListener(STORAGE_SYNC_EVENT, syncLocal);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, syncLocal);
  }, []);

  const {
    name: activeName,
    bio: activeBio,
    xp: activeXp,
    dailyXp: activeDailyXp,
    streakDays: activeStreak,
    equippedBadge: activeEquippedBadge,
    equippedBorder: activeEquippedBorder,
    unlockedBadges: activeBadges,
  } = localProfile;

  React.useEffect(() => {
    setNameInput(activeName);
    setBioInput(activeBio);
  }, [activeName, activeBio]);

  const tierProgress = getTierProgress(activeXp);
  const equippedBadgeObj = getBadgeById(activeEquippedBadge);
  const previewBorderObj = getBorderById(previewBorderId);
  const remainingXp = tierProgress.nextTier
    ? Math.max(0, tierProgress.nextTierXp - activeXp)
    : 0;

  const filteredBadges = React.useMemo(() => {
    return ACHIEVEMENT_BADGES.filter((b) => {
      const unlocked = activeBadges.includes(b.id);
      if (badgeFilter === "unlocked") return unlocked;
      if (badgeFilter === "locked") return !unlocked;
      return true;
    });
  }, [activeBadges, badgeFilter]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    saveLocalProfile({
      name: nameInput.trim() || DEFAULT_LOCAL_PROFILE.name,
      bio: bioInput.trim(),
    });
    toast.success(t.profile.profileSaved);
  };

  const handleToggleBadge = (badgeId: string) => {
    if (!activeBadges.includes(badgeId)) return;
    const nextEquipped = activeEquippedBadge === badgeId ? null : badgeId;
    saveLocalProfile({ equippedBadge: nextEquipped });
    toast.success(
      nextEquipped ? t.profile.badgeEquipped : t.profile.badgeUnequipped
    );
  };

  const handleSelectBorder = (borderId: string, unlocked: boolean) => {
    if (!unlocked) {
      setPreviewBorderId((prev) => (prev === borderId ? null : borderId));
      return;
    }

    setPreviewBorderId(null);
    const nextBorder = activeEquippedBorder === borderId ? null : borderId;
    saveLocalProfile({ equippedBorder: nextBorder });
    toast.success(
      nextBorder ? t.profile.borderEquipped : t.profile.borderCleared
    );
  };

  if (!mounted) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 pb-24 pt-24 sm:px-8">
        <div className="h-52 rounded-3xl border border-white/[0.08] bg-[#121215]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 pb-24 pt-24 sm:px-8">
      <div className="space-y-1 rounded-2xl border border-white/[0.08] bg-[#121215] p-5">
        <p className="text-sm font-semibold text-[#FAFAFA]">
          {t.profile.localNoticeTitle}
        </p>
        <p className="text-xs text-[#D4D4D8]">{t.profile.localNoticeDesc}</p>
      </div>

      {/* Editorial Cinema Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#121215] p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            background: `radial-gradient(circle at 88% 12%, ${tierProgress.tier.color}, transparent 55%)`,
          }}
        />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <AvatarWithBorder
              fallbackInitial={activeName}
              tierColor={tierProgress.tier.color}
              borderId={hoverBorderId ?? previewBorderId ?? activeEquippedBorder}
              size="xl"
            />

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  style={{
                    borderColor: tierProgress.tier.color,
                    color: tierProgress.tier.color,
                  }}
                >
                  {t.profile.levelLabel} {tierProgress.level} ·{" "}
                  {tierProgress.tier.name}
                </Badge>

                {equippedBadgeObj && (
                  <Badge variant="warm">
                    <Sparkles className="mr-1 h-3 w-3" aria-hidden="true" />
                    {getBadgeName(equippedBadgeObj, locale)}
                  </Badge>
                )}
              </div>

              <h1 className="font-display text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
                {activeName}
              </h1>

              <p className="max-w-xl text-xs leading-relaxed text-[#A1A1AA]">
                {t.profile.profileTitle}
                {activeBio ? ` · ${activeBio}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setCardOpen(true)}
            >
              <ImageDown className="h-4 w-4" aria-hidden="true" />
              {t.profile.downloadRankCard}
            </Button>
          </div>
        </div>
      </section>

      {previewBorderObj && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FACC15]/30 bg-[#FACC15]/10 px-4 py-3 text-xs">
          <span className="text-[#FAFAFA]">
            {t.profile.previewingBorder}{" "}
            <strong>{getBorderName(previewBorderObj, locale)}</strong> (
            {getBorderUnlockLabel(previewBorderObj, locale)})
          </span>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => setPreviewBorderId(null)}
          >
            {t.profile.cancelPreview}
          </Button>
        </div>
      )}

      {/* 3-Tab Workspace */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="no-scrollbar flex w-full max-w-full flex-nowrap justify-start overflow-x-auto pb-1 pr-6 [mask-image:linear-gradient(to_right,black_88%,transparent_100%)] sm:inline-flex sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0 sm:pr-0 sm:[mask-image:none]">
          <TabsTrigger value="overview">{t.profile.tabOverview}</TabsTrigger>
          <TabsTrigger value="badges">
            {t.profile.tabBadges} ({activeBadges.length}/
            {ACHIEVEMENT_BADGES.length})
          </TabsTrigger>
          <TabsTrigger value="settings">{t.profile.tabSettings}</TabsTrigger>
        </TabsList>

        {/* Tab 1: Overview */}
        <TabsContent value="overview" className="space-y-6">
          <section className="rounded-2xl border border-white/[0.08] bg-[#121215] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#FAFAFA] tabular-nums">
                {activeXp.toLocaleString()} XP · {tierProgress.tier.name}
              </span>
              <span className="text-[#A1A1AA] tabular-nums">
                {tierProgress.nextTier
                  ? `${t.profile.nextTierLabel} ${tierProgress.nextTier.name} (${remainingXp.toLocaleString()} ${t.profile.xpRemaining})`
                  : t.profile.maxTierReached}
              </span>
            </div>

            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#1E1E24]">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${tierProgress.progressPct}%`,
                  backgroundColor: tierProgress.tier.color,
                }}
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-xl border border-white/[0.06] bg-[#09090B]/70 p-4">
                <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                  <Zap className="h-3.5 w-3.5 text-[#FACC15]" aria-hidden="true" />
                  <span>{t.profile.levelLabel}</span>
                </div>
                <p className="mt-1.5 font-display text-2xl font-bold text-[#FAFAFA] tabular-nums">
                  Lv.{tierProgress.level}
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.06] bg-[#09090B]/70 p-4">
                <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                  <Flame className="h-3.5 w-3.5 text-[#FB923C]" aria-hidden="true" />
                  <span>{t.profile.streakLabel}</span>
                </div>
                <p className="mt-1.5 font-display text-2xl font-bold text-[#FAFAFA] tabular-nums">
                  {activeStreak}d
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.06] bg-[#09090B]/70 p-4">
                <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                  <Sparkles className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                  <span>{t.profile.dailyCapLabel}</span>
                </div>
                <p className="mt-1.5 font-display text-2xl font-bold text-[#FAFAFA] tabular-nums">
                  {activeDailyXp}/{XP_RULES.DAILY_WATCH_CAP}
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.06] bg-[#09090B]/70 p-4">
                <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                  <Trophy className="h-3.5 w-3.5 text-[#E11D48]" aria-hidden="true" />
                  <span>{t.profile.unlockedCountLabel}</span>
                </div>
                <p className="mt-1.5 font-display text-2xl font-bold text-[#FAFAFA] tabular-nums">
                  {activeBadges.length}/{ACHIEVEMENT_BADGES.length}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/[0.08] bg-[#121215] p-6">
            <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
              {t.profile.xpLogTitle}
            </h2>
            {localEvents.length === 0 ? (
              <p className="mt-4 text-sm text-[#A1A1AA]">
                {t.profile.xpLogEmpty}
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {localEvents.slice(0, 10).map((ev) => (
                  <li
                    key={ev.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#09090B]/70 px-4 py-3 text-xs"
                  >
                    <span className="truncate text-[#FAFAFA]">
                      {ev.label || ev.eventType}
                    </span>
                    <span className="shrink-0 font-semibold text-[#34D399] tabular-nums">
                      +{ev.amount} XP
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </TabsContent>

        {/* Tab 2: Badges, Borders & Title */}
        <TabsContent value="badges" className="space-y-6">
          <BorderGallerySection
            locale={locale}
            title={t.profile.bordersTitle}
            subtitle={t.profile.bordersSubtitle}
            filterLabels={{
              all: t.profile.filterAll,
              unlocked: t.profile.filterUnlocked,
              locked: t.profile.filterLocked,
            }}
            statusLabels={{
              equipped: t.profile.badgeEquipped,
              preview: t.profile.borderLockedPreview,
              locked: t.profile.badgeLocked,
            }}
            fallbackInitial={activeName}
            activeXp={activeXp}
            activeBadges={activeBadges}
            equippedBorderId={activeEquippedBorder}
            previewBorderId={previewBorderId}
            onSelectBorder={handleSelectBorder}
            onHoverBorder={setHoverBorderId}
          />

          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#121215] p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="text-xs text-[#A1A1AA]">{t.profile.equippedTitle}</p>
              <p className="text-sm font-semibold text-[#FAFAFA]">
                {equippedBadgeObj
                  ? getBadgeName(equippedBadgeObj, locale)
                  : t.profile.noTitleEquipped}
              </p>
              <p className="text-xs text-[#A1A1AA]">{t.profile.badgesSubtitle}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(["all", "unlocked", "locked"] as const).map((mode) => {
                const label =
                  mode === "all"
                    ? t.profile.filterAll
                    : mode === "unlocked"
                      ? t.profile.filterUnlocked
                      : t.profile.filterLocked;
                const active = badgeFilter === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setBadgeFilter(mode)}
                    className={cn(
                      "min-h-[36px] cursor-pointer rounded-full px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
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
            {filteredBadges.map((badge) => {
              const unlocked = activeBadges.includes(badge.id);
              const equipped = activeEquippedBadge === badge.id;

              return (
                <button
                  key={badge.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => handleToggleBadge(badge.id)}
                  className={cn(
                    "flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                    unlocked
                      ? equipped
                        ? "cursor-pointer border-[#F7F4EF] bg-[#17171B]"
                        : "cursor-pointer border-white/[0.08] bg-[#121215] hover:border-white/20"
                      : "cursor-not-allowed border-white/[0.05] bg-[#0B0B0E] opacity-55"
                  )}
                >
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#09090B]"
                    style={unlocked ? { color: badge.accent } : undefined}
                  >
                    {unlocked ? (
                      equipped ? (
                        <Check className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Award className="h-5 w-5" aria-hidden="true" />
                      )
                    ) : (
                      <Lock
                        className="h-4 w-4 text-[#71717A]"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#FAFAFA]">
                        {getBadgeName(badge, locale)}
                      </span>
                      <span className="text-[10px] font-medium text-[#A1A1AA]">
                        {equipped
                          ? t.profile.badgeEquipped
                          : unlocked
                            ? ""
                            : t.profile.badgeLocked}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#A1A1AA]">
                      {getBadgeDesc(badge, locale)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </TabsContent>

        {/* Tab 3: Profile Settings */}
        <TabsContent value="settings">
          <section className="max-w-2xl rounded-2xl border border-white/[0.08] bg-[#121215] p-6">
            <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
              {t.profile.editProfileTitle}
            </h2>
            <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="profile-name"
                  className="text-xs font-medium text-[#A1A1AA]"
                >
                  {t.profile.nameLabel}
                </label>
                <input
                  id="profile-name"
                  type="text"
                  maxLength={60}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 text-sm text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#F7F4EF]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-bio"
                  className="text-xs font-medium text-[#A1A1AA]"
                >
                  {t.profile.bioLabel}
                </label>
                <input
                  id="profile-bio"
                  type="text"
                  maxLength={180}
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 text-sm text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#F7F4EF]"
                />
              </div>

              <Button type="submit" size="sm">
                <Save className="h-4 w-4" aria-hidden="true" />
                {t.profile.saveProfile}
              </Button>
            </form>
          </section>
        </TabsContent>
      </Tabs>

      <ProfileCardDialog
        open={cardOpen}
        onOpenChange={setCardOpen}
        name={activeName}
        xp={activeXp}
        streakDays={activeStreak}
        equippedBadge={activeEquippedBadge}
        unlockedBadges={activeBadges}
      />
    </div>
  );
}
