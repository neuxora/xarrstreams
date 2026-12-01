"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/layout/AuthProvider";
import { useI18n } from "@/components/layout/LanguageProvider";
import { cn } from "@/lib/utils";

interface CommunityVotesWidgetProps {
  mediaKey: string;
}

interface VoteState {
  upvotes: number;
  downvotes: number;
  userVote: -1 | 0 | 1;
}

export function CommunityVotesWidget({ mediaKey }: CommunityVotesWidgetProps) {
  const router = useRouter();
  const { authenticated } = useAuth();
  const { locale } = useI18n();
  const [state, setState] = React.useState<VoteState>({
    upvotes: 0,
    downvotes: 0,
    userVote: 0,
  });
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch(`/api/votes?mediaKey=${encodeURIComponent(mediaKey)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as {
          upvotes?: number;
          downvotes?: number;
          userVote?: -1 | 0 | 1;
        };
      })
      .then((data) => {
        if (!active || !data) return;
        setState({
          upvotes: Number(data.upvotes || 0),
          downvotes: Number(data.downvotes || 0),
          userVote:
            data.userVote === 1 ? 1 : data.userVote === -1 ? -1 : 0,
        });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [mediaKey, authenticated]);

  const totalVotes = state.upvotes + state.downvotes;
  const approvalPct =
    totalVotes > 0 ? Math.round((state.upvotes / totalVotes) * 100) : null;

  const handleVote = async (target: 1 | -1) => {
    if (!authenticated) {
      toast.info(
        locale === "id"
          ? "Masuk dengan Google untuk memberi suara komunitas."
          : "Sign in with Google to vote.",
        {
          action: {
            label: locale === "id" ? "Masuk" : "Sign In",
            onClick: () => router.push("/profile"),
          },
        }
      );
      return;
    }

    if (submitting) return;
    const prev = state;
    const nextVote: -1 | 0 | 1 = prev.userVote === target ? 0 : target;

    // Optimistic update
    let nextUp = prev.upvotes;
    let nextDown = prev.downvotes;
    if (prev.userVote === 1) nextUp = Math.max(0, nextUp - 1);
    if (prev.userVote === -1) nextDown = Math.max(0, nextDown - 1);
    if (nextVote === 1) nextUp += 1;
    if (nextVote === -1) nextDown += 1;

    setState({ upvotes: nextUp, downvotes: nextDown, userVote: nextVote });
    setSubmitting(true);

    try {
      const res = await fetch("/api/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaKey, vote: nextVote }),
      });
      if (!res.ok) {
        throw new Error("Vote failed");
      }
      const data = (await res.json()) as {
        upvotes?: number;
        downvotes?: number;
        userVote?: -1 | 0 | 1;
      };
      setState({
        upvotes: Number(data.upvotes ?? nextUp),
        downvotes: Number(data.downvotes ?? nextDown),
        userVote:
          data.userVote === 1 ? 1 : data.userVote === -1 ? -1 : 0,
      });
    } catch {
      setState(prev);
      toast.error(
        locale === "id"
          ? "Gagal menyimpan suara saat ini."
          : "Unable to save your vote right now."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="group"
      aria-label={locale === "id" ? "Suara komunitas" : "Community votes"}
      className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#09090B]/80 p-1 text-xs tabular-nums"
    >
      <button
        type="button"
        onClick={() => void handleVote(1)}
        aria-pressed={state.userVote === 1}
        aria-label={locale === "id" ? "Suka judul ini" : "Upvote this title"}
        className={cn(
          "inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
          state.userVote === 1
            ? "bg-emerald-500/20 text-emerald-300"
            : "text-[#A1A1AA] hover:bg-white/[0.06] hover:text-[#FAFAFA]"
        )}
      >
        <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{state.upvotes}</span>
      </button>

      <button
        type="button"
        onClick={() => void handleVote(-1)}
        aria-pressed={state.userVote === -1}
        aria-label={
          locale === "id" ? "Kurang suka judul ini" : "Downvote this title"
        }
        className={cn(
          "inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
          state.userVote === -1
            ? "bg-[#E11D48]/20 text-[#FDA4AF]"
            : "text-[#A1A1AA] hover:bg-white/[0.06] hover:text-[#FAFAFA]"
        )}
      >
        <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{state.downvotes}</span>
      </button>

      {approvalPct !== null && (
        <span className="px-2 text-[11px] font-semibold text-[#D4D4D8]">
          {approvalPct}%
        </span>
      )}
    </div>
  );
}
