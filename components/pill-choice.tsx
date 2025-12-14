"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAction, useMutation, useQuery } from "convex/react";

import { api } from "@/convex/_generated/api";
import { type Id } from "@/convex/_generated/dataModel";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type DrawingStyle =
  | "sketch"
  | "cartoonish"
  | "realistic"
  | "anime"
  | "fantastic"
  | "surreal";

type PillChoiceProps = {
  dreamId: Id<"dream">;
};

export default function PillChoice({ dreamId }: PillChoiceProps) {
  const t = useTranslations();
  const interpretation = useQuery(
    api.interpretation.getInterpretationByDreamId,
    { dreamId },
  );
  const chooseInterpretation = useMutation(
    api.interpretation.chooseInterpretation,
  );

  const router = useRouter();
  const createSketch = useAction(api.sketch.createSketch);

  const [pendingChoice, setPendingChoice] = useState<
    "redpill" | "bluepill" | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [loadingMessage, setLoadingMessage] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<DrawingStyle>("realistic");

  const pills = useMemo(() => {
    if (!interpretation) {
      return [];
    }
    return [
      {
        id: "redpill" as const,
        label: t("pillChoice.pills.redPill.label"),
        accent: "from-[#ff003c] via-[#ff1f7a] to-[#ff6b97]",
        description:
          interpretation.redpill?.[0]?.content ??
          t("pillChoice.pills.redPill.description"),
      },
      {
        id: "bluepill" as const,
        label: t("pillChoice.pills.bluePill.label"),
        accent: "from-[#0032ff] via-[#0066ff] to-[#00c3ff]",
        description:
          interpretation.bluepill?.[0]?.content ??
          t("pillChoice.pills.bluePill.description"),
      },
    ];
  }, [interpretation, t]);

  const alreadyChosen = interpretation?.choice ?? null;
  const isLoading = interpretation === undefined;

  useEffect(() => {
    if (!isGenerating) {
      setProgress(0);
      return;
    }
    setProgress(12);
    const intervalId = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) {
          return prev;
        }
        return Math.min(90, prev + 5 + Math.random() * 6);
      });
    }, 1200);
    return () => clearInterval(intervalId);
  }, [isGenerating]);

  const handleChoice = async (choice: "redpill" | "bluepill") => {
    if (!interpretation || alreadyChosen || isGenerating) {
      return;
    }
    let completedGeneration = false;
    setPendingChoice(choice);
    setError(null);
    setSuccess(null);
    setLoadingMessage(null);
    try {
      const interpretationId = await chooseInterpretation({ dreamId, choice });
      setSuccess(
        choice === "redpill"
          ? t("pillChoice.pills.redPill.success")
          : t("pillChoice.pills.bluePill.success"),
      );
      setIsGenerating(true);
      setLoadingMessage(t("pillChoice.status.generatingJourney"));
      await createSketch({ interpretationId, style: selectedStyle });
      setProgress(100);
      setSuccess(t("pillChoice.status.visualsReady"));
      setLoadingMessage(t("pillChoice.status.sketchesStabilized"));
      completedGeneration = true;
      setTimeout(() => {
        router.push(`/gallery/${dreamId}`);
      }, 600);
    } catch (err) {
      const fallback =
        err instanceof Error ? err.message : "Something went wrong.";
      setError(fallback);
    } finally {
      setPendingChoice(null);
      if (!completedGeneration) {
        setIsGenerating(false);
        setLoadingMessage(null);
      }
    }
  };

  if (isLoading) {
    return (
      <Card className="max-w-5xl border-dashed text-center">
        <CardHeader>
          <CardTitle>{t("pillChoice.status.decrypting")}</CardTitle>
          <CardDescription>
            {t("pillChoice.status.establishingUplink")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mx-auto h-2 w-60 overflow-hidden rounded-full bg-[#062019]">
            <div className="h-full w-1/2 animate-pulse bg-[#00ff41]" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!interpretation) {
    return (
      <Card className="max-w-4xl text-center">
        <CardHeader>
          <CardTitle>{t("pillChoice.status.noInterpretation")}</CardTitle>
          <CardDescription>
            {t("pillChoice.status.tryNewDream")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/dream"
            className={buttonVariants({
              variant: "outline",
              className: "inline-flex",
            })}
          >
            {t("pillChoice.status.returnToConsole")}
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
        <div className="space-y-2 text-center">
        <p className="text-xs font-mono uppercase tracking-[0.4em] text-[#00ff41]/80">
          {t("pillChoice.dreamNumber", { id: interpretation._id })}
        </p>
        <h1 className="text-4xl font-semibold text-[#e5ffee]">
          {t("pillChoice.chooseReality")}
        </h1>
        <p className="text-[#a6f4c3]/90">
          {t("pillChoice.choiceDescription")}
        </p>
      </div>

      <Card className="border-[#00ff41]/20 bg-[#04100c]/60">
        <CardHeader>
          <CardTitle className="text-lg">{t("pillChoice.drawingStyle")}</CardTitle>
          <CardDescription className="text-sm text-white/70">
            {t("pillChoice.styleDescription")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(
              [
                { value: "sketch", label: t("pillChoice.styles.sketch") },
                { value: "cartoonish", label: t("pillChoice.styles.cartoonish") },
                { value: "realistic", label: t("pillChoice.styles.realistic") },
                { value: "anime", label: t("pillChoice.styles.anime") },
                { value: "fantastic", label: t("pillChoice.styles.fantastic") },
                { value: "surreal", label: t("pillChoice.styles.surreal") },
              ] as const
            ).map((style) => (
              <Button
                key={style.value}
                variant={selectedStyle === style.value ? "default" : "outline"}
                size="sm"
                disabled={Boolean(alreadyChosen) || isGenerating}
                onClick={() => setSelectedStyle(style.value as DrawingStyle)}
                className={
                  selectedStyle === style.value
                    ? "border-[#00ff41]"
                    : "border-[#00ff41]/20"
                }
              >
                {style.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {pills.map((pill) => (
          <Card
            key={pill.id}
            className="group relative overflow-hidden border-[#00ff41]/10 bg-[#04100c]/80 flex flex-col"
          >
            <div
              className={`absolute inset-0 opacity-40 blur-3xl transition-all duration-500 group-hover:opacity-60 bg-linear-to-br ${pill.accent}`}
            />
            <CardHeader className="relative">
              <CardTitle className="text-2xl">{pill.label}</CardTitle>
              <CardDescription className="text-base leading-relaxed text-white/80">
                {pill.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="relative flex flex-col gap-4 flex-1">
              <div className="mt-auto flex flex-col gap-4">
                <div className="rounded-2xl border border-white/20 bg-black/40 px-4 py-3 font-mono text-xs uppercase tracking-[0.5em] text-white/70">
                  {pill.id === "redpill" ? t("pillChoice.pills.redPill.protocol") : t("pillChoice.pills.bluePill.protocol")}
                </div>
                <Button
                  variant={pill.id === "redpill" ? "redpill" : "bluepill"}
                  size="lg"
                  disabled={
                    Boolean(alreadyChosen) ||
                    pendingChoice !== null ||
                    isGenerating
                  }
                  onClick={() => handleChoice(pill.id)}
                >
                  {alreadyChosen === pill.id
                    ? t("pillChoice.buttons.selected")
                    : alreadyChosen
                      ? t("pillChoice.buttons.locked")
                      : pendingChoice === pill.id
                        ? t("pillChoice.buttons.linking")
                        : isGenerating
                          ? t("pillChoice.buttons.generating")
                          : t("pillChoice.buttons.ingest")}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {isGenerating && (
        <Card className="border-[#00ff41]/30 bg-[#020b07]/80 text-center">
        <CardHeader>
          <CardTitle className="text-[#a9ffca]">
            {loadingMessage ?? t("pillChoice.status.generatingJourney")}
          </CardTitle>
          <CardDescription className="text-[#6fe0a7]">
            {t("pillChoice.status.canTakeMinute")}
          </CardDescription>
        </CardHeader>
          <CardContent>
            <div className="mx-auto mb-4 h-3 w-full max-w-lg overflow-hidden rounded-full border border-[#00ff41]/40 bg-[#03140d]">
              <div
                className="h-full bg-gradient-to-r from-[#008f2d] via-[#00ff41] to-[#6dff9f] transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="font-mono text-xs uppercase tracking-[0.4em] text-[#00ff41]">
              {t("voting.percentSynced", { percent: progress.toFixed(0) })}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2 text-sm">
        {error && (
          <p className="rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-red-100">
            {error}
          </p>
        )}
        {success && (
          <p className="rounded-2xl border border-[#00ff41]/40 bg-[#06321c]/60 px-4 py-2 text-[#a9ffca]">
            {success}
          </p>
        )}
        {alreadyChosen && (
          <p className="rounded-2xl border border-[#00ff41]/20 bg-[#04150e]/80 px-4 py-2 font-mono text-xs uppercase tracking-[0.4em] text-[#74ffb2]">
            {t("pillChoice.status.choiceRecorded", { choice: alreadyChosen })}
          </p>
        )}
      </div>

      <div className="text-center">
        <Link
          href="/dream"
          className={buttonVariants({
            variant: "ghost",
            className: "inline-flex",
          })}
        >
          {t("pillChoice.status.logAnother")}
        </Link>
      </div>
    </div>
  );
}
