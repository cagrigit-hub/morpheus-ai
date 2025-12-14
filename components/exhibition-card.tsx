"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { type Id } from "@/convex/_generated/dataModel";
import { cn } from "@/lib/utils";

type ExhibitionCardProps = {
  dreamId: Id<"dream">;
  title: string;
  description: string;
  firstImageUrl: string | null;
  choice: "redpill" | "bluepill";
  createdAt: number;
  scorePoint: number;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

export default function ExhibitionCard({
  dreamId,
  title,
  description,
  firstImageUrl,
  choice,
  createdAt,
  scorePoint,
}: ExhibitionCardProps) {
  const t = useTranslations();
  const pillVariant =
    choice === "bluepill"
      ? "from-[#04345d]/70 via-[#031b2e]/80 to-[#020f1a]/90 border-[#00c3ff]/30"
      : "from-[#2a040f]/70 via-[#180207]/85 to-[#0d0104]/90 border-[#ff3b74]/30";

  return (
    <Link
      href={`/gallery/${dreamId}`}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-linear-to-br p-1 transition-transform duration-300 hover:-translate-y-1 hover:shadow-[0_25px_45px_rgba(0,0,0,0.45)]",
        pillVariant,
      )}
    >
      <div className="relative aspect-4/3 overflow-hidden rounded-xl border border-white/5 bg-black/50">
        {firstImageUrl ? (
          <Image
            src={firstImageUrl}
            alt={title}
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, 400px"
            className="object-cover blur-[2px] transition duration-500 group-hover:blur-[0.5px]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-[#02150f] to-[#010706] text-white/40">
            {t("exhibitionCard.renderingDream")}
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#010a07] via-transparent to-transparent opacity-80" />

        {/* Score Badge */}
        <div className="absolute top-3 right-1 rotate-6 rounded-lg border border-[#00ff41]/30 bg-black/80 px-3 py-1.5 backdrop-blur-sm">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-mono text-white/60">{t("exhibitionCard.score")}</span>
            <span className="text-sm font-bold text-[#00ff41]">
              {(((scorePoint + 1) / 2) * 10).toFixed(1)}/10
            </span>
          </div>
        </div>

        <div className="absolute bottom-4 left-4 flex flex-col gap-1">
          <span className="text-xs font-mono uppercase tracking-[0.4em] text-[#b8ffe0]/80">
            {choice === "bluepill" ? t("exhibitionCard.bluePill") : t("exhibitionCard.redPill")}
          </span>
          <h3 className="text-xl font-semibold text-white">{title}</h3>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between rounded-xl border border-white/5 bg-black/40 p-5">
        <p className="line-clamp-3 text-sm text-white/70">{description}</p>
        <div className="mt-6 flex items-center justify-between text-xs font-mono uppercase tracking-[0.3em] text-white/50">
          <span>{dateFormatter.format(new Date(createdAt))}</span>
          <span className="text-[#00ff41]">{t("exhibitionCard.enterGallery")}</span>
        </div>
      </div>
    </Link>
  );
}
