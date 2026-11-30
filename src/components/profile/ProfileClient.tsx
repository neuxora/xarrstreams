"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Award,
  Check,
  Flame,
  ImageDown,
  Lock,
  LogOut,
  Save,
  Share2,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/layout/AuthProvider";
import { useI18n } from "@/components/layout/LanguageProvider";
import { AvatarWithBorder } from "@/components/profile/AvatarWithBorder";
import { ProfileCardDialog } from "@/components/profile/ProfileCardDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ACHIEVEMENT_BADGES,
  AVATAR_BORDERS,
  getBadgeById,
  getBadgeDesc,
  getBadgeName,
  getBorderById,
  getBorderName,
  getBorderUnlockLabel,
  getTierProgress,
  isBorderUnlocked,
  XP_RULES,
} from "@/lib/gamification";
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
  const searchParams = useSearchParams();
  const { locale, t } = useI18n();
  const { authenticated, configured, user, events, refreshUser, logout } =
    useAuth();

  const [mounted, setMounted] = React.useState(false);
  const [localProfile, setLocalProfile] = React.useState<LocalProfileState>(
    DEFAULT_LOCAL_PROFILE
  );
  const [localEvents, setLocalEvents] = React.useState<LocalXpEventItem[]>([]);

  const [nameInput, setNameInput] = React.useState("");
  const [usernameInput, setUsernameInput] = React.useState("");
  const [bioInput, setBioInput] = React.useState("");
  const [isPublicInput, setIsPublicInput] = React.useState(true);
  const [badgeFilter, setBadgeFilter] = React.useState<BadgeFilter>("all");
  const [previewBorderId, setPreviewBorderId] = React.useState<string | null>(
    null
  );
  const [saving, setSaving] = React.useState(false);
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

  React.useEffect(() => {
    const authError = searchParams.get("authError");
    const welcome = searchParams.get("welcome");
    if (welcome === "1") {
      toast.success(t.profile.welcomeToast);
    } else if (authError === "not_configured") {
      toast.error(t.profile.oauthNotConfigured);
    } else if (authError === "admin_required") {
      toast.error(t.profile.adminRequiredError);
    } else if (authError) {
      toast.error(`Auth error: ${authError}`);
    }
  }, [
    searchParams,
    t.profile.adminRequiredError,
    t.profile.oauthNotConfigured,
    t.profile.welcomeToast,
  ]);

  const activeName =
    authenticated && user ? user.name || "Viewer" : localProfile.name;
  const activeUsername =
    authenticated && user ? user.username || "" : localProfile.username;
  const activeBio = authenticated && user ? user.bio : localProfile.bio;
  const activeXp = authenticated && user ? user.xp : localProfile.xp;
  const activeDailyXp =
    authenticated && user ? user.dailyXp : localProfile.dailyXp;
  const activeStreak =
    authenticated && user ? user.streakDays : localProfile.streakDays;
  const activeEquippedBadge =
    authenticated && user ? user.equippedBadge : localProfile.equippedBadge;
  const activeEquippedBorder =
    authenticated && user ? user.equippedBorder : localProfile.equippedBorder;
  const activeBadges =
    authenticated && user
      ? user.unlockedBadges
      : localProfile.unlockedBadges;
  const activeIsAdmin = Boolean(authenticated && user?.isAdmin);
  const activeIsPublic =
    authenticated && user ? user.isPublic : localProfile.isPublic;
  const activeEvents = authenticated ? events : localEvents;

  React.useEffect(() => {
    setNameInput(activeName);
    setUsernameInput(activeUsername);
    setBioInput(activeBio);
    setIsPublicInput(activeIsPublic);
  }, [activeName, activeUsername, activeBio, activeIsPublic]);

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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authenticated) {
      saveLocalProfile({
        name: nameInput.trim() || "Guest Viewer",
        bio: bioInput.trim(),
      });
      toast.success(t.profile.profileSaved);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nameInput.trim(),
          username: usernameInput.trim().toLowerCase(),
          bio: bioInput.trim(),
          isPublic: isPublicInput,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || "Unable to update profile");
        return;
      }
      await refreshUser();
      toast.success(t.profile.profileSaved);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBadge = async (badgeId: string) => {
    if (!activeBadges.includes(badgeId)) return;
    const nextEquipped = activeEquippedBadge === badgeId ? null : badgeId;

    if (!authenticated) {
      saveLocalProfile({ equippedBadge: nextEquipped });
      toast.success(
        nextEquipped ? t.profile.badgeEquipped : t.profile.badgeUnequipped
      );
      return;
    }

    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ equippedBadge: nextEquipped }),
    });
    if (res.ok) {
      await refreshUser();
      toast.success(
        nextEquipped ? t.profile.badgeEquipped : t.profile.badgeUnequipped
      );
    }
  };

  const handleSelectBorder = async (
    borderId: string,
    unlocked: boolean
  ) => {
    if (!unlocked) {
      setPreviewBorderId((prev) => (prev === borderId ? null : borderId));
      return;
    }

    setPreviewBorderId(null);
    const nextBorder = activeEquippedBorder === borderId ? null : borderId;

    if (!authenticated) {
      saveLocalProfile({ equippedBorder: nextBorder });
      toast.success(
        nextBorder ? t.profile.borderEquipped : t.profile.borderCleared
      );
      return;
    }

    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ equippedBorder: nextBorder }),
    });
    if (res.ok) {
      await refreshUser();
      toast.success(
        nextBorder ? t.profile.borderEquipped : t.profile.borderCleared
      );
    }
  };

  const handleCopyPublicUrl = async () => {
    if (!activeUsername) return;
    try {
      const url = `${window.location.origin}/u/${activeUsername}`;
      await navigator.clipboard.writeText(url);
      toast.success(t.profile.publicUrlCopied);
    } catch {
      toast.error(t.watch.linkCopyFailed);
    }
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
      {!authenticated && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E11D48]/30 bg-[#E11D48]/10 p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#FAFAFA]">
              {t.profile.guestBannerTitle}
            </p>
            <p className="text-xs text-[#D4D4D8]">{t.profile.guestBannerDesc}</p>
            {!configured && (
              <p className="text-[11px] text-[#FDA4AF]">
                {t.profile.oauthNotConfigured}
              </p>
            )}
          </div>

          <Button asChild size="sm" className="shrink-0">
            <a href="/api/auth/google">{t.profile.signInGoogle}</a>
          </Button>
        </div>
      )}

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
              src={authenticated ? user?.image : null}
              alt={activeName}
              fallbackInitial={activeName}
              tierColor={tierProgress.tier.color}
              borderId={previewBorderId ?? activeEquippedBorder}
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

                {authenticated && user?.isAdmin && (
                  <Badge variant="live">
                    <Shield className="mr-1 h-3 w-3" aria-hidden="true" />
                    Admin
                  </Badge>
                )}
              </div>

              <h1 className="font-display text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-3xl">
                {activeName}
              </h1>

              <p className="max-w-xl text-xs leading-relaxed text-[#A1A1AA]">
                {authenticated && activeUsername
                  ? `@${activeUsername}`
                  : t.profile.profileTitle}
                {activeBio ? ` · ${activeBio}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {authenticated && user?.isAdmin && (
              <Button asChild size="sm">
                <Link href="/admin" prefetch={false}>
                  <Shield className="h-4 w-4" aria-hidden="true" />
                  {t.profile.adminPanel}
                </Link>
              </Button>
            )}

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setCardOpen(true)}
            >
              <ImageDown className="h-4 w-4" aria-hidden="true" />
              {t.profile.downloadRankCard}
            </Button>

            {authenticated && activeUsername && activeIsPublic && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyPublicUrl}
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                {t.profile.sharePublicUrl}
              </Button>
            )}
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
        <TabsList className="flex-wrap">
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
            {activeEvents.length === 0 ? (
              <p className="mt-4 text-sm text-[#A1A1AA]">
                {t.profile.xpLogEmpty}
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {activeEvents.slice(0, 10).map((ev) => (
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
          <section className="space-y-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
                {t.profile.bordersTitle}
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                {t.profile.bordersSubtitle}
              </p>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {AVATAR_BORDERS.map((border) => {
                const unlocked = isBorderUnlocked(border, {
                  xp: activeXp,
                  unlockedBadges: activeBadges,
                  isAdmin: activeIsAdmin,
                });
                const equipped = activeEquippedBorder === border.id;
                const previewing = previewBorderId === border.id;

                return (
                  <button
                    key={border.id}
                    type="button"
                    onClick={() => void handleSelectBorder(border.id, unlocked)}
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
                      src={authenticated ? user?.image : null}
                      alt={getBorderName(border, locale)}
                      fallbackInitial={activeName}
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
                            ? t.profile.badgeEquipped
                            : previewing
                              ? t.profile.borderLockedPreview
                              : !unlocked
                                ? t.profile.badgeLocked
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
                  onClick={() => void handleToggleBadge(badge.id)}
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

              {authenticated && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-username"
                    className="text-xs font-medium text-[#A1A1AA]"
                  >
                    {t.profile.usernameLabel}
                  </label>
                  <input
                    id="profile-username"
                    type="text"
                    maxLength={24}
                    value={usernameInput}
                    onChange={(e) =>
                      setUsernameInput(e.target.value.toLowerCase())
                    }
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 text-sm text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#F7F4EF]"
                  />
                  {usernameInput && (
                    <p className="text-[11px] text-[#71717A]">
                      {t.profile.publicUrlPreview} xarrstreams.neuxie.my.id/u/
                      {usernameInput}
                    </p>
                  )}
                </div>
              )}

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

              {authenticated && (
                <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#D4D4D8]">
                  <input
                    type="checkbox"
                    checked={isPublicInput}
                    onChange={(e) => setIsPublicInput(e.target.checked)}
                    className="h-4 w-4 rounded border-white/20 bg-[#09090B] accent-[#E11D48]"
                  />
                  <span>{t.profile.publicToggleLabel}</span>
                </label>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button type="submit" size="sm" disabled={saving}>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {saving ? t.profile.savingProfile : t.profile.saveProfile}
                </Button>

                {authenticated && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void logout()}
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    {t.profile.signOut}
                  </Button>
                )}
              </div>
            </form>
          </section>
        </TabsContent>
      </Tabs>

      <ProfileCardDialog
        open={cardOpen}
        onOpenChange={setCardOpen}
        name={activeName}
        username={activeUsername || "guest"}
        xp={activeXp}
        streakDays={activeStreak}
        equippedBadge={activeEquippedBadge}
        unlockedBadges={activeBadges}
      />
    </div>
  );
}
