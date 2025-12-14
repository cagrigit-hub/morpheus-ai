"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";

import { api } from "@/convex/_generated/api";
import { type Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ScoreValue = "like" | "dislike";

type DreamScoreProps = {
  dreamId: Id<"dream">;
  dreamOwnerId: string;
};

export default function DreamScore({ dreamId, dreamOwnerId }: DreamScoreProps) {
  const { user, isLoaded: isUserLoaded, isSignedIn } = useUser();
  const scoreData = useQuery(api.score.getDreamScore, { dreamId });
  const userScore = useQuery(api.score.isUserHasScoredDream, { dreamId });
  const submitScore = useMutation(api.score.scoreDream);

  const [pendingChoice, setPendingChoice] = useState<ScoreValue | null>(null);
  const [error, setError] = useState<string | null>(null);

  const viewerId = user?.id ?? null;
  const isOwnDream = Boolean(viewerId && viewerId === dreamOwnerId);

  const isScoreLoading = scoreData === undefined;
  const isVoteStateLoading = userScore === undefined || !isUserLoaded;

  const scoreCount = scoreData?.scoreCount ?? 0;
  const likeCount = scoreData?.likeCount ?? 0;
  const dislikeCount = scoreData?.dislikeCount ?? 0;
  const netScore = scoreData?.scorePoint ?? 0;
  const hasVotes = scoreCount > 0;
  const sentimentPercent = hasVotes ? Math.round(((netScore + 1) / 2) * 10) : 5;
  const sentimentLabel = !hasVotes
    ? "Awaiting first vote"
    : netScore > 0
      ? "Positive tilt"
      : netScore < 0
        ? "Negative tilt"
        : "Perfect balance";
  const sentimentColor = !hasVotes
    ? "text-white/70"
    : netScore >= 0
      ? "text-[#98ffbf]"
      : "text-[#ff7c9d]";

  const canVote =
    isSignedIn &&
    !isOwnDream &&
    !isVoteStateLoading &&
    userScore?.hasScored === false;
  const voteLocked = Boolean(userScore?.hasScored);

  const handleVote = async (vote: ScoreValue) => {
    if (!canVote) {
      return;
    }
    setPendingChoice(vote);
    setError(null);
    try {
      await submitScore({ dreamId, score: vote });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit your signal. Try again.",
      );
    } finally {
      setPendingChoice(null);
    }
  };

  return (
    <div className="rounded-2xl border border-[#00ff41]/30 bg-[#020a07]/80 p-6 shadow-[0_0_40px_rgba(0,255,65,0.08)]">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.45em] text-[#00ff41]/70">
            Signal score
          </p>
          {isScoreLoading ? (
            <div className="mt-3 h-9 w-24 rounded-full bg-[#042014] opacity-60 animate-pulse" />
          ) : (
            <>
              <p className={cn("text-3xl font-semibold", sentimentColor)}>
                {hasVotes ? `${sentimentPercent}/10` : "-"}
              </p>
              <p className="text-sm text-white/60">{sentimentLabel}</p>
            </>
          )}
          <p className="mt-2 text-xs font-mono uppercase tracking-[0.4em] text-[#78ffb3]/70">
            {scoreCount} {scoreCount === 1 ? "vote" : "votes"}
          </p>
        </div>

        <div className="space-y-1 text-sm text-white/70">
          {isScoreLoading ? (
            <>
              <div className="h-4 w-40 rounded-full bg-[#042014] opacity-60 animate-pulse" />
              <div className="h-4 w-32 rounded-full bg-[#042014] opacity-60 animate-pulse" />
            </>
          ) : (
            <>
              <p className="flex items-center gap-2 text-[#a7ffd0]">
                <span className="font-mono text-lg text-[#00ff41]">+</span>
                {likeCount} approvals
              </p>
              <p className="flex items-center gap-2 text-[#ff91af]">
                <span className="font-mono text-lg text-[#ff4d88]">-</span>
                {dislikeCount} dismissals
              </p>
            </>
          )}
        </div>
      </div>

      <div className="mt-6 h-2 w-full overflow-hidden rounded-full bg-[#03150f]">
        <div
          className="h-full bg-gradient-to-r from-[#ff4d88] via-[#00ff41] to-[#00ff41] transition-all duration-500"
          style={{ width: `${sentimentPercent}%` }}
        />
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <VoteButton
          label={userScore?.score === "like" ? "Liked" : "Like"}
          glyph="+"
          onClick={() => handleVote("like")}
          disabled={!canVote || pendingChoice !== null}
          active={userScore?.score === "like"}
          loading={pendingChoice === "like"}
        />
        <VoteButton
          label={userScore?.score === "dislike" ? "Dismissed" : "Dislike"}
          glyph="-"
          onClick={() => handleVote("dislike")}
          disabled={!canVote || pendingChoice !== null}
          active={userScore?.score === "dislike"}
          loading={pendingChoice === "dislike"}
          negative
        />
      </div>

      <StatusMessage
        error={error}
        isOwnDream={isOwnDream}
        isSignedIn={Boolean(isSignedIn)}
        isVoteStateLoading={isVoteStateLoading}
        voteLocked={voteLocked}
        userScore={userScore?.score ?? null}
      />
    </div>
  );
}

type VoteButtonProps = {
  label: string;
  glyph: string;
  onClick: () => void;
  disabled: boolean;
  active: boolean;
  loading: boolean;
  negative?: boolean;
};

function VoteButton({
  label,
  glyph,
  onClick,
  disabled,
  active,
  loading,
  negative,
}: VoteButtonProps) {
  return (
    <Button
      type="button"
      variant="subtle"
      size="lg"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "border border-[#00ff41]/30 bg-[#03140d]/80 text-white transition hover:border-[#00ff41]/60",
        active && "border-[#00ff41] bg-[#052616]",
        negative &&
          "border-[#ff4d88]/40 text-[#ffc5d6] hover:border-[#ff4d88]/70",
        negative && active && "border-[#ff7aa7] bg-[#20040c] text-white",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#0a2417] font-mono text-lg text-[#8bffc2]",
          negative && "bg-[#2b050f] text-[#ff8fb0]",
        )}
      >
        {loading ? "..." : glyph}
      </span>
      <span>{loading ? "Linking..." : label}</span>
    </Button>
  );
}

type StatusMessageProps = {
  error: string | null;
  isOwnDream: boolean;
  isSignedIn: boolean;
  isVoteStateLoading: boolean;
  voteLocked: boolean;
  userScore: ScoreValue | null;
};

function StatusMessage({
  error,
  isOwnDream,
  isSignedIn,
  isVoteStateLoading,
  voteLocked,
  userScore,
}: StatusMessageProps) {
  let message: string | null = null;
  let toneClass = "text-white/70";

  if (error) {
    message = error;
    toneClass = "text-[#ff96b1]";
  } else if (isOwnDream) {
    message = "You can't score your own dream - balance must come from Zion.";
    toneClass = "text-[#ff8fb1]";
  } else if (!isSignedIn && !isVoteStateLoading) {
    message = "Sign in to register your signal.";
    toneClass = "text-[#a8ffe0]";
  } else if (voteLocked && userScore) {
    message =
      userScore === "like"
        ? "Signal logged: you liked this dream."
        : "Signal logged: you dismissed this dream.";
    toneClass = "text-[#7dffbb]";
  } else if (!voteLocked) {
    message = "Choose how this dream resonated with you.";
  }

  if (!message) {
    return null;
  }

  return <p className={cn("mt-4 text-sm", toneClass)}>{message}</p>;
}
