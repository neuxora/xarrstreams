"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  Clapperboard,
  Compass,
  Download,
  Home,
  Search,
  Settings,
  SlidersHorizontal,
  Tv,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DEFAULT_SETTINGS,
  getLocalProfile,
  getUserSettings,
  saveUserSettings,
  STORAGE_SYNC_EVENT,
} from "@/lib/storage";
import { BackupControls } from "@/components/media/BackupControls";
import { useAuth } from "@/components/layout/AuthProvider";
import { useI18n } from "@/components/layout/LanguageProvider";
import { AvatarWithBorder } from "@/components/profile/AvatarWithBorder";
import { getTierProgress } from "@/lib/gamification";
import { MESSAGES } from "@/lib/i18n";
import type { AppLocale, UserSettings } from "@/types/media";

export const OPEN_COMMAND_EVENT = "xarrstreams:open-command";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const NAV_ITEMS = [
  { href: "/", key: "home", icon: Home },
  { href: "/movies", key: "movies", icon: Clapperboard },
  { href: "/tv", key: "tv", icon: Tv },
  { href: "/anime", key: "anime", icon: Compass },
  { href: "/discover", key: "discover", icon: SlidersHorizontal },
  { href: "/my-list", key: "myList", icon: Bookmark },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const { locale, setLocale, t } = useI18n();
  const { authenticated, user } = useAuth();
  const [localXp, setLocalXp] = React.useState(0);
  const [localBorder, setLocalBorder] = React.useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [settings, setSettings] = React.useState<UserSettings>(DEFAULT_SETTINGS);
  const [installPrompt, setInstallPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);

  React.useEffect(() => {
    setSettings(getUserSettings());
    const syncXp = () => {
      const p = getLocalProfile();
      setLocalXp(p.xp);
      setLocalBorder(p.equippedBorder);
    };
    syncXp();
    window.addEventListener(STORAGE_SYNC_EVENT, syncXp);
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener(STORAGE_SYNC_EVENT, syncXp);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const navTier = getTierProgress(authenticated && user ? user.xp : localXp);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const res = await installPrompt.userChoice;
    if (res.outcome === "accepted") {
      setInstallPrompt(null);
      toast.success("XarrStreams added to your device");
    }
  };

  const openSearch = () => {
    window.dispatchEvent(new CustomEvent(OPEN_COMMAND_EVENT));
  };

  const updateSettings = (patch: Partial<UserSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveUserSettings(next);
    toast.success(t.settings.preferencesUpdated);
  };

  return (
    <>
      {/* Minimal floating top corners with soft top scrim for scroll legibility */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-2 bg-gradient-to-b from-[#09090B]/80 via-[#09090B]/30 to-transparent px-3 py-3 sm:px-8 sm:py-4">
        <Link
          href="/"
          prefetch={false}
          className="pointer-events-auto inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full border border-white/[0.1] bg-[#09090B]/70 px-3 py-1.5 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors hover:bg-[#121215]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] sm:min-h-[44px] sm:gap-2.5 sm:px-3.5"
          aria-label="XarrStreams Home"
        >
          <img
            src="/icon-192-transparent.png"
            alt="XarrStreams"
            width={24}
            height={24}
            className="h-6 w-6 rounded-md object-contain sm:h-6.5 sm:w-6.5"
          />
          <span className="font-display text-sm font-semibold tracking-tight text-[#FAFAFA]">
            XarrStreams
          </span>
        </Link>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          {installPrompt && (
            <button
              type="button"
              onClick={() => void handleInstallApp()}
              aria-label={t.nav.installApp}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#F7F4EF] px-3 py-2 text-xs font-semibold text-[#09090B] shadow-lg transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] cursor-pointer sm:min-h-[44px] sm:px-3.5"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">{t.nav.installApp}</span>
            </button>
          )}

          <button
            type="button"
            onClick={openSearch}
            aria-label={t.nav.openSearchLabel}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/[0.12] bg-[#09090B]/70 px-3 py-2 text-xs font-medium text-[#FAFAFA] backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors hover:bg-[#1E1E24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] cursor-pointer sm:min-h-[44px] sm:gap-2.5 sm:px-4"
          >
            <Search className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
            <span className="hidden text-[#A1A1AA] sm:inline">
              {t.nav.search}
            </span>
            <kbd className="hidden rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] tracking-[0.18em] text-[#FAFAFA] sm:inline-block">
              ⌘K
            </kbd>
          </button>

          <Link
            href="/profile"
            prefetch={false}
            aria-label={t.profile.profileTitle}
            className="inline-flex h-[42px] w-[42px] items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-[#09090B]/70 p-0 text-xs font-medium text-[#FAFAFA] backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors hover:bg-[#1E1E24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] sm:h-auto sm:min-h-[44px] sm:w-auto sm:px-3 sm:py-1.5"
          >
            <AvatarWithBorder
              src={authenticated ? user?.image : null}
              alt={user?.name || "Profile"}
              fallbackInitial={authenticated ? user?.name || user?.email : undefined}
              tierColor={navTier.tier.color}
              borderId={authenticated && user ? user.equippedBorder : localBorder}
              size="xs"
            />
            <span className="hidden tabular-nums sm:inline">
              {authenticated && user?.name
                ? user.name.split(" ")[0]
                : `Lv.${navTier.level}`}
            </span>
          </Link>
        </div>
      </header>

      {/* Floating Bottom Pill Dock (NO 3-line hamburger menu) */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-40 max-w-[calc(100vw-0.75rem)] -translate-x-1/2 sm:bottom-4"
      >
        <div className="flex items-center gap-0.5 rounded-full border border-white/[0.14] bg-[#0B0E14]/90 p-1 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_20px_40px_rgba(0,0,0,0.75)] sm:gap-1 sm:p-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const label = t.nav[item.key];
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-[44px] min-w-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] sm:min-h-[44px] sm:min-w-[44px] sm:px-3",
                  active
                    ? "bg-[#F7F4EF] text-[#09090B] shadow-sm"
                    : "text-[#A1A1AA] hover:bg-white/[0.08] hover:text-[#FAFAFA]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className="hidden md:inline">{label}</span>
              </Link>
            );
          })}

          <div
            aria-hidden="true"
            className="mx-0.5 h-4 w-px shrink-0 bg-white/15 sm:h-5"
          />

          <button
            type="button"
            onClick={openSearch}
            aria-label={t.nav.openSearchLabel}
            className="inline-flex min-h-[44px] min-w-[40px] shrink-0 items-center justify-center rounded-full text-[#A1A1AA] transition-colors hover:bg-white/[0.08] hover:text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] cursor-pointer sm:min-h-[44px] sm:min-w-[44px]"
          >
            <Search className="h-4 w-4" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={t.nav.settingsLabel}
            className="inline-flex min-h-[44px] min-w-[40px] shrink-0 items-center justify-center rounded-full text-[#A1A1AA] transition-colors hover:bg-white/[0.08] hover:text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] cursor-pointer sm:min-h-[44px] sm:min-w-[44px]"
          >
            <Settings className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </nav>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.settings.title}</DialogTitle>
            <DialogDescription>{t.settings.description}</DialogDescription>
          </DialogHeader>

          <div className="space-y-5 pt-2">
            <div className="space-y-2">
              <label
                htmlFor="interface-lang-select"
                className="text-sm font-medium text-[#FAFAFA]"
              >
                {t.settings.languageLabel}
              </label>
              <Select
                value={locale}
                onValueChange={(value) => {
                  const nextLocale: AppLocale = value === "en" ? "en" : "id";
                  setLocale(nextLocale);
                  setSettings((prev) => ({ ...prev, locale: nextLocale }));
                  toast.success(MESSAGES[nextLocale].settings.preferencesUpdated);
                }}
              >
                <SelectTrigger id="interface-lang-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="id">
                    {t.settings.languageIndonesian}
                  </SelectItem>
                  <SelectItem value="en">
                    {t.settings.languageEnglish}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#1E1E24]/70 p-4">
              <div>
                <p className="text-sm font-medium text-[#FAFAFA]">
                  {t.settings.autoplayTitle}
                </p>
                <p className="text-xs text-[#A1A1AA]">
                  {t.settings.autoplayDesc}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.autoplay}
                aria-label={t.settings.autoplayTitle}
                onClick={() => updateSettings({ autoplay: !settings.autoplay })}
                className={cn(
                  "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                  settings.autoplay ? "bg-[#F7F4EF]" : "bg-[#09090B]"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-5 w-5 rounded-full transition-transform",
                    settings.autoplay
                      ? "translate-x-6 bg-[#09090B]"
                      : "translate-x-1 bg-[#A1A1AA]"
                  )}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#1E1E24]/70 p-4">
              <div>
                <p className="text-sm font-medium text-[#FAFAFA]">
                  {t.settings.ambientGlowTitle}
                </p>
                <p className="text-xs text-[#A1A1AA]">
                  {t.settings.ambientGlowDesc}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.ambientGlow}
                aria-label={t.settings.ambientGlowTitle}
                onClick={() =>
                  updateSettings({ ambientGlow: !settings.ambientGlow })
                }
                className={cn(
                  "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                  settings.ambientGlow ? "bg-[#F7F4EF]" : "bg-[#09090B]"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-5 w-5 rounded-full transition-transform",
                    settings.ambientGlow
                      ? "translate-x-6 bg-[#09090B]"
                      : "translate-x-1 bg-[#A1A1AA]"
                  )}
                />
              </button>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="default-sub-select"
                className="text-sm font-medium text-[#FAFAFA]"
              >
                {t.settings.defaultSubLabel}
              </label>
              <Select
                value={settings.defaultSub}
                onValueChange={(value) => updateSettings({ defaultSub: value })}
              >
                <SelectTrigger id="default-sub-select">
                  <SelectValue placeholder="Select subtitle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="id">Indonesian (id)</SelectItem>
                  <SelectItem value="en">English (en)</SelectItem>
                  <SelectItem value="ms">Malay (ms)</SelectItem>
                  <SelectItem value="ja">Japanese (ja)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#1E1E24]/50 p-4">
              <p className="text-sm font-medium text-[#FAFAFA]">
                {t.settings.backupTitle}
              </p>
              <p className="text-xs text-[#A1A1AA]">
                {t.settings.backupDesc}
              </p>
              <BackupControls />
            </div>

            {installPrompt && (
              <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#1E1E24]/70 p-4">
                <div>
                  <p className="text-sm font-medium text-[#FAFAFA]">
                    {t.settings.installTitle}
                  </p>
                  <p className="text-xs text-[#A1A1AA]">
                    {t.settings.installDesc}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleInstallApp()}
                >
                  <Download className="h-4 w-4" />
                  {t.settings.installButton}
                </Button>
              </div>
            )}

            <div className="rounded-xl border border-white/[0.08] bg-[#09090B]/80 p-4 text-xs leading-relaxed text-[#A1A1AA]">
              <p className="font-medium text-[#FAFAFA]">
                {t.settings.adFreeTitle}
              </p>
              <p className="mt-1">
                {t.settings.adFreeDescPrefix}{" "}
                <span className="font-mono text-[#FAFAFA]">dns.adguard-dns.com</span>,{" "}
                {t.settings.adFreeDescSuffix}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
