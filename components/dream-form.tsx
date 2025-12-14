"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAction, useMutation, useQuery } from "convex/react";

import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

export default function DreamForm() {
  const t = useTranslations();
  const router = useRouter();
  const hasDreamToday = useQuery(api.dream.isUserHasDreamOfToday);
  const createDream = useMutation(api.dream.createDream);
  const interpretDream = useAction(api.interpretation.interpretDream);

  const [content, setContent] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const maxCharacters = 5000;

  // Transform backend error messages to user-friendly messages
  const getUserFriendlyError = (errorMessage: string): string => {
    if (errorMessage.includes("Dream content cannot be empty")) {
      return t("dreamForm.errors.emptyDream");
    }
    if (errorMessage.includes("Dream content exceeds the maximum length of 5000 characters")) {
      return t("dreamForm.errors.tooLong");
    }
    if (errorMessage.includes("User has already created a dream today and 30 seconds have passed")) {
      return t("dreamForm.errors.alreadyDreamed");
    }
    if (errorMessage.includes("User has already created a dream today")) {
      return t("dreamForm.errors.alreadyDreamed");
    }
    // Return original message for unknown errors
    return errorMessage;
  };

  const isLoading = hasDreamToday === undefined;
  const disabled =
    Boolean(hasDreamToday?.isDreamOfToday) || isSubmitting || isLoading || content.length > maxCharacters;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setStatus(null);

    // Frontend validation: check character limit
    if (content.length > maxCharacters) {
      setError(t("dreamForm.errors.tooLong"));
      return;
    }

    setIsSubmitting(true);
    try {
      setStatus(t("dreamForm.status.recording"));
      const newDreamId = await createDream({
        content: content.trim(),
      });
      setStatus(t("dreamForm.status.crafting"));
      await interpretDream({ dreamId: newDreamId });
      router.push(`/interpret/choice/${newDreamId}`);
    } catch (err) {
      const rawMessage =
        err instanceof Error ? err.message : t("dreamForm.errors.somethingWrong");
      const userFriendlyMessage = getUserFriendlyError(rawMessage);
      setError(userFriendlyMessage);
      setStatus(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="relative w-full max-w-3xl overflow-hidden">
      <div className="pointer-events-none absolute -inset-20 bg-[radial-gradient(circle_at_top,rgba(0,255,65,0.18),transparent_60%)]" />
      <CardHeader className="relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>{t("dreamForm.logTodayDream")}</CardTitle>
            <CardDescription className="text-base">
              {t("dreamForm.formDescription")}
            </CardDescription>
          </div>
          <span className="rounded-full border border-[#00ff41]/40 bg-[#02150f]/80 px-4 py-1 text-xs font-mono uppercase tracking-[0.3em] text-[#00ff41]">
            {hasDreamToday
              ? t("dreamForm.status.dreamLocked")
              : isLoading
                ? t("dreamForm.status.linking")
                : t("dreamForm.status.ready")}
          </span>
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-[#9dfabf]">
              {t("dreamForm.dreamLog")}
            </label>
            <Textarea
              placeholder={t("dreamForm.placeholder")}
              value={content}
              onChange={(event) => {
                const newValue = event.target.value;
                if (newValue.length <= maxCharacters) {
                  setContent(newValue);
                  setError(null); // Clear error when user starts typing within limit
                }
              }}
              disabled={disabled}
              className="min-h-[220px]"
            />
            <div className="flex justify-end">
              <span className={`text-xs font-mono ${
                content.length > maxCharacters * 0.9
                  ? content.length >= maxCharacters
                    ? "text-red-400"
                    : "text-yellow-400"
                  : "text-[#9dfabf]/70"
              }`}>
                {content.length}/{maxCharacters}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 text-sm">
            {error && (
              <p className="rounded-xl border border-red-500/50 bg-red-500/10 px-4 py-2 text-red-200">
                {error}
              </p>
            )}
            {status && (
              <p className="rounded-xl border border-[#00ff41]/40 bg-[#06321c]/60 px-4 py-2 text-[#98ffbf]">
                {status}
              </p>
            )}
            {hasDreamToday && hasDreamToday.showErrorMessage && !isLoading && (
              <p className="rounded-xl border border-[#ff003c]/40 bg-[#27040c]/80 px-4 py-2 text-[#ff7c9d]">
                {t("dreamForm.alreadyUploaded")}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              size="lg"
              disabled={disabled}
              className="flex-1 min-w-[200px]"
            >
              {isSubmitting ? t("dreamForm.status.openingPortal") : t("dreamForm.status.interpretMyDream")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="font-mono text-xs uppercase tracking-[0.35em]"
              onClick={() => {
                setContent("");
                setError(null);
                setStatus(null);
              }}
              disabled={disabled && !hasDreamToday}
            >
              {t("dreamForm.reset")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
