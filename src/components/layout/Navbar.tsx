import * as React from "react";
import Link from "@/components/ui/link";
import { Download } from "lucide-react";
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
import { useI18n } from "@/components/layout/LanguageProvider";
import { AvatarWithBorder } from "@/components/profile/AvatarWithBorder";
import { Dock } from "@/components/layout/Dock";
import { getTierProgress } from "@/lib/gamification";
import { MESSAGES } from "@/lib/i18n";
import type { AppLocale, UserSettings } from "@/types/media";

export const OPEN_COMMAND_EVENT = "xarrstreams:open-command";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function Navbar() {
  const { locale, setLocale, t } = useI18n();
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

  const navTier = getTierProgress(localXp);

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
      {/* Logo saja, di tengah, ikut tergulir bersama halaman. Navigasi ada di dock. */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-[35] flex justify-center px-4 pt-4">
        <Link
          href="/"
          aria-label="XarrStreams Home"
          className="pointer-events-auto inline-flex min-h-11 items-center gap-2.5 rounded-xl px-2 font-display text-[27px] font-bold leading-none tracking-[-0.03em] text-[#FAFAFA] [text-shadow:0_1px_10px_rgb(0_0_0/0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
        >
          <img
            src="/icon-192-transparent.png"
            alt=""
            width={36}
            height={36}
            className="h-9 w-9 object-contain"
          />
          XarrStreams
        </Link>
      </header>

      <Dock
        avatar={
          <AvatarWithBorder
            tierColor={navTier.tier.color}
            borderId={localBorder}
            size="xs"
            className="h-7 w-7 shrink-0"
          />
        }
        level={navTier.level}
        onSearch={openSearch}
        onSettings={() => setSettingsOpen(true)}
        onInstall={installPrompt ? () => void handleInstallApp() : undefined}
      />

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
