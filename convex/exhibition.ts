import { paginationOptsValidator, type PaginationOptions } from "convex/server";
import { query, type QueryCtx } from "./_generated/server";
import { type Doc, type Id } from "./_generated/dataModel";
import { v } from "convex/values";

type ExhibitionItem = {
  dreamId: Id<"dream">;
  title: string;
  description: string;
  firstImageUrl: string | null;
  choice: "redpill" | "bluepill";
  createdAt: number;
  scorePoint: number;
};

const DESCRIPTION_MAX_LENGTH = 240;

function trimDescription(text: string): string {
  if (text.length <= DESCRIPTION_MAX_LENGTH) {
    return text;
  }
  return `${text.slice(0, DESCRIPTION_MAX_LENGTH).trim()}…`;
}

async function calculateDreamScore(
  ctx: QueryCtx,
  dreamId: Id<"dream">,
): Promise<number> {
  const scores = await ctx.db
    .query("score")
    .withIndex("by_dream_id", (q) => q.eq("dreamId", dreamId))
    .collect();

  if (scores.length === 0) {
    return 0;
  }

  let netScore = 0;
  for (const score of scores) {
    if (score.score === "like") {
      netScore += 1;
    } else {
      netScore -= 1;
    }
  }

  return netScore / scores.length;
}

async function buildExhibitionPage(
  ctx: QueryCtx,
  sketches: Doc<"sketch">[],
  pillFilter: "redpill" | "bluepill" | null,
): Promise<ExhibitionItem[]> {
  const deduped = new Map<Id<"dream">, ExhibitionItem>();

  for (const sketch of sketches) {
    const interpretation = await ctx.db.get(sketch.interpretation_id);
    if (!interpretation || !interpretation.choice) {
      continue;
    }

    // Apply pill filter if specified
    if (pillFilter && interpretation.choice !== pillFilter) {
      continue;
    }

    const dream = await ctx.db.get(interpretation.dreamId);
    if (!dream || deduped.has(dream._id)) {
      continue;
    }

    const imageUrl = await ctx.storage.getUrl(sketch.sketch_id);
    const scorePoint = await calculateDreamScore(ctx, dream._id);

    deduped.set(dream._id, {
      dreamId: dream._id,
      title: interpretation.title,
      description: trimDescription(dream.content),
      firstImageUrl: imageUrl,
      choice: interpretation.choice,
      createdAt: sketch._creationTime,
      scorePoint,
    });
  }

  return Array.from(deduped.values());
}

async function getExhibitionSince(
  ctx: QueryCtx,
  since: number,
  paginationOpts: PaginationOptions,
  pillFilter: "redpill" | "bluepill" | null,
  sortOrder: "asc" | "desc" | null,
) {
  // Fetch more items initially since we're filtering and sorting
  const fetchSize = (paginationOpts.numItems ?? 10) * 5;

  const sketches = await ctx.db
    .query("sketch")
    .withIndex("by_creation_time", (q) => q.gte("_creationTime", since))
    .order("desc")
    .take(fetchSize);

  const items = await buildExhibitionPage(ctx, sketches, pillFilter);

  // Sort by score point only if sortOrder is specified
  if (sortOrder !== null) {
    items.sort((a, b) => {
      if (sortOrder === "asc") {
        return a.scorePoint - b.scorePoint;
      } else {
        return b.scorePoint - a.scorePoint;
      }
    });
  }

  // Manual pagination
  const numItems = paginationOpts.numItems ?? 10;
  const page = items.slice(0, numItems);
  const isDone = items.length <= numItems;

  return {
    page,
    isDone,
    continueCursor: "manual-pagination",
  };
}

export const getExhibition = query({
  args: {
    paginationOpts: paginationOptsValidator,
    timeRange: v.union(
      v.literal("daily"),
      v.literal("weekly"),
      v.literal("monthly"),
    ),
    pillFilter: v.union(v.literal("redpill"), v.literal("bluepill"), v.null()),
    sortOrder: v.union(v.literal("asc"), v.literal("desc"), v.null()),
  },
  returns: v.object({
    page: v.array(
      v.object({
        dreamId: v.id("dream"),
        title: v.string(),
        description: v.string(),
        firstImageUrl: v.union(v.string(), v.null()),
        choice: v.union(v.literal("redpill"), v.literal("bluepill")),
        createdAt: v.number(),
        scorePoint: v.number(),
      }),
    ),
    isDone: v.boolean(),
    continueCursor: v.string(),
  }),

  handler: async (ctx, args) => {
    const now = new Date();
    let since: number;

    switch (args.timeRange) {
      case "daily":
        since = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
        ).getTime();
        break;
      case "weekly":
        since = now.getTime() - 7 * 24 * 60 * 60 * 1000;
        break;
      case "monthly":
        since = now.getTime() - 30 * 24 * 60 * 60 * 1000;
        break;
    }

    return await getExhibitionSince(
      ctx,
      since,
      args.paginationOpts,
      args.pillFilter,
      args.sortOrder,
    );
  },
});

// Keep legacy queries for backward compatibility
export const getDailyExhibition = query({
  args: {
    paginationOpts: paginationOptsValidator,
  },

  handler: async (ctx, args) => {
    const now = new Date();
    const startOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    ).getTime();

    return await getExhibitionSince(
      ctx,
      startOfDay,
      args.paginationOpts,
      null,
      "desc",
    );
  },
});

export const getWeeklyExhibition = query({
  args: {
    paginationOpts: paginationOptsValidator,
  },

  handler: async (ctx, args) => {
    const now = new Date();
    const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;

    return await getExhibitionSince(
      ctx,
      sevenDaysAgo,
      args.paginationOpts,
      null,
      "desc",
    );
  },
});

export const getMonthlyExhibition = query({
  args: {
    paginationOpts: paginationOptsValidator,
  },

  handler: async (ctx, args) => {
    const now = new Date();
    const thirtyDaysAgo = now.getTime() - 30 * 24 * 60 * 60 * 1000;

    return await getExhibitionSince(
      ctx,
      thirtyDaysAgo,
      args.paginationOpts,
      null,
      "desc",
    );
  },
});
