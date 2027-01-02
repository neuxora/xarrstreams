import * as React from "react";
import { createPortal } from "react-dom";
import * as Tabs from "@radix-ui/react-tabs";
import { Link2, LogOut, Play, Plus, SendHorizontal } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/layout/LanguageProvider";
import { useNobar } from "@/components/player/use-nobar";
import type { PlayerSync } from "@/components/player/VidRiftPlayer";
import { LIMITS, REACTIONS, type Media, type NobarServer } from "@/lib/nobar";
import { cn } from "@/lib/utils";

interface NobarPanelProps {
  mediaType: Media["mediaType"];
  id: number;
  season: number;
  episode: number;
  server: NobarServer;
  /** Bingkai pemutar, tempat ajakan "klik video" ditampilkan. */
  stage?: HTMLElement | null;
  /** Daftar episode, berbagi tempat dengan obrolan. */
  episodes?: React.ReactNode;
  onNavigate(season: number, episode: number): void;
  onSyncChange(sync: PlayerSync | undefined): void;
  onClose(): void;
}

// Kursi terisi dari tengah ke pinggir.
const SEAT_ORDER = [4, 5, 3, 6, 2, 7, 1, 8, 0, 9];
const BUBBLE_MS = 3_800;
const FLOAT_MS = 2_300;

const HAIR_COLORS = ["#3a2b26", "#2a2629", "#5b4230", "#2b2d34", "#4a3a33", "#33262a"];
const SHIRT_COLORS = ["#8a6f52", "#54707a", "#7c5a68", "#5f7358", "#6a648c", "#8b6456"];
const HAIR_SHAPES = [
  null,
  <circle key="bun" cx="50" cy="15" r="9" />,
  <path key="long" d="M31 38a19 19 0 0 1 38 0v36H31z" />,
  <g key="headphones" fill="#d8d2c8">
    <path d="M29 40a21 21 0 0 1 42 0" fill="none" stroke="#d8d2c8" strokeWidth="5" />
    <rect x="24" y="34" width="9" height="17" rx="4.5" />
    <rect x="67" y="34" width="9" height="17" rx="4.5" />
  </g>,
  <path
    key="hijab"
    d="M50 14c17 0 25 13 25 30 0 14-5 24-10 28H35c-5-4-10-14-10-28 0-17 8-30 25-30z"
    fill="var(--shirt)"
  />,
  <g key="curly">
    <circle cx="36" cy="28" r="9" />
    <circle cx="50" cy="21" r="10" />
    <circle cx="64" cy="28" r="9" />
    <circle cx="32" cy="41" r="8" />
    <circle cx="68" cy="41" r="8" />
  </g>,
];

/** Rupa tetap per peserta, diambil dari id acak buatan server. */
const lookOf = (id: string) =>
  [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % HAIR_SHAPES.length;

function Person({ look }: { look: number }) {
  return (
    <g
      className="org"
      fill={HAIR_COLORS[look]}
      style={{ "--shirt": SHIRT_COLORS[look] } as React.CSSProperties}
    >
      <path
        d="M14 120V92c0-16 12-24 26-26h20c14 2 26 10 26 26v28z"
        fill="var(--shirt)"
      />
      <rect x="42" y="50" width="16" height="20" fill="#9b7258" />
      <circle cx="50" cy="38" r="19" />
      {HAIR_SHAPES[look]}
      <path
        d="M32 34a18.5 18.5 0 0 1 36 0"
        fill="none"
        stroke="#ffe9cf"
        strokeOpacity=".75"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </g>
  );
}

function SeatArt({ memberId }: { memberId?: string }) {
  // Rupa terakhir ditahan supaya orangnya terlihat turun saat keluar.
  const [shownId, setShownId] = React.useState(memberId);
  if (memberId && memberId !== shownId) setShownId(memberId);
  return (
    <svg viewBox="0 0 100 126" aria-hidden="true">
      <Person look={lookOf(shownId ?? "")} />
      <g className="kain">
        <rect x="1" y="86" width="13" height="40" rx="6.5" fill="#211e26" />
        <rect x="86" y="86" width="13" height="40" rx="6.5" fill="#211e26" />
        <rect x="8" y="66" width="84" height="70" rx="17" fill="#3b3642" />
        <path
          d="M12 80a13 13 0 0 1 13-13h50a13 13 0 0 1 13 13"
          fill="none"
          stroke="#ffe9cf"
          strokeOpacity=".42"
          strokeWidth="2"
        />
      </g>
    </svg>
  );
}

const isReaction = (text: string) => (REACTIONS as readonly string[]).includes(text);

export function NobarPanel({
  mediaType,
  id,
  season,
  episode,
  server,
  stage,
  episodes,
  onNavigate,
  onSyncChange,
  onClose,
}: NobarPanelProps) {
  const { t } = useI18n();
  const nobar = useNobar({ media: { mediaType, id }, season, episode, server, onNavigate });
  const [name, setName] = React.useState("");
  const [draft, setDraft] = React.useState("");
  const [tab, setTab] = React.useState("chat");
  const [bubbles, setBubbles] = React.useState<typeof nobar.feed>([]);
  const [floats, setFloats] = React.useState<
    { key: number; emoji: string; left: number; top: number }[]
  >([]);
  const feedRef = React.useRef<HTMLUListElement>(null);
  const seatsRef = React.useRef<HTMLUListElement>(null);
  const nameRef = React.useRef<HTMLInputElement>(null);
  const lastKeyRef = React.useRef(nobar.feed.at(-1)?.key ?? -1);
  const timersRef = React.useRef(new Set<number>());
  const { playerSync, status, feed, selfId } = nobar;

  React.useEffect(() => {
    onSyncChange(playerSync);
  }, [onSyncChange, playerSync]);
  React.useEffect(() => () => onSyncChange(undefined), [onSyncChange]);

  React.useEffect(() => {
    if (window.innerWidth > 1000) nameRef.current?.focus({ preventScroll: true });
    const timers = timersRef.current;
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  React.useEffect(() => {
    const list = feedRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [feed, tab]);

  // Pesan baru muncul sebagai balon di atas kursinya, reaksi terbang dari kursinya.
  React.useEffect(() => {
    const fresh = feed.filter((item) => item.key > lastKeyRef.current);
    if (fresh.length === 0) return;
    lastKeyRef.current = fresh[fresh.length - 1].key;
    const later = (run: () => void, ms: number) => {
      const timer = window.setTimeout(() => {
        timersRef.current.delete(timer);
        run();
      }, ms);
      timersRef.current.add(timer);
    };
    for (const item of fresh) {
      if (!isReaction(item.text)) {
        setBubbles((prev) => [...prev.filter((old) => old.from !== item.from), item]);
        later(
          () => setBubbles((prev) => prev.filter((old) => old.key !== item.key)),
          BUBBLE_MS
        );
        continue;
      }
      const seat = [...(seatsRef.current?.children ?? [])].find(
        (node) => (node as HTMLElement).dataset.member === item.from
      );
      if (!seat) continue;
      const box = seat.getBoundingClientRect();
      setFloats((prev) => [
        ...prev,
        {
          key: item.key,
          emoji: item.text,
          left: box.left + box.width / 2,
          top: box.top + box.height * 0.3,
        },
      ]);
      later(
        () => setFloats((prev) => prev.filter((old) => old.key !== item.key)),
        FLOAT_MS
      );
    }
  }, [feed]);

  // Balon lama yang tertimpa balon terbaru disembunyikan.
  React.useLayoutEffect(() => {
    const nodes = [...(seatsRef.current?.querySelectorAll<HTMLElement>(".bub") ?? [])].sort(
      (a, b) => Number(b.dataset.key) - Number(a.dataset.key)
    );
    nodes.forEach((node) => (node.hidden = false));
    const span = (node: HTMLElement) => {
      const seat = node.parentElement as HTMLElement;
      return [seat.offsetLeft + seat.offsetWidth / 2, node.offsetWidth / 2];
    };
    const shown: number[][] = [];
    for (const node of nodes) {
      const [center, half] = span(node);
      if (shown.some(([c, h]) => Math.abs(c - center) < h + half + 6)) node.hidden = true;
      else shown.push([center, half]);
    }
  }, [bubbles]);

  const handleClose = () => {
    nobar.leave();
    onClose();
  };

  const handleCopy = async () => {
    if (!nobar.inviteUrl) return;
    try {
      await navigator.clipboard.writeText(nobar.inviteUrl);
      toast.success(t.watch.linkCopied);
    } catch {
      toast.error(t.watch.linkCopyFailed);
    }
  };

  const joining = status === "invited" || (status === "ended" && nobar.endReason !== "notFound");
  const inRoom = status === "joined" || status === "reconnecting";
  const host = nobar.members.find((member) => member.role === "host");
  // Kursi pertama selalu milik host, juga saat host sedang terputus.
  const seated = inRoom
    ? [host ?? null, ...nobar.members.filter((member) => member !== host)]
    : [];
  const messages = feed.filter((item) => !isReaction(item.text));

  let statusText = t.nobar.synced;
  if (status === "reconnecting") statusText = t.nobar.reconnecting;
  else if (nobar.clickRequired) statusText = t.nobar.clickVideo;
  else if (nobar.role === "host") statusText = t.nobar.hosting;
  else if (!nobar.following) statusText = t.nobar.notFollowing;
  else if (!host) statusText = t.nobar.hostGone;

  const ended = status === "ended" ? nobar.endReason : null;
  let heading = t.nobar.askTitle;
  if (status === "invited") heading = t.nobar.invitedTitle;
  else if (ended === "full") heading = t.nobar.fullTitle;
  else if (ended === "notFound") heading = t.nobar.endedTitle;
  else if (ended === "replaced") heading = t.nobar.movedTitle;
  else if (ended) heading = t.nobar.lostTitle;

  const chat = (
    <>
      <ul
        ref={feedRef}
        className="feed"
        aria-label={t.nobar.chat}
        aria-live="polite"
        tabIndex={0}
      >
        {messages.length === 0 && <li className="kosong">{t.nobar.chatEmpty}</li>}
        {messages.map((item, index) => {
          const grouped = messages[index - 1]?.from === item.from;
          return (
            <li key={item.key} className={cn(grouped && "smb")}>
              {!grouped && (
                <svg viewBox="18 8 64 64" aria-hidden="true">
                  <Person look={lookOf(item.from)} />
                </svg>
              )}
              <div>
                <b className={cn("first-letter:uppercase", grouped && "sr-only")}>
                  {item.from === selfId ? t.nobar.you : item.name}
                </b>
                {item.text}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="emos">
        {REACTIONS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={`${t.nobar.react} ${emoji}`}
            disabled={status !== "joined"}
            onClick={() => {
              if (!nobar.react(emoji)) toast.error(t.nobar.slowDown);
            }}
          >
            {emoji}
          </button>
        ))}
      </div>

      <form
        className="tulis"
        onSubmit={(event) => {
          event.preventDefault();
          if (!draft.trim() || status !== "joined") return;
          if (nobar.sendChat(draft)) setDraft("");
          else toast.error(t.nobar.slowDown);
        }}
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          aria-label={t.nobar.message}
          placeholder={t.nobar.message}
          maxLength={LIMITS.chat}
          autoComplete="off"
        />
        <button
          type="submit"
          className="solid"
          aria-label={t.nobar.send}
          disabled={!draft.trim() || status !== "joined"}
        >
          <SendHorizontal className="h-5 w-5" strokeWidth={2} />
        </button>
      </form>
    </>
  );

  return (
    <>
      <section
        aria-label={t.nobar.start}
        className={cn("nbk", status === "reconnecting" && "putus")}
      >
        <ul
          ref={seatsRef}
          className={cn("seats", !inRoom && "ask")}
          aria-label={`${t.nobar.members} ${nobar.members.length}/${LIMITS.members}`}
          aria-hidden={!inRoom || undefined}
        >
          {SEAT_ORDER.map((order, index) => {
            const member = seated[index];
            const isSelf = Boolean(member) && member?.id === selfId;
            const bubble = bubbles.find((item) => item.from === member?.id);
            return (
              <li
                key={order}
                data-member={member?.id}
                className={cn(
                  "seat",
                  member && "isi",
                  isSelf && "aku",
                  isSelf && nobar.role === "guest" && !nobar.following && "pisah",
                  inRoom && index > seated.length && "kos"
                )}
                style={
                  {
                    "--o": order,
                    "--k": ((order - 4.5) ** 2 * 0.75).toFixed(1),
                    "--r": ((4.5 - order) * -0.9).toFixed(1),
                  } as React.CSSProperties
                }
              >
                <SeatArt memberId={member?.id} />
                {member && (
                  <div className="nm">
                    <b title={member.name} className="first-letter:uppercase">
                      {isSelf ? t.nobar.you : member.name}
                    </b>
                    <small>{member.role === "host" && t.nobar.host}</small>
                  </div>
                )}
                {inRoom && member === null && (
                  <div className="nm">
                    <b className="first-letter:uppercase">{t.nobar.host}</b>
                    <small>{t.nobar.offline}</small>
                  </div>
                )}
                {inRoom && index === seated.length && (
                  <button type="button" className="ajak" onClick={handleCopy}>
                    <Plus strokeWidth={2} />
                    {t.nobar.invite}
                  </button>
                )}
                {bubble && (
                  <span
                    key={bubble.key}
                    data-key={bubble.key}
                    className="bub"
                    aria-hidden="true"
                  >
                    {bubble.text}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {floats.map((item) => (
          <span
            key={item.key}
            className="emo"
            aria-hidden="true"
            style={{ left: item.left, top: item.top }}
          >
            {item.emoji}
          </span>
        ))}

        {inRoom ? (
          <div className="nbs">
            <p role="status">{statusText}</p>
            {status === "joined" && nobar.role === "guest" && !nobar.following && (
              <button type="button" className="solid" onClick={nobar.followHost}>
                {t.nobar.follow}
              </button>
            )}
            <button type="button" className="act" onClick={handleCopy}>
              <Link2 strokeWidth={1.75} />
              <span>{t.nobar.copyLink}</span>
            </button>
            <button type="button" className="act" onClick={handleClose}>
              <LogOut strokeWidth={1.75} />
              <span>{t.nobar.leave}</span>
            </button>
          </div>
        ) : status === "connecting" ? (
          <div className="nbf">
            <h2 className="head" role="status">
              {t.nobar.connecting}
            </h2>
            <p />
          </div>
        ) : (
          <div className="nbf">
            <h2 className="head">{heading}</h2>
            {ended ? (
              <p role="alert">{t.nobar[ended]}</p>
            ) : (
              <p>{status === "invited" ? t.nobar.joinHint : t.nobar.intro}</p>
            )}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (!name.trim()) return;
                if (joining) nobar.join(name);
                else nobar.create(name);
              }}
            >
              <input
                ref={nameRef}
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-label={t.nobar.yourName}
                placeholder={t.nobar.yourName}
                maxLength={LIMITS.name}
                autoComplete="nickname"
                required
              />
              <button type="submit" className="solid" disabled={!name.trim()}>
                {joining ? t.nobar.join : t.nobar.create}
              </button>
            </form>
            <button type="button" className="lnk" onClick={handleClose}>
              {ended ? t.nobar.alone : t.nobar.dismiss}
            </button>
          </div>
        )}
      </section>

      {!inRoom && episodes && (
        <aside className="sep" aria-label={t.watch.episodeLabel}>
          {episodes}
        </aside>
      )}
      {inRoom && !episodes && (
        <section className="nbc" aria-label={t.nobar.chat}>
          <h2 className="head">{t.nobar.chatTab}</h2>
          <div className="side-pane">{chat}</div>
        </section>
      )}
      {inRoom && episodes && (
        <Tabs.Root className="nbc" value={tab} onValueChange={setTab}>
          <Tabs.List className="tabn" aria-label={t.nobar.start}>
            <Tabs.Trigger value="chat">{t.nobar.chatTab}</Tabs.Trigger>
            <Tabs.Trigger value="episodes">{t.watch.episodeLabel}</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="chat" className="side-pane" tabIndex={-1}>
            {chat}
          </Tabs.Content>
          <Tabs.Content value="episodes" className="side-pane" tabIndex={-1}>
            {episodes}
          </Tabs.Content>
        </Tabs.Root>
      )}

      {inRoom &&
        nobar.clickRequired &&
        stage &&
        createPortal(
          <div className="klik" aria-hidden="true">
            <i>
              <Play />
            </i>
            <span>{t.nobar.clickVideo}</span>
          </div>,
          stage
        )}
    </>
  );
}
