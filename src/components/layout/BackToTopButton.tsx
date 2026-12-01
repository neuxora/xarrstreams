"use client";

import * as React from "react";
import { ArrowUp } from "lucide-react";
import { useI18n } from "@/components/layout/LanguageProvider";
import { cn } from "@/lib/utils";

export function BackToTopButton() {
  const { locale } = useI18n();
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 520);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleClick = () => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={locale === "id" ? "Kembali ke atas" : "Back to top"}
      className={cn(
        "fixed bottom-[calc(env(safe-area-inset-bottom)+4.75rem)] right-3 z-40 inline-flex h-10 w-10 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/[0.14] bg-[#121215]/85 text-xs font-medium text-[#FAFAFA] shadow-lg backdrop-blur-xl transition-all duration-200 hover:border-white/30 hover:bg-[#1E1E24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] sm:bottom-24 sm:right-6 sm:w-auto sm:px-3.5",
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0"
      )}
    >
      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
      <span className="hidden sm:inline">
        {locale === "id" ? "Ke Atas" : "Top"}
      </span>
    </button>
  );
}
