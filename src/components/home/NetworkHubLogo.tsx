import { cn } from "@/lib/utils";

interface NetworkHubLogoProps {
  slug: string;
  size?: "md" | "lg";
}

export function NetworkHubLogo({ slug, size = "md" }: NetworkHubLogoProps) {
  const isLg = size === "lg";

  switch (slug) {
    case "netflix":
      return (
        <div
          aria-hidden="true"
          className={cn("inline-flex items-center", isLg ? "gap-3" : "gap-2")}
        >
          <svg
            viewBox="0 0 24 32"
            className={cn(isLg ? "h-8 w-6" : "h-6 w-4.5")}
            fill="none"
          >
            <path d="M2 2H8V30L2 28.5V2Z" fill="#B20710" />
            <path d="M16 2H22V30L16 28.5V2Z" fill="#B20710" />
            <path d="M2 2H8.2L22 30H15.8L2 2Z" fill="#E50914" />
          </svg>
          <span
            className={cn(
              "font-display font-extrabold tracking-[0.14em] text-[#FAFAFA]",
              isLg ? "text-2xl" : "text-base"
            )}
          >
            NETFLIX
          </span>
        </div>
      );

    case "hbo":
      return (
        <div
          aria-hidden="true"
          className="inline-flex items-center"
        >
          <svg
            viewBox="0 0 112 36"
            className={cn(isLg ? "h-9 w-auto" : "h-7 w-auto")}
            fill="none"
          >
            <path
              d="M4 5H12.5V14.5H21.5V5H30V31H21.5V21.5H12.5V31H4V5Z"
              fill="#FAFAFA"
            />
            <path
              d="M35 5H49C55 5 58.5 8 58.5 12.2C58.5 14.8 57 16.7 54.6 17.5C57.6 18.4 59.5 20.6 59.5 23.6C59.5 28.2 55.8 31 49.5 31H35V5ZM43.2 15H47.8C49.6 15 50.7 14.1 50.7 12.7C50.7 11.4 49.6 10.6 47.8 10.6H43.2V15ZM43.2 25.3H48.2C50.3 25.3 51.4 24.4 51.4 22.8C51.4 21.2 50.3 20.3 48.2 20.3H43.2V25.3Z"
              fill="#FAFAFA"
            />
            <circle cx="80" cy="18" r="13" fill="#FAFAFA" />
            <circle cx="80" cy="18" r="6.2" fill="#121215" />
            <circle cx="80" cy="18" r="3.4" fill="#A855F7" />
          </svg>
        </div>
      );

    case "apple-tv":
      return (
        <div
          aria-hidden="true"
          className={cn(
            "inline-flex items-center text-[#FAFAFA]",
            isLg ? "gap-2.5" : "gap-1.5"
          )}
        >
          <svg
            viewBox="0 0 24 28"
            className={cn(isLg ? "h-7 w-6" : "h-5 w-4.5")}
            fill="currentColor"
          >
            <path d="M19.6 14.9C19.6 11.7 22.2 10.1 22.3 10C20.8 7.8 18.5 7.5 17.7 7.4C15.8 7.2 13.9 8.5 13 8.5C12 8.5 10.5 7.4 8.9 7.4C6.8 7.4 4.8 8.6 3.8 10.5C1.6 14.3 3.2 20 5.3 23.1C6.4 24.6 7.6 26.3 9.3 26.2C10.9 26.1 11.5 25.2 13.5 25.2C15.4 25.2 16 26.2 17.7 26.2C19.4 26.2 20.5 24.7 21.5 23.2C22.7 21.4 23.2 19.7 23.2 19.6C23.1 19.5 19.6 18.2 19.6 14.9ZM16.4 5.2C17.3 4.1 17.9 2.6 17.7 1C16.4 1.1 14.8 1.9 13.9 3C13.1 3.9 12.4 5.5 12.6 7C14.1 7.1 15.6 6.2 16.4 5.2Z" />
          </svg>
          <span
            className={cn(
              "font-display font-bold tracking-tight",
              isLg ? "text-2xl" : "text-lg"
            )}
          >
            tv<span className="text-[#A1A1AA]">+</span>
          </span>
        </div>
      );

    case "disney-plus":
      return (
        <div
          aria-hidden="true"
          className="inline-flex flex-col items-center"
        >
          <svg
            viewBox="0 0 92 18"
            className={cn(isLg ? "h-4 w-24" : "h-3 w-20", "-mb-1")}
            fill="none"
          >
            <path
              d="M6 15C24 2 62 2 84 12"
              stroke="#38BDF8"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx="85" cy="12" r="2" fill="#38BDF8" />
          </svg>
          <span
            className={cn(
              "font-display font-bold tracking-tight text-[#FAFAFA]",
              isLg ? "text-2xl" : "text-lg"
            )}
          >
            Disney<span className="text-[#38BDF8]">+</span>
          </span>
        </div>
      );

    case "a24":
      return (
        <div
          aria-hidden="true"
          className={cn(
            "inline-flex items-center justify-center rounded-md border border-[#F7F4EF]/30 bg-[#09090B]/70 font-display font-black tracking-[0.18em] text-[#F7F4EF]",
            isLg ? "px-4 py-1.5 text-xl" : "px-3 py-1 text-base"
          )}
        >
          A24
        </div>
      );

    case "studio-ghibli":
      return (
        <div
          aria-hidden="true"
          className="inline-flex flex-col items-center gap-0.5 text-center"
        >
          <svg
            viewBox="0 0 64 14"
            className={cn(isLg ? "h-3.5 w-16" : "h-2.5 w-12")}
            fill="none"
          >
            <path
              d="M4 10C16 3 48 3 60 10"
              stroke="#34D399"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="32" cy="5.5" r="2.2" fill="#34D399" />
          </svg>
          <span
            className={cn(
              "font-display font-bold tracking-[0.14em] text-[#FAFAFA]",
              isLg ? "text-lg" : "text-xs"
            )}
          >
            STUDIO GHIBLI
          </span>
        </div>
      );

    case "prime-video":
      return (
        <div
          aria-hidden="true"
          className="inline-flex flex-col items-center gap-0.5"
        >
          <span
            className={cn(
              "font-display font-extrabold tracking-tight text-[#FAFAFA]",
              isLg ? "text-2xl" : "text-base"
            )}
          >
            prime <span className="text-[#00A8E1]">video</span>
          </span>
          <svg
            viewBox="0 0 72 10"
            className={cn(isLg ? "h-2.5 w-20" : "h-2 w-14")}
            fill="none"
          >
            <path
              d="M6 2C22 9 48 9 64 3"
              stroke="#00A8E1"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M59 1.5L65.5 2.5L63 8"
              stroke="#00A8E1"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      );

    case "paramount-plus":
      return (
        <div
          aria-hidden="true"
          className={cn("inline-flex items-center", isLg ? "gap-2.5" : "gap-1.5")}
        >
          <svg
            viewBox="0 0 28 24"
            className={cn(isLg ? "h-7 w-8" : "h-5 w-6")}
            fill="none"
          >
            <path
              d="M3 20L14 4L25 20H3Z"
              stroke="#0064FF"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M9 20L14 11L19 20H9Z" fill="#0064FF" fillOpacity="0.35" />
          </svg>
          <span
            className={cn(
              "font-display font-bold tracking-tight text-[#FAFAFA]",
              isLg ? "text-2xl" : "text-sm"
            )}
          >
            Paramount<span className="text-[#38BDF8]">+</span>
          </span>
        </div>
      );

    case "crunchyroll":
      return (
        <div
          aria-hidden="true"
          className={cn("inline-flex items-center", isLg ? "gap-2.5" : "gap-1.5")}
        >
          <svg
            viewBox="0 0 24 24"
            className={cn(isLg ? "h-7 w-7" : "h-5 w-5")}
            fill="none"
          >
            <circle cx="12" cy="12" r="10" fill="#F47521" />
            <circle cx="14" cy="12" r="5" fill="#121215" />
          </svg>
          <span
            className={cn(
              "font-display font-bold tracking-tight text-[#FAFAFA]",
              isLg ? "text-2xl" : "text-sm"
            )}
          >
            crunchyroll
          </span>
        </div>
      );

    case "marvel-studios":
      return (
        <div
          aria-hidden="true"
          className={cn(
            "inline-flex items-center justify-center rounded-md bg-[#ED1D24] font-display font-black tracking-[0.14em] text-white",
            isLg ? "px-3.5 py-1.5 text-xl" : "px-2.5 py-1 text-xs"
          )}
        >
          MARVEL
        </div>
      );

    case "pixar":
      return (
        <div
          aria-hidden="true"
          className="inline-flex flex-col items-center gap-0.5"
        >
          <span
            className={cn(
              "font-display font-bold tracking-[0.34em] text-[#FAFAFA]",
              isLg ? "text-2xl" : "text-sm"
            )}
          >
            PIXAR
          </span>
          <span className="h-0.5 w-10 rounded-full bg-[#38BDF8]" />
        </div>
      );

    case "warner-bros":
      return (
        <div
          aria-hidden="true"
          className={cn(
            "inline-flex items-center justify-center rounded-md border border-[#60A5FA]/40 bg-[#60A5FA]/10 font-display font-black tracking-[0.12em] text-[#FAFAFA]",
            isLg ? "px-3.5 py-1.5 text-lg" : "px-2.5 py-1 text-xs"
          )}
        >
          WB <span className="ml-1.5 font-semibold text-[#60A5FA]">PICTURES</span>
        </div>
      );

    default:
      return null;
  }
}
