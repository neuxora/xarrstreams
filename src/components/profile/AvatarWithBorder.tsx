"use client";

import * as React from "react";
import { User as UserIcon } from "lucide-react";
import { getBorderById } from "@/lib/gamification";
import { cn } from "@/lib/utils";

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_CLASSES: Record<AvatarSize, { box: string; icon: string }> = {
  xs: { box: "h-6 w-6 text-[10px]", icon: "h-3.5 w-3.5" },
  sm: { box: "h-11 w-11 text-sm", icon: "h-5 w-5" },
  md: { box: "h-14 w-14 text-base", icon: "h-6 w-6" },
  lg: { box: "h-20 w-20 text-2xl", icon: "h-8 w-8" },
  xl: { box: "h-22 w-22 text-2xl", icon: "h-9 w-9" },
};

interface AvatarWithBorderProps {
  src?: string | null;
  alt: string;
  fallbackInitial?: string;
  tierColor: string;
  borderId?: string | null;
  size?: AvatarSize;
  className?: string;
}

export function AvatarWithBorder({
  src,
  alt,
  fallbackInitial,
  tierColor,
  borderId,
  size = "md",
  className,
}: AvatarWithBorderProps) {
  const [reducedMotion, setReducedMotion] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const border = getBorderById(borderId);
  const sizeSpec = SIZE_CLASSES[size];

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full",
        sizeSpec.box,
        className
      )}
    >
      <span
        className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#09090B] font-bold text-[#FAFAFA]"
        style={
          border ? undefined : { boxShadow: `0 0 0 2.5px ${tierColor}` }
        }
      >
        {src ? (
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : fallbackInitial ? (
          <span>{fallbackInitial.slice(0, 1).toUpperCase()}</span>
        ) : (
          <UserIcon
            className={cn("text-[#A1A1AA]", sizeSpec.icon)}
            aria-hidden="true"
          />
        )}
      </span>

      {border &&
        (reducedMotion ? (
          <img
            src={border.staticUrl}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[142%] w-[142%] max-w-none -translate-x-1/2 -translate-y-1/2 select-none object-contain mix-blend-screen"
          />
        ) : (
          <picture>
            <source srcSet={border.webpUrl} type="image/webp" />
            <img
              src={border.gifUrl}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[142%] w-[142%] max-w-none -translate-x-1/2 -translate-y-1/2 select-none object-contain mix-blend-screen"
            />
          </picture>
        ))}
    </span>
  );
}
