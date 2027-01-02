import * as React from "react";
import useEmblaCarousel from "embla-carousel-react";
import type { MediaItem } from "@/types/media";

export const REEL_START = 2;

/** Posisi poster pada jarak d dari tengah; d pecahan saat rak sedang diputar. */
function pose(d: number): React.CSSProperties {
  const away = Math.abs(d);
  const side = Math.sign(d);
  const near = Math.min(away, 1);
  const far = Math.max(0, away - 1);
  // Embla sudah menggeser tiap poster sejauh 62% lebarnya; sisanya ditambah di sini.
  const shift = side * (near * 76 + far * 50) - d * 62;
  return {
    transform: `translate(-50%, -50%) translateX(${shift.toFixed(2)}%) translateZ(${(-near * 190 - far * 60).toFixed(1)}px) rotateY(${(-side * near * 38).toFixed(2)}deg)`,
    filter: `brightness(${Math.max(0.3, 1 - away * 0.24).toFixed(3)})`,
    visibility: away > 6 ? "hidden" : "visible",
  };
}

interface PosterReelProps {
  items: MediaItem[];
  label: string;
  onCenter: (index: number) => void;
  onOpen: (item: MediaItem) => void;
}

/** Rak poster 3D. Beri `key` baru saat isinya berganti supaya poster dibagikan ulang. */
export function PosterReel({ items, label, onCenter, onOpen }: PosterReelProps) {
  const start = Math.min(REEL_START, items.length - 1);
  const [viewportRef, embla] = useEmblaCarousel({
    align: "center",
    containScroll: false,
    startIndex: start,
    skipSnaps: true,
  });
  const posters = React.useRef<(HTMLButtonElement | null)[]>([]);

  React.useEffect(() => {
    if (!embla) return;
    const place = () => {
      const last = embla.scrollSnapList().length - 1;
      const at = embla.scrollProgress() * last;
      posters.current.forEach((poster, index) => {
        if (poster) Object.assign(poster.style, pose(index - at));
      });
    };
    const center = () => onCenter(embla.selectedScrollSnap());
    place();
    embla.on("scroll", place).on("reInit", place).on("select", center);
    return () => {
      embla.off("scroll", place).off("reInit", place).off("select", center);
    };
  }, [embla, onCenter]);

  // Gulir tegak tetap menggulir halaman; hanya gulir mendatar yang memutar rak.
  React.useEffect(() => {
    const node = embla?.rootNode();
    if (!embla || !node) return;
    let last = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (e.timeStamp - last < 140) return;
      last = e.timeStamp;
      if (e.deltaX > 0) embla.scrollNext();
      else embla.scrollPrev();
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [embla]);

  const jump = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <div
      ref={viewportRef}
      tabIndex={0}
      role="group"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") embla?.scrollNext(jump());
        else if (e.key === "ArrowLeft") embla?.scrollPrev(jump());
        else if (e.key === "Enter" && e.target === e.currentTarget && embla) {
          onOpen(items[embla.selectedScrollSnap()]);
        } else return;
        e.preventDefault();
      }}
      className="reel"
    >
      <ul
        className="reel-track"
        style={{
          transform: `translate3d(calc(50vw - ${start + 0.5} * var(--reel-step)), 0, 0)`,
        }}
      >
        {items.map((item, index) => (
          <li key={item.key} className="reel-slot">
            <button
              ref={(node) => {
                posters.current[index] = node;
              }}
              type="button"
              tabIndex={-1}
              aria-label={`${item.title}${item.year ? `, ${item.year}` : ""}`}
              onClick={() => {
                if (!embla || embla.selectedScrollSnap() === index) onOpen(item);
                else embla.scrollTo(index, jump());
              }}
              className="reel-poster"
              style={
                {
                  ...pose(index - start),
                  "--i": Math.min(6, Math.abs(index - start)),
                } as React.CSSProperties
              }
            >
              {item.posterUrl ? (
                <img
                  src={item.posterUrl}
                  alt=""
                  width={500}
                  height={750}
                  draggable={false}
                  loading={index < 8 ? undefined : "lazy"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full items-end p-4 text-left font-display text-xl font-semibold text-[#FAFAFA]">
                  {item.title}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
