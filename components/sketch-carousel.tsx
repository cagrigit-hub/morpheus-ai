"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useMutation, useQuery } from "convex/react";

import { api } from "@/convex/_generated/api";
import { type Id } from "@/convex/_generated/dataModel";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useUser } from "@clerk/nextjs";

type SketchCarouselProps = {
  dreamId: Id<"dream">;
};

type Slide = {
  order: number;
  url: string | null;
  sceneTitle: string;
  sceneContent: string;
};

export default function SketchCarousel({ dreamId }: SketchCarouselProps) {
  const t = useTranslations();
  const gallery = useQuery(api.sketch.getGalleryByDreamId, { dreamId });
  const [currentIndex, setCurrentIndex] = useState(0);

  const isLoading = gallery === undefined;

  const slides: Slide[] = useMemo(() => {
    if (!gallery) {
      return [];
    }
    const sceneByOrder = new Map(
      gallery.interpretation.scenes.map((scene) => [scene.order, scene]),
    );
    return gallery.sketches.map((sketch) => {
      const scene = sceneByOrder.get(sketch.order);
      return {
        order: sketch.order,
        url: sketch.url,
        sceneTitle: scene?.title ?? `Scene ${sketch.order + 1}`,
        sceneContent:
          scene?.content ?? "Scene details uploading from the Construct...",
      };
    });
  }, [gallery]);

  useEffect(() => {
    setCurrentIndex(0);
  }, [slides.length]);

  const handleNext = useCallback(() => {
    if (slides.length === 0) {
      return;
    }
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const handlePrevious = useCallback(() => {
    if (slides.length === 0) {
      return;
    }
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length === 0) {
      return;
    }
    const listener = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") {
        handleNext();
      }
      if (event.key === "ArrowLeft") {
        handlePrevious();
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [handleNext, handlePrevious, slides.length]);

  if (isLoading) {
    return (
      <div className="rounded-3xl border border-[#0d3827]/50 bg-[#010907]/90 p-10 text-center shadow-[0_0_60px_rgba(0,255,65,0.08)]">
        <p className="font-mono text-xs uppercase tracking-[0.4em] text-[#00ff41]">
          {t("sketchCarousel.loadingGallery")}
        </p>
        <div className="mx-auto mt-6 h-2 w-56 overflow-hidden rounded-full bg-[#032214]">
          <div className="h-full w-1/3 animate-pulse bg-[#00ff41]" />
        </div>
      </div>
    );
  }

  if (!gallery) {
    return (
      <StatusPanel
        title={t("sketchCarousel.galleryNotFound")}
        description={t("sketchCarousel.dreamReclaimed")}
      />
    );
  }

  if (gallery.status === "pending_interpretation") {
    return (
      <StatusPanel
        title={t("sketchCarousel.interpretationInProgress")}
        description={t("sketchCarousel.stillDecoding")}
      />
    );
  }

  if (gallery.status === "pending_choice") {
    return (
      <StatusPanel
        title={t("sketchCarousel.awaitingChoice")}
        description={t("sketchCarousel.pickPill")}
      />
    );
  }

  if (gallery.status === "awaiting_sketches") {
    return (
      <StatusPanel
        title={t("sketchCarousel.noSketchesYet")}
        description={t("sketchCarousel.visualSynthesis")}
        actionLabel={t("sketchCarousel.returnToConsole")}
        actionHref="/dream"
      />
    );
  }

  if (slides.length === 0) {
    return (
      <StatusPanel
        title={t("sketchCarousel.sketchDataMissing")}
        description={t("sketchCarousel.couldntLoad")}
        actionLabel={t("sketchCarousel.reload")}
        onAction={() => window.location.reload()}
      />
    );
  }

  const activeSlide = slides[currentIndex];
  const accentIsBlue = gallery.interpretation.choice === "bluepill";
  const accentGlow = accentIsBlue
    ? "shadow-[0_0_50px_rgba(0,102,255,0.25)]"
    : "shadow-[0_0_50px_rgba(255,51,102,0.25)]";

  return (
    <div className="space-y-8">
      <div
        className={cn(
          "rounded-3xl border border-[#0d3827]/60 bg-linear-to-br from-[#010807] via-[#02130d] to-[#050b09] p-8 transition-shadow",
          accentGlow,
        )}
      >
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/5 pb-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.4em] text-[#00ff41]/80">
              {t("sketchCarousel.dreamId", { id: gallery.dream._id })}
            </p>
            <h2 className="text-3xl font-semibold text-white">
              {gallery.dream.title}
            </h2>
          </div>
          <div className="text-right">
            <p className="font-mono text-xs uppercase tracking-[0.4em] text-[#00ff41]/70">
              {accentIsBlue ? t("sketchCarousel.bluePillReality") : t("sketchCarousel.redPillReality")}
            </p>
            <p className="text-sm text-white/80">
              {currentIndex + 1} / {slides.length}
            </p>
          </div>
        </header>

        <div className="relative mt-8 overflow-hidden rounded-2xl border border-white/10 bg-black/50">
          {activeSlide.url ? (
            <div className="relative h-[420px] w-full">
              <Image
                src={activeSlide.url}
                alt={activeSlide.sceneTitle}
                fill
                unoptimized
                priority={false}
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 800px"
              />
            </div>
          ) : (
            <div className="flex h-[420px] items-center justify-center bg-linear-to-br from-[#021d15] via-[#041f18] to-[#080f0e]">
              <p className="text-white/60">{t("sketchCarousel.sketchMaterializing")}</p>
            </div>
          )}
          <CarouselButton
            direction="prev"
            label={t("sketchCarousel.previousScene")}
            onClick={handlePrevious}
          />
          <CarouselButton
            direction="next"
            label={t("sketchCarousel.nextScene")}
            onClick={handleNext}
          />
        </div>

        <section className="mt-8 space-y-3">
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.5em] text-[#00ff41]">
            {t("sketchCarousel.scene", { order: activeSlide.order })}
          </p>
          <h3 className="text-2xl font-semibold text-white">
            {activeSlide.sceneTitle}
          </h3>
          <p className="text-base leading-relaxed text-white/80">
            {activeSlide.sceneContent}
          </p>
        </section>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {slides.map((slide, index) => (
              <button
                key={slide.order}
                aria-label={`Go to scene ${index + 1}`}
                onClick={() => setCurrentIndex(index)}
                className={cn(
                  "cursor-pointer h-2.5 w-2.5 rounded-full border border-[#00ff41]/50 transition",
                  index === currentIndex
                    ? "bg-[#00ff41]"
                    : "bg-transparent hover:bg-[#00ff41]/40",
                )}
              />
            ))}
          </div>
          <p className="font-mono text-xs uppercase tracking-[0.4em] text-[#00ff41]/70">
            {gallery.interpretation.choice}
          </p>
        </div>
      </div>

      <p className="text-center text-sm text-white/60">
        {gallery.dream.content}
      </p>

      {/* Score Widget - Fixed on larger screens, inline on mobile */}
      <div className="lg:fixed lg:top-24 lg:right-8 lg:z-40 mt-8 lg:mt-0">
        <SimpleVoteButtons
          dreamId={dreamId}
          dreamOwnerId={gallery.dream.user_id}
        />
      </div>
    </div>
  );
}

type StatusPanelProps = {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
};

function StatusPanel({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: StatusPanelProps) {
  return (
    <div className="rounded-3xl border border-[#0d3827]/40 bg-[#020a07]/90 p-10 text-center shadow-[0_0_50px_rgba(0,255,65,0.05)]">
      <p className="font-mono text-xs uppercase tracking-[0.4em] text-[#00ff41]/80">
        {title}
      </p>
      <p className="mt-4 text-base text-white/80">{description}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className={buttonVariants({
            variant: "ghost",
            className: "mt-6 border border-[#00ff41]/30 bg-[#03140d]",
          })}
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && (
        <Button
          variant="ghost"
          className="mt-6 border border-[#00ff41]/30 bg-[#03140d]"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

type CarouselButtonProps = {
  direction: "prev" | "next";
  label: string;
  onClick: () => void;
};

function CarouselButton({ direction, label, onClick }: CarouselButtonProps) {
  const isPrev = direction === "prev";
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className={cn(
        "cursor-pointer absolute top-1/2 -translate-y-1/2 rounded-full border border-white/30 bg-black/40 px-4 py-3 text-white transition hover:bg-white/20",
        isPrev ? "left-4" : "right-4",
      )}
    >
      {isPrev ? "←" : "→"}
    </button>
  );
}

type SimpleVoteButtonsProps = {
  dreamId: Id<"dream">;
  dreamOwnerId: string;
};

function SimpleVoteButtons({ dreamId, dreamOwnerId }: SimpleVoteButtonsProps) {
  const t = useTranslations();
  const { user, isLoaded: isUserLoaded, isSignedIn } = useUser();
  const scoreData = useQuery(api.score.getDreamScore, { dreamId });
  const userScore = useQuery(api.score.isUserHasScoredDream, { dreamId });
  const submitScore = useMutation(api.score.scoreDream);

  const [pendingChoice, setPendingChoice] = useState<"like" | "dislike" | null>(
    null,
  );
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const viewerId = user?.id ?? null;
  const isOwnDream = Boolean(viewerId && viewerId === dreamOwnerId);

  const isVoteStateLoading = userScore === undefined || !isUserLoaded;
  const isScoreLoading = scoreData === undefined;

  const canVote =
    isSignedIn &&
    !isOwnDream &&
    !isVoteStateLoading &&
    userScore?.hasScored === false;
  const userVote = userScore?.score;

  const scoreCount = scoreData?.scoreCount ?? 0;
  const likeCount = scoreData?.likeCount ?? 0;
  const dislikeCount = scoreData?.dislikeCount ?? 0;
  const netScore = scoreData?.scorePoint ?? 0;
  const hasVotes = scoreCount > 0;
  const sentimentPercent = hasVotes ? Math.round(((netScore + 1) / 2) * 10) : 5;
  const likePercent = hasVotes ? Math.round((likeCount / scoreCount) * 100) : 0;
  const dislikePercent = hasVotes
    ? Math.round((dislikeCount / scoreCount) * 100)
    : 0;
  const scoreLabel = !hasVotes
    ? t("voting.awaitingFirstSignal")
    : netScore > 0
      ? t("voting.trendingPositive")
      : netScore < 0
        ? t("voting.trendingCritical")
        : t("voting.perfectBalance");

  useEffect(() => {
    if (!hasVotes) {
      setIsDetailsOpen(false);
    }
  }, [hasVotes]);

  const handleVote = async (vote: "like" | "dislike") => {
    if (!canVote) return;

    setPendingChoice(vote);
    try {
      await submitScore({ dreamId, score: vote });
    } catch (err) {
      console.error("Failed to vote:", err);
    } finally {
      setPendingChoice(null);
    }
  };

  const handleToggleDetails = () => {
    if (isScoreLoading) {
      return;
    }
    setIsDetailsOpen((prev) => !prev);
  };

  return (
    <div className="flex w-full max-w-[280px] flex-col gap-4">
      {/* Score Display */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={handleToggleDetails}
          disabled={isScoreLoading}
          aria-controls="score-breakdown"
          aria-expanded={isDetailsOpen}
          className={cn(
            "group w-full rounded-2xl border border-[#00ff41]/30 bg-linear-to-b from-[#06180f]/95 to-[#020805]/95 px-5 py-4 text-left shadow-[0_0_25px_rgba(0,255,65,0.08)] transition-all duration-300",
            "hover:border-[#00ff41]/50 hover:shadow-[0_0_30px_rgba(0,255,65,0.12)]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff41]/70",
            isDetailsOpen &&
              "border-[#00ff41]/70 shadow-[0_0_35px_rgba(0,255,65,0.18)]",
            isScoreLoading && "cursor-default opacity-70",
          )}
        >
          <div className="flex items-center justify-between text-[0.6rem] uppercase tracking-[0.4em] text-white/60">
            <span className="font-mono">{t("voting.signalScore")}</span>
            <span className="flex items-center gap-1.5 text-[0.55rem] text-white/50 transition-colors group-hover:text-white/70">
              {isDetailsOpen ? t("voting.hide") : t("voting.details")}
              <ChevronIcon open={isDetailsOpen} />
            </span>
          </div>
          {isScoreLoading ? (
            <div className="mt-3 space-y-2.5 animate-pulse">
              <div className="h-9 w-20 rounded-lg bg-white/10" />
              <div className="h-3 w-28 rounded-md bg-white/5" />
              <div className="h-1.5 w-full rounded-full bg-white/5 mt-3" />
            </div>
          ) : (
            <>
              <div className="mt-3 flex items-end justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-3xl font-bold text-white leading-none mb-1.5">
                    {hasVotes ? `${sentimentPercent}/10` : "-"}
                  </p>
                  <p className="text-xs text-white/70 leading-tight">
                    {scoreLabel}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-xl font-semibold text-[#9effc4] leading-none mb-1">
                    {scoreCount}
                  </p>
                  <p className="text-[0.55rem] uppercase tracking-[0.4em] text-white/60 leading-none">
                    {scoreCount === 1 ? t("voting.vote") : t("voting.votes")}
                  </p>
                </div>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-linear-to-r from-[#ff4d88] via-[#00ff41] to-[#00ff41] transition-all duration-500 ease-out"
                  style={{ width: `${sentimentPercent}%` }}
                />
              </div>
            </>
          )}
        </button>
        {!isScoreLoading && isDetailsOpen && (
          <div
            id="score-breakdown"
            className="rounded-xl border border-white/10 bg-black/70 backdrop-blur-sm px-4 py-3.5 text-sm text-white/80 shadow-[0_0_25px_rgba(0,255,65,0.08)] animate-in fade-in slide-in-from-top-2 duration-300"
          >
            {hasVotes ? (
              <div className="space-y-2.5">
                <div className="font-mono text-[0.6rem] uppercase tracking-[0.35em] text-white/50 mb-2">
                  {t("voting.breakdown")}
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                    <span className="text-[0.6rem] uppercase tracking-[0.3em] text-white/60">
                      {t("voting.approvals")}
                    </span>
                    <span className="text-base font-semibold text-[#a7ffd0]">
                      {likeCount}
                      <span className="ml-1.5 text-[0.65rem] font-normal text-white/50">
                        ({likePercent}%)
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                    <span className="text-[0.6rem] uppercase tracking-[0.3em] text-white/60">
                      {t("voting.dismissals")}
                    </span>
                    <span className="text-base font-semibold text-[#ff9dbd]">
                      {dislikeCount}
                      <span className="ml-1.5 text-[0.65rem] font-normal text-white/50">
                        ({dislikePercent}%)
                      </span>
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-white/10 bg-linear-to-r from-[#04170e] to-[#020804] px-3 py-2 mt-2">
                  <span className="text-[0.6rem] uppercase tracking-[0.3em] text-white/60">
                    {t("voting.netTilt")}
                  </span>
                  <span className="text-sm font-semibold text-white">
                    {scoreLabel}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-white/60 text-center py-1">
                {t("voting.noSignalsYet")}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Vote Buttons */}
      {isOwnDream ? (
        <div className="rounded-xl border border-white/15 bg-black/60 backdrop-blur-sm px-4 py-3 text-center text-xs text-white/60">
          {t("voting.cantVoteOwn")}
        </div>
      ) : !isSignedIn && !isVoteStateLoading ? (
        <div className="rounded-xl border border-white/15 bg-black/60 backdrop-blur-sm px-4 py-3 text-center text-xs text-white/60">
          {t("voting.signInToVote")}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <button
            onClick={() => handleVote("like")}
            disabled={!canVote || pendingChoice !== null}
            className={cn(
              "cursor-pointer group flex items-center justify-center gap-2.5 rounded-xl border px-5 py-3.5 text-base font-medium transition-all duration-200",
              userVote === "like"
                ? "border-[#00ff41] bg-[#042112] text-[#dfffe7] shadow-[0_0_25px_rgba(0,255,65,0.35)] scale-[1.02]"
                : canVote
                  ? "border-white/20 bg-black/60 backdrop-blur-sm text-white hover:border-[#00ff41]/50 hover:bg-[#042112]/50 hover:scale-[1.02] active:scale-100"
                  : "border-white/10 bg-black/40 text-white/40 cursor-not-allowed",
            )}
          >
            <span
              className={cn(
                "text-2xl transition-transform",
                canVote && "group-hover:scale-110",
              )}
            >
              {pendingChoice === "like" ? "⏳" : "👍"}
            </span>
            <span className="font-semibold">
              {userVote === "like" ? t("voting.liked") : t("voting.like")}
            </span>
          </button>

          <button
            onClick={() => handleVote("dislike")}
            disabled={!canVote || pendingChoice !== null}
            className={cn(
              "cursor-pointer group flex items-center justify-center gap-2.5 rounded-xl border px-5 py-3.5 text-base font-medium transition-all duration-200",
              userVote === "dislike"
                ? "border-[#ff4d88] bg-[#2c0815] text-white shadow-[0_0_25px_rgba(255,77,136,0.35)] scale-[1.02]"
                : canVote
                  ? "border-white/20 bg-black/60 backdrop-blur-sm text-white hover:border-[#ff4d88]/50 hover:bg-[#2c0815]/50 hover:scale-[1.02] active:scale-100"
                  : "border-white/10 bg-black/40 text-white/40 cursor-not-allowed",
            )}
          >
            <span
              className={cn(
                "text-2xl transition-transform",
                canVote && "group-hover:scale-110",
              )}
            >
              {pendingChoice === "dislike" ? "⏳" : "👎"}
            </span>
            <span className="font-semibold">
              {userVote === "dislike" ? t("voting.dismissed") : t("voting.dislike")}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 12 8"
      className={cn(
        "h-2.5 w-2.5 text-white/60 transition-transform duration-300 ease-out",
        open && "rotate-180",
      )}
      aria-hidden="true"
    >
      <path
        d="M1 1.5 6 6.5 11 1.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
