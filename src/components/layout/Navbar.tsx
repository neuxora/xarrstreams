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
  getUserSettings,
  saveUserSettings,
} from "@/lib/storage";
import { BackupControls } from "@/components/media/BackupControls";
import type { UserSettings } from "@/types/media";

export const OPEN_COMMAND_EVENT = "xarrstreams:open-command";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/movies", label: "Movies", icon: Clapperboard },
  { href: "/tv", label: "TV", icon: Tv },
  { href: "/anime", label: "Anime", icon: Compass },
  { href: "/discover", label: "Discover", icon: SlidersHorizontal },
  { href: "/my-list", label: "My List", icon: Bookmark },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [settings, setSettings] = React.useState<UserSettings>(DEFAULT_SETTINGS);
  const [installPrompt, setInstallPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);

  React.useEffect(() => {
    setSettings(getUserSettings());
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
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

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
    toast.success("Preferences updated");
  };

  return (
    <>
      {/* Minimal floating top corners — zero full-width bar for full-bleed Hero */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-4 py-4 sm:px-8">
        <Link
          href="/"
          prefetch={false}
          className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-[#09090B]/70 px-3.5 py-1.5 backdrop-blur-xl border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors hover:bg-[#121215]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
          aria-label="XarrStreams Home"
        >
          <img
            src="/icon-192-transparent.png"
            alt="XarrStreams"
            width={26}
            height={26}
            className="h-6.5 w-6.5 rounded-md object-contain"
          />
          <span className="font-display text-sm font-semibold tracking-tight text-[#FAFAFA]">
            XarrStreams
          </span>
        </Link>

        <div className="pointer-events-auto flex items-center gap-2">
          {installPrompt && (
            <button
              type="button"
              onClick={() => void handleInstallApp()}
              aria-label="Install XarrStreams app"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#F7F4EF] px-3.5 py-2 text-xs font-semibold text-[#09090B] shadow-lg transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Install App</span>
            </button>
          )}

          <button
            type="button"
            onClick={openSearch}
            aria-label="Open command search"
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-[#09090B]/70 px-4 py-2 text-xs font-medium text-[#FAFAFA] backdrop-blur-xl border border-white/[0.12] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors hover:bg-[#1E1E24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] cursor-pointer"
          >
            <Search className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
            <span className="hidden sm:inline text-[#A1A1AA]">Search</span>
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[#FAFAFA]">
              ⌘K
            </kbd>
          </button>
        </div>
      </header>

      {/* Floating Bottom Pill Dock (NO 3-line hamburger menu) */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 max-w-[calc(100vw-1rem)]"
      >
        <div className="flex items-center gap-1 rounded-full bg-[#0B0E14]/90 p-1.5 backdrop-blur-xl border border-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_20px_40px_rgba(0,0,0,0.75)] overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                  active
                    ? "bg-[#F7F4EF] text-[#09090B] shadow-sm"
                    : "text-[#A1A1AA] hover:bg-white/[0.08] hover:text-[#FAFAFA]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className="hidden md:inline">{item.label}</span>
              </Link>
            );
          })}

          <div
            aria-hidden="true"
            className="mx-0.5 h-5 w-px shrink-0 bg-white/15"
          />

          <button
            type="button"
            onClick={openSearch}
            aria-label="Search catalog"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#A1A1AA] transition-colors hover:bg-white/[0.08] hover:text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] cursor-pointer"
          >
            <Search className="h-4 w-4" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Player settings"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#A1A1AA] transition-colors hover:bg-white/[0.08] hover:text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] cursor-pointer"
          >
            <Settings className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </nav>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Playback & Display Settings</DialogTitle>
            <DialogDescription>
              Customize your XarrStreams viewing atmosphere and subtitle defaults.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 pt-2">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#1E1E24]/70 p-4">
              <div>
                <p className="text-sm font-medium text-[#FAFAFA]">
                  Ambient Cinema Glow
                </p>
                <p className="text-xs text-[#A1A1AA]">
                  Soft backdrop glow behind the 16:9 video player.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.ambientGlow}
                aria-label="Toggle Ambient Cinema Glow"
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
                Default Subtitle Language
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
                Backup &amp; Restore Data
              </p>
              <p className="text-xs text-[#A1A1AA]">
                Export or merge your My List and Continue Watching history across devices.
              </p>
              <BackupControls />
            </div>

            {installPrompt && (
              <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#1E1E24]/70 p-4">
                <div>
                  <p className="text-sm font-medium text-[#FAFAFA]">
                    Install XarrStreams App
                  </p>
                  <p className="text-xs text-[#A1A1AA]">
                    Launch directly from your home screen in standalone mode.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleInstallApp()}
                >
                  <Download className="h-4 w-4" />
                  Install
                </Button>
              </div>
            )}

            <div className="rounded-xl border border-white/[0.08] bg-[#09090B]/80 p-4 text-xs leading-relaxed text-[#A1A1AA]">
              <p className="font-medium text-[#FAFAFA]">
                Ad-Free Viewing Tips
              </p>
              <p className="mt-1">
                To eliminate third-party player ads, try alternate servers with
                Popup Shield ON, enable Private DNS{" "}
                <span className="font-mono text-[#FAFAFA]">dns.adguard-dns.com</span>,
                or watch inside a browser with built-in ad blocking such as Brave.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
