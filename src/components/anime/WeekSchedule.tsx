import * as React from "react";
import { Bookmark, Check, Play } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/layout/LanguageProvider";
import { Button } from "@/components/ui/button";
import Link from "@/components/ui/link";
import { Skeleton } from "@/components/ui/skeleton";
import { getWeekSchedule } from "@/lib/anilist";
import { getMyList, STORAGE_SYNC_EVENT, toggleMyListItem } from "@/lib/storage";
import { cn } from "@/lib/utils";
import {
  groupByLocalDay,
  topByPopularity,
  type ScheduleDay,
} from "@/lib/week-schedule";
import type { AiringScheduleItem } from "@/types/media";

const FIRST_LOOK = 9;
const STACK_SIZE = 5;

function timeOf(item: AiringScheduleItem): string {
  return new Date(item.airingAt * 1000).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Episode yang belum tayang mengarah ke episode terakhir yang bisa ditonton. */
function watchHref(item: AiringScheduleItem, now: number): string {
  const episode = item.airingAt <= now ? item.episode : item.episode - 1;
  return `/watch/anime/${item.id}/${Math.max(1, episode)}`;
}

export function WeekSchedule() {
  const { t, locale } = useI18n();
  const [days, setDays] = React.useState<ScheduleDay[] | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);
  const [selected, setSelected] = React.useState(0);
  const [savedKeys, setSavedKeys] = React.useState<Set<string>>(new Set());

  React.useEffect(() => {
    let cancelled = false;
    setFailed(false);
    void getWeekSchedule().then((items) => {
      if (cancelled) return;
      if (items) setDays(groupByLocalDay(items, new Date()));
      else setFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  React.useEffect(() => {
    const sync = () => setSavedKeys(new Set(getMyList().map((i) => i.key)));
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, []);

  const toggleSaved = (item: AiringScheduleItem) => {
    const { added } = toggleMyListItem({
      key: `anime:${item.id}`,
      id: item.id,
      mediaType: "anime",
      title: item.title,
      posterPath: item.posterUrl,
      rating: item.rating,
      year: "",
    });
    toast.success(
      added
        ? `Added "${item.title}" to My List`
        : `Removed "${item.title}" from My List`
    );
  };

  const lang = locale === "id" ? "id-ID" : "en-US";

  return (
    <section className="px-4 pt-24 sm:px-8">
      <h1 className="font-display text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-4xl">
        {t.anime.scheduleTitle}
      </h1>

      {failed ? (
        <div
          role="status"
          className="mt-6 flex flex-col items-start gap-4 rounded-2xl bg-[#121215] p-6 text-sm text-[#A1A1AA]"
        >
          <p>{t.anime.scheduleFailed}</p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setAttempt((n) => n + 1)}
          >
            {t.anime.tryAgain}
          </Button>
        </div>
      ) : !days ? (
        <div
          role="status"
          aria-label={t.anime.scheduleLoading}
          className="mt-6 flex gap-2"
        >
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton
              key={i}
              className={cn(
                "h-[60vh] rounded-2xl",
                i === 0 ? "grow-[4.2] basis-0" : "hidden grow basis-0 lg:block"
              )}
            />
          ))}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-7 gap-1.5 lg:flex lg:gap-2">
          {days.map((day, index) => {
            const open = index === selected;
            return (
              <div
                key={day.date.getTime()}
                className={cn(
                  "contents lg:block lg:min-w-0 lg:basis-0 lg:transition-[flex-grow] lg:duration-700 lg:ease-(--ease-land)",
                  open ? "lg:grow-[4.6]" : "lg:grow"
                )}
              >
                <button
                  type="button"
                  aria-pressed={open}
                  aria-label={day.date.toLocaleDateString(lang, {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                  onClick={() => setSelected(index)}
                  className={cn(
                    "flex min-h-[64px] w-full cursor-pointer flex-col items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F4EF] lg:flex-row lg:items-baseline lg:justify-start lg:gap-2 lg:px-3 lg:py-2",
                    open
                      ? "bg-[#F7F4EF] text-[#09090B]"
                      : "bg-[#121215] text-[#FAFAFA] hover:bg-[#1E1E24]"
                  )}
                >
                  <span className="font-display text-2xl font-bold leading-none tabular-nums lg:text-4xl">
                    {day.date.getDate()}
                  </span>
                  <span
                    className={cn(
                      "mt-1 text-xs font-medium lg:mt-0 lg:text-sm",
                      open ? "text-[#3F3F46]" : "text-[#A1A1AA]"
                    )}
                  >
                    {index === 0 && open ? (
                      <>
                        <span className="lg:hidden">
                          {day.date.toLocaleDateString(lang, { weekday: "short" })}
                        </span>
                        <span className="hidden lg:inline">{t.anime.today}</span>
                      </>
                    ) : (
                      day.date.toLocaleDateString(lang, { weekday: "short" })
                    )}
                  </span>
                </button>

                {open ? (
                  <div className="order-last col-span-7 mt-2 @container">
                    <DayEpisodes
                      key={index}
                      day={day}
                      savedKeys={savedKeys}
                      onToggleSaved={toggleSaved}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    onClick={() => setSelected(index)}
                    className="mt-2 hidden w-full cursor-pointer flex-col gap-2 lg:flex"
                  >
                    {topByPopularity(day.items, STACK_SIZE).map((item) => (
                      <Cover
                        key={`${item.id}-${item.episode}`}
                        item={item}
                        className="h-[clamp(72px,11.5vh,120px)] rounded-xl"
                      />
                    ))}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function Cover({
  item,
  className,
}: {
  item: AiringScheduleItem;
  className?: string;
}) {
  return (
    <span className={cn("relative block overflow-hidden bg-[#1E1E24]", className)}>
      {item.posterUrl && (
        <img
          src={item.posterUrl}
          alt=""
          width={230}
          height={325}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover object-[50%_25%]"
        />
      )}
      <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/80 px-1.5 py-0.5 text-xs font-semibold text-white tabular-nums">
        {timeOf(item)}
      </span>
    </span>
  );
}

function DayEpisodes({
  day,
  savedKeys,
  onToggleSaved,
}: {
  day: ScheduleDay;
  savedKeys: Set<string>;
  onToggleSaved: (item: AiringScheduleItem) => void;
}) {
  const { t } = useI18n();
  const [showAll, setShowAll] = React.useState(false);
  const now = Date.now() / 1000;
  const { lead } = day;

  if (!lead) {
    return (
      <p className="rounded-2xl bg-[#121215] p-6 text-sm text-[#A1A1AA]">
        {t.anime.noSchedule}
      </p>
    );
  }

  const others = day.items.filter((item) => item !== lead);
  const visible = showAll ? others : topByPopularity(others, FIRST_LOOK - 1);
  const leadImage = lead.bannerUrl || lead.posterUrl;
  const detail = (item: AiringScheduleItem) =>
    `Episode ${item.episode}${item.airingAt <= now ? `, ${t.anime.aired.toLowerCase()}` : ""}`;

  return (
    <div className="space-y-2">
      <article className="relative isolate flex min-h-[clamp(240px,38vh,380px)] items-end overflow-hidden rounded-2xl bg-[#1E1E24]">
        {leadImage && (
          <img
            src={leadImage}
            alt=""
            width={1200}
            height={400}
            className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_30%]"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(#0000_20%,#000c_78%,#000e)]"
        />
        <div className="flex w-full flex-wrap items-end justify-between gap-4 p-4 sm:p-6">
          <div className="rise-in min-w-0 flex-1 basis-56">
            <p className="font-display text-4xl font-bold text-white tabular-nums sm:text-5xl">
              {timeOf(lead)}
            </p>
            <h2 className="mt-1 line-clamp-2 font-display text-xl font-semibold text-white sm:text-2xl">
              {lead.title}
            </h2>
            <p className="mt-1 text-sm text-white/80 tabular-nums">{detail(lead)}</p>
          </div>
          <div className="flex gap-2">
            <Button asChild>
              <Link href={watchHref(lead, now)}>
                <Play className="h-4 w-4 fill-current" />
                {t.home.play}
              </Link>
            </Button>
            <SaveButton
              item={lead}
              saved={savedKeys.has(`anime:${lead.id}`)}
              onToggle={onToggleSaved}
              withText
            />
          </div>
        </div>
      </article>

      <ul className="grid gap-2 @lg:grid-cols-2">
        {visible.map((item, i) => (
          <li
            key={`${item.id}-${item.episode}`}
            style={{ "--i": Math.min(i, 12) } as React.CSSProperties}
            className="deal-in flex items-center gap-1 rounded-2xl bg-[#121215] pr-2 transition-colors hover:bg-[#1A1A1F]"
          >
            <Link
              href={watchHref(item, now)}
              className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl focus-visible:outline-2 focus-visible:outline-[#F7F4EF]"
            >
              <Cover item={item} className="h-24 w-24 shrink-0 rounded-2xl" />
              <span className="min-w-0 py-2">
                <span className="line-clamp-2 text-sm font-semibold leading-snug text-[#FAFAFA]">
                  {item.title}
                </span>
                <span className="mt-1 block text-xs text-[#A1A1AA] tabular-nums">
                  {detail(item)}
                </span>
              </span>
            </Link>
            <SaveButton
              item={item}
              saved={savedKeys.has(`anime:${item.id}`)}
              onToggle={onToggleSaved}
            />
          </li>
        ))}
      </ul>

      {visible.length < others.length && (
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => setShowAll(true)}
        >
          {t.anime.showAllDay} ({day.items.length})
        </Button>
      )}
    </div>
  );
}

function SaveButton({
  item,
  saved,
  onToggle,
  withText = false,
}: {
  item: AiringScheduleItem;
  saved: boolean;
  onToggle: (item: AiringScheduleItem) => void;
  withText?: boolean;
}) {
  const { t } = useI18n();
  const label = saved ? t.anime.saved : t.anime.save;
  return (
    <Button
      type="button"
      variant={withText ? "outline" : "ghost"}
      size={withText ? "default" : "icon"}
      aria-pressed={saved}
      aria-label={`${t.anime.save} ${item.title}`}
      title={label}
      onClick={() => onToggle(item)}
      className={withText ? "border-white/25 bg-black/50 text-white" : undefined}
    >
      {saved ? (
        <Check className="h-4 w-4 text-[#10B981]" strokeWidth={2} />
      ) : (
        <Bookmark className="h-4 w-4" strokeWidth={1.75} />
      )}
      {withText && label}
    </Button>
  );
}
