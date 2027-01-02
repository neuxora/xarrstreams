import * as React from "react";
import {
  Bookmark,
  Clapperboard,
  Compass,
  Download,
  Ellipsis,
  Home,
  Search,
  Settings,
  SlidersHorizontal,
  Tv,
} from "lucide-react";
import Link from "@/components/ui/link";
import { usePathname } from "@/lib/navigation";
import { useI18n } from "@/components/layout/LanguageProvider";
import { dockGlass } from "@/components/layout/dock-glass";

/** `tucked`: di ponsel pindah ke panel "Lainnya". */
const PLACES = [
  { href: "/", key: "home", icon: Home },
  { href: "/movies", key: "movies", icon: Clapperboard },
  { href: "/tv", key: "tv", icon: Tv },
  { href: "/anime", key: "anime", icon: Compass },
  { href: "/discover", key: "discover", icon: SlidersHorizontal, tucked: true },
  { href: "/my-list", key: "myList", icon: Bookmark, tucked: true },
] as const;

interface DockProps {
  avatar: React.ReactNode;
  level: number;
  onSearch: () => void;
  onSettings: () => void;
  onInstall?: () => void;
}

export function Dock({ avatar, level, onSearch, onSettings, onInstall }: DockProps) {
  const pathname = usePathname();
  const { t } = useI18n();
  const slot = React.useRef<HTMLDivElement>(null);
  const bar = React.useRef<HTMLElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const glass = React.useRef<ReturnType<typeof dockGlass> | null>(null);
  const arrived = React.useRef(0);
  const at = PLACES.findIndex(({ href }) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
  );

  React.useEffect(() => {
    if (!bar.current) return;
    glass.current = dockGlass(bar.current);
    return () => glass.current?.stop();
  }, []);

  React.useEffect(() => glass.current?.flow(at), [at]);

  React.useEffect(() => {
    arrived.current = performance.now();
    panel.current?.hidePopover();
  }, [pathname]);

  // Dock menyingkir selama halaman digulir dan kembali saat gulirannya berhenti.
  React.useEffect(() => {
    let rest = 0;
    const onScroll = () => {
      const el = slot.current;
      // Halaman baru mulai dari atas; itu bukan guliran pengunjung.
      if (!el || performance.now() - arrived.current < 400) return;
      panel.current?.hidePopover();
      if (!el.querySelector(":focus-visible")) el.dataset.away = "";
      window.clearTimeout(rest);
      rest = window.setTimeout(() => delete el.dataset.away, 350);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(rest);
    };
  }, []);

  const leave = (then?: () => void) => () => {
    panel.current?.hidePopover();
    then?.();
  };

  return (
    <div ref={slot} className="dock-slot">
      <nav ref={bar} className="page-dock" aria-label="Primary navigation">
        <Glass />
        {PLACES.map(({ href, key, icon: Icon, ...place }, i) => (
          <Link
            key={href}
            href={href}
            className="dock-go"
            data-tucked={"tucked" in place || undefined}
            aria-current={i === at ? "page" : undefined}
          >
            <Icon strokeWidth={1.75} aria-hidden="true" />
            <span>{t.nav[key]}</span>
          </Link>
        ))}
        <span aria-hidden="true" className="dock-rule" />
        <button
          type="button"
          className="dock-aid"
          onClick={onSearch}
          aria-label={t.nav.openSearchLabel}
          title={`${t.nav.search} (Ctrl K)`}
        >
          <Search strokeWidth={1.75} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="dock-aid"
          popoverTarget="dock-panel"
          aria-label={t.nav.profileMenu}
        >
          {avatar}
        </button>
        <button type="button" className="dock-go dock-more" popoverTarget="dock-panel">
          <Ellipsis strokeWidth={1.75} aria-hidden="true" />
          <span>{t.nav.more}</span>
        </button>
      </nav>

      <div ref={panel} id="dock-panel" popover="auto" className="dock-panel">
        {PLACES.map(
          ({ href, key, icon: Icon, ...place }, i) =>
            "tucked" in place && (
              <Link
                key={href}
                href={href}
                data-phone
                aria-current={i === at ? "page" : undefined}
                onClick={leave()}
              >
                <Icon strokeWidth={1.75} aria-hidden="true" />
                {t.nav[key]}
              </Link>
            )
        )}
        <button type="button" data-phone onClick={leave(onSearch)}>
          <Search strokeWidth={1.75} aria-hidden="true" />
          {t.nav.search}
        </button>
        <Link href="/profile" onClick={leave()}>
          {avatar}
          {t.profile.profileTitle}
          <span className="ml-auto text-[#B4B4BD] tabular-nums">{`Lv.${level}`}</span>
        </Link>
        <button type="button" onClick={leave(onSettings)}>
          <Settings strokeWidth={1.75} aria-hidden="true" />
          {t.nav.settings}
        </button>
        {onInstall && (
          <button type="button" onClick={leave(onInstall)}>
            <Download strokeWidth={1.75} aria-hidden="true" />
            {t.nav.installApp}
          </button>
        )}
      </div>
    </div>
  );
}

/** Jangan beri filter, opacity, atau mask pada pembungkusnya: kacanya jadi tidak bisa melihat halaman di belakang. */
function Glass() {
  const bend = (id: string) => (
    <filter
      id={id}
      filterUnits="userSpaceOnUse"
      primitiveUnits="userSpaceOnUse"
      colorInterpolationFilters="sRGB"
    >
      <feImage result="map" preserveAspectRatio="none" />
      <feDisplacementMap
        in="SourceGraphic"
        in2="map"
        xChannelSelector="R"
        yChannelSelector="G"
      />
    </filter>
  );
  return (
    <>
      <svg className="dock-light dock-shade" aria-hidden="true">
        <defs>
          <filter id="dock-soft" x="-20%" y="-60%" width="140%" height="260%">
            <feGaussianBlur stdDeviation="11" />
          </filter>
          {bend("dock-bend-bar")}
          {bend("dock-bend-drop")}
        </defs>
        <path transform="translate(0 12)" filter="url(#dock-soft)" />
      </svg>
      <span aria-hidden="true" className="dock-pane" />
      <svg className="dock-light dock-rim" aria-hidden="true">
        <defs>
          <linearGradient id="dock-glint" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#fff" stopOpacity="0.75" />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.6" />
          </linearGradient>
          <clipPath id="dock-inside">
            <path />
          </clipPath>
        </defs>
        <g clipPath="url(#dock-inside)">
          <path stroke="url(#dock-glint)" strokeWidth="2.5" />
        </g>
        <path stroke="rgb(255 255 255 / 0.1)" strokeWidth="0.75" />
      </svg>
      <span aria-hidden="true" className="dock-drop" />
    </>
  );
}
