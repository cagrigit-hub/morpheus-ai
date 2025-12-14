import { mutation, query } from "./_generated/server";
import { v, ConvexError } from "convex/values";
import { getUser } from "./lib/getUser";
import { rateLimiter } from "./rateLimit";

export const scoreDream = mutation({
  args: {
    dreamId: v.id("dream"),
    score: v.union(v.literal("like"), v.literal("dislike")),
  },
  handler: async (ctx, args) => {
    const userId = await getUser(ctx);

    // Apply per-user rate limit
    const rateLimitResult = await rateLimiter.limit(ctx, "scoreDream", {
      key: userId.subject,
    });
    if (!rateLimitResult.ok) {
      throw new ConvexError({
        kind: "RATE_LIMITED",
        message: `Too many votes. Please try again in ${Math.ceil((rateLimitResult.retryAfter ?? 0) / 1000)} seconds.`,
        retryAfter: rateLimitResult.retryAfter,
      });
    }

    const dream = await ctx.db.get(args.dreamId);
    if (!dream) {
      throw new Error("Dream not found");
    }
    if (dream.user_id === userId.subject) {
      throw new Error("You cannot score your own dream");
    }
    const existingScore = await ctx.db
      .query("score")
      .withIndex("by_dream_id_and_user_id", (q) =>
        q.eq("dreamId", args.dreamId).eq("user_id", userId.subject),
      )
      .first();
    if (existingScore) {
      throw new Error("You have already scored this dream");
    }
    const newScoreId = await ctx.db.insert("score", {
      dreamId: args.dreamId,
      score: args.score,
      user_id: userId.subject,
    });
    return newScoreId;
  },
});

export const getDreamScore = query({
  args: { dreamId: v.id("dream") },
  returns: v.object({
    scorePoint: v.number(),
    scoreCount: v.number(),
    likeCount: v.number(),
    dislikeCount: v.number(),
  }),
  handler: async (ctx, args) => {
    const scores = await ctx.db
      .query("score")
      .withIndex("by_dream_id", (q) => q.eq("dreamId", args.dreamId))
      .collect();

    if (scores.length === 0) {
      return {
        scorePoint: 0,
        scoreCount: 0,
        likeCount: 0,
        dislikeCount: 0,
      };
    }

    let netScore = 0;
    let likeCount = 0;
    let dislikeCount = 0;

    for (const score of scores) {
      if (score.score === "like") {
        netScore += 1;
        likeCount += 1;
      } else {
        netScore -= 1;
        dislikeCount += 1;
      }
    }

    const scorePoint = netScore / scores.length;

    return {
      scorePoint,
      scoreCount: scores.length,
      likeCount,
      dislikeCount,
    };
  },
});

export const isUserHasScoredDream = query({
  args: { dreamId: v.id("dream") },
  returns: v.object({
    hasScored: v.boolean(),
    score: v.union(v.literal("like"), v.literal("dislike"), v.null()),
  }),
  handler: async (ctx, args) => {
    const userIdentity = await ctx.auth.getUserIdentity();
    if (!userIdentity) {
      return {
        hasScored: false,
        score: null,
      };
    }
    const score = await ctx.db
      .query("score")
      .withIndex("by_dream_id_and_user_id", (q) =>
        q.eq("dreamId", args.dreamId).eq("user_id", userIdentity.subject),
      )
      .first();
    if (!score) {
      return {
        hasScored: false,
        score: null,
      };
    }
    return {
      hasScored: true,
      score: score.score,
    };
  },
});
