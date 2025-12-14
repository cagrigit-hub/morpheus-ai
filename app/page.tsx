"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";

import Header from "@/components/header";
import ExhibitionCard from "@/components/exhibition-card";
import { buttonVariants } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { api } from "@/convex/_generated/api";
import { usePaginatedQuery } from "convex/react";
import { cn } from "@/lib/utils";

type ExhibitionRange = "daily" | "weekly" | "monthly";
type PillFilter = "redpill" | "bluepill" | null;
type SortOrder = "asc" | "desc" | null;

export default function HomePage() {
  const t = useTranslations();
  const [range, setRange] = useState<ExhibitionRange>("daily");
  const [pillFilter, setPillFilter] = useState<PillFilter>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>(null);

  const { results, status, loadMore, isLoading } = usePaginatedQuery(
    api.exhibition.getExhibition,
    {
      timeRange: range,
      pillFilter: pillFilter,
      sortOrder: sortOrder,
    },
    { initialNumItems: 6 },
  );
  console.log(results);
  const cards = useMemo(() => results ?? [], [results]);
  const isInitialLoading = !results && isLoading;

  const heroCopy: Record<ExhibitionRange, string> = {
    daily: t("homePage.filters.dailyDescription"),
    weekly: t("homePage.filters.weeklyDescription"),
    monthly: t("homePage.filters.monthlyDescription"),
  };

  const FILTERS: Array<{ id: ExhibitionRange; label: string }> = [
    { id: "daily", label: t("homePage.filters.daily") },
    { id: "weekly", label: t("homePage.filters.weekly") },
    { id: "monthly", label: t("homePage.filters.monthly") },
  ];

  return (
    <div className="min-h-screen bg-[#010a07] text-white">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(0,255,65,0.15),transparent_55%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,65,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,65,0.06)_1px,transparent_1px)] bg-size-[140px_140px]" />
      </div>
      <Header />
      <main className="mx-auto w-full max-w-6xl px-4 pb-20 pt-16 sm:px-6 lg:px-8">
        <section className="text-center">
          <p className="text-xs font-mono uppercase tracking-[0.75em] text-[#00ff41]/80">
            {t("homePage.exhibitionTitle")}
          </p>
          <h1 className="mt-4 text-5xl font-semibold leading-tight text-[#e5ffee]">
            {t("homePage.heroTitle")}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-[#bdeed0]">
            {t("homePage.heroDescription")}
          </p>
        </section>

        <section className="mt-10 flex flex-col items-center gap-6">
          {/* Time Range Filter */}
          <div className="flex flex-col items-center gap-3">
            <p className="text-xs font-mono uppercase tracking-[0.4em] text-white/50">
              {t("homePage.timeRange")}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  className={buttonVariants({
                    variant: range === filter.id ? "default" : "ghost",
                    size: "sm",
                    className: cn(
                      "rounded-full border border-white/10 px-6 font-mono text-xs uppercase tracking-[0.6em] ",
                      range === filter.id
                        ? "bg-[#00ff41] text-[#02130c]"
                        : "text-white/70 hover:text-white",
                    ),
                  })}
                  onClick={() => setRange(filter.id)}
                  disabled={range === filter.id}
                >
                  {filter.label}
                </button>
              ))}
            </div>
            <p className="text-sm text-white/60">{heroCopy[range]}</p>
          </div>

          {/* Optional Filters - Compact Dropdowns */}
          <div className="flex flex-wrap justify-center gap-4 w-full max-w-md">
            {/* Pill Filter Dropdown */}
            <div className="w-[200px]">
              <Select
                label={t("homePage.filters.pillFilter")}
                value={pillFilter ?? "all"}
                onChange={(e) =>
                  setPillFilter(
                    e.target.value === "all"
                      ? null
                      : (e.target.value as PillFilter),
                  )
                }
              >
                <option value="all">{t("homePage.filters.allPills")}</option>
                <option value="bluepill">
                  {t("homePage.filters.bluePill")}
                </option>
                <option value="redpill">{t("homePage.filters.redPill")}</option>
              </Select>
            </div>

            {/* Sort Order Dropdown */}
            <div className="w-[200px]">
              <Select
                label={t("homePage.filters.sortByScore")}
                value={sortOrder ?? "default"}
                onChange={(e) =>
                  setSortOrder(
                    e.target.value === "default"
                      ? null
                      : (e.target.value as SortOrder),
                  )
                }
              >
                <option value="default">
                  {t("homePage.filters.defaultSort")}
                </option>
                <option value="desc">
                  {t("homePage.filters.highestToLowest")}
                </option>
                <option value="asc">
                  {t("homePage.filters.lowestToHighest")}
                </option>
              </Select>
            </div>
          </div>
        </section>

        <section className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {isInitialLoading &&
            Array.from({ length: 3 }).map((_, index) => (
              <div
                key={`skeleton-${index}`}
                className="h-[360px] animate-pulse rounded-2xl border border-white/10 bg-white/5"
              />
            ))}
          {!isInitialLoading && cards.length === 0 && (
            <div className="col-span-full rounded-2xl border border-white/10 bg-black/30 p-10 text-center text-white/70">
              {t("homePage.emptyState")}
            </div>
          )}
          {cards.map((card) => (
            <ExhibitionCard key={card.dreamId} {...card} />
          ))}
        </section>

        <div className="mt-12 flex justify-center">
          <button
            type="button"
            onClick={() => loadMore(6)}
            disabled={status !== "CanLoadMore"}
            className={buttonVariants({
              variant: "subtle",
              className: cn(
                "uppercase tracking-[0.4em]",
                status !== "CanLoadMore" && "opacity-40 cursor-not-allowed",
              ),
            })}
          >
            {t("homePage.loadMore")}
          </button>
        </div>
      </main>
    </div>
  );
}
