import * as React from "react";
import { Link2, Send, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/layout/LanguageProvider";
import { useNobar } from "@/components/player/use-nobar";
import type { PlayerSync } from "@/components/player/VidRiftPlayer";
import { LIMITS, REACTIONS, type Media } from "@/lib/nobar";
import { cn } from "@/lib/utils";

const INPUT =
  "h-11 w-full min-w-0 rounded-xl border border-white/[0.12] bg-[#09090B] px-3 text-sm text-[#FAFAFA] placeholder:text-[#A1A1AA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]";

interface NobarPanelProps {
  mediaType: Media["mediaType"];
  id: number;
  season: number;
  episode: number;
  onNavigate(season: number, episode: number): void;
  onSyncChange(sync: PlayerSync | undefined): void;
  onClose(): void;
}

export function NobarPanel({
  mediaType,
  id,
  season,
  episode,
  onNavigate,
  onSyncChange,
  onClose,
}: NobarPanelProps) {
  const { t } = useI18n();
  const nobar = useNobar({ media: { mediaType, id }, season, episode, onNavigate });
  const [name, setName] = React.useState("");
  const [draft, setDraft] = React.useState("");
  const feedRef = React.useRef<HTMLUListElement>(null);
  const { playerSync, status, feed } = nobar;

  React.useEffect(() => {
    onSyncChange(playerSync);
  }, [onSyncChange, playerSync]);
  React.useEffect(() => () => onSyncChange(undefined), [onSyncChange]);

  React.useEffect(() => {
    const list = feedRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [feed]);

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
  const hostOnline = nobar.members.some((member) => member.role === "host");

  let statusText = t.nobar.synced;
  if (status === "connecting") statusText = t.nobar.connecting;
  else if (status === "reconnecting") statusText = t.nobar.reconnecting;
  else if (nobar.clickRequired) statusText = t.nobar.clickVideo;
  else if (nobar.role === "host") statusText = t.nobar.hosting;
  else if (!nobar.following) statusText = t.nobar.notFollowing;
  else if (!hostOnline) statusText = t.nobar.hostGone;

  return (
    <section
      aria-label={t.nobar.start}
      className="liquid-glass-subtle space-y-3 rounded-2xl p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-base font-semibold text-[#FAFAFA]">
          {t.nobar.start}
          {inRoom && (
            <span className="ml-2 text-xs font-medium text-[#A1A1AA] tabular-nums">
              {nobar.members.length}/{LIMITS.members}
            </span>
          )}
        </h2>
        {inRoom ? (
          <div className="flex items-center gap-1.5">
            <Button type="button" variant="outline" onClick={handleCopy}>
              <Link2 className="h-4 w-4" strokeWidth={1.75} />
              {t.nobar.copyLink}
            </Button>
            <Button type="button" variant="ghost" onClick={handleClose}>
              {t.nobar.leave}
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t.nobar.close}
            onClick={handleClose}
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </Button>
        )}
      </div>

      {status === "ended" && nobar.endReason && (
        <p role="alert" className="text-sm text-[#FDA4AF]">
          {t.nobar[nobar.endReason]}
        </p>
      )}

      {(status === "idle" || status === "invited" || status === "ended") && (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (joining) nobar.join(name);
            else nobar.create(name);
          }}
        >
          {status !== "ended" && (
            <p className="text-sm text-[#A1A1AA]">
              {status === "invited" ? t.nobar.invited : t.nobar.intro}
            </p>
          )}
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-label={t.nobar.yourName}
              placeholder={t.nobar.yourName}
              maxLength={LIMITS.name}
              autoComplete="nickname"
              required
              className={INPUT}
            />
            <Button type="submit" disabled={!name.trim()}>
              {joining ? t.nobar.join : t.nobar.create}
            </Button>
          </div>
        </form>
      )}

      {(status === "connecting" || inRoom) && (
        <div className="flex min-h-11 items-center justify-between gap-2">
          <p role="status" className="text-sm text-[#A1A1AA]">
            {statusText}
          </p>
          {status === "joined" && nobar.role === "guest" && !nobar.following && (
            <Button type="button" onClick={nobar.followHost}>
              {t.nobar.follow}
            </Button>
          )}
        </div>
      )}

      {inRoom && (
        <>
          <ul aria-label={t.nobar.members} className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {nobar.members.map((member) => (
              <li key={member.id} className="max-w-full break-words text-[#FAFAFA]">
                {member.name}
                {(member.role === "host" || member.id === nobar.selfId) && (
                  <span className="text-[#A1A1AA]">
                    {" "}
                    (
                    {[
                      member.role === "host" && t.nobar.host,
                      member.id === nobar.selfId && t.nobar.you,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                    )
                  </span>
                )}
              </li>
            ))}
          </ul>

          <ul
            ref={feedRef}
            aria-label={t.nobar.chat}
            aria-live="polite"
            tabIndex={0}
            className="h-52 space-y-1.5 overflow-y-auto rounded-xl border border-white/[0.08] bg-[#09090B] p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
          >
            {feed.length === 0 && <li className="text-[#A1A1AA]">{t.nobar.chatEmpty}</li>}
            {feed.map((item) => (
              <li key={item.key} className="break-words text-[#FAFAFA]">
                <span
                  className={cn(
                    "font-medium",
                    item.from === nobar.selfId ? "text-[#F7F4EF]" : "text-[#A1A1AA]"
                  )}
                >
                  {item.name}:
                </span>{" "}
                {item.text}
              </li>
            ))}
          </ul>

          <div className="flex justify-between">
            {REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={`${t.nobar.react} ${emoji}`}
                disabled={status !== "joined"}
                onClick={() => {
                  if (!nobar.react(emoji)) toast.error(t.nobar.slowDown);
                }}
                className="h-11 w-11 rounded-xl text-lg transition-colors hover:bg-white/[0.06] disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
              >
                {emoji}
              </button>
            ))}
          </div>

          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!draft.trim()) return;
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
              className={INPUT}
            />
            <Button
              type="submit"
              size="icon"
              aria-label={t.nobar.send}
              disabled={!draft.trim() || status !== "joined"}
              className="shrink-0"
            >
              <Send className="h-4 w-4" strokeWidth={1.75} />
            </Button>
          </form>
        </>
      )}
    </section>
  );
}
