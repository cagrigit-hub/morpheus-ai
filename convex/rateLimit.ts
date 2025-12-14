import { RateLimiter, MINUTE, HOUR } from "@convex-dev/rate-limiter";
import { components } from "./_generated/api";
import { internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";

// Global daily limits for AI operations (separate limits per operation type)
const GLOBAL_DAILY_INTERPRETATION_LIMIT = 10;
const GLOBAL_DAILY_SKETCH_LIMIT = 10;

// Rate limiter for per-user operations (bot protection)
export const rateLimiter = new RateLimiter(components.rateLimiter, {
  // Dream creation: 5 per hour with burst of 2
  createDream: { kind: "token bucket", rate: 5, period: HOUR, capacity: 2 },

  // Voting: 30 per minute with burst of 5
  scoreDream: { kind: "token bucket", rate: 30, period: MINUTE, capacity: 5 },

  // Choosing interpretation: 10 per minute with burst of 3
  chooseInterpretation: {
    kind: "token bucket",
    rate: 10,
    period: MINUTE,
    capacity: 3,
  },

  // General query rate limit: 100 per minute with burst of 20
  queries: { kind: "token bucket", rate: 100, period: MINUTE, capacity: 20 },

  // AI operations per user (additional protection on top of global limit)
  aiOperation: { kind: "token bucket", rate: 5, period: HOUR, capacity: 2 },
});

// Helper to get today's date string
function getTodayDateString(): string {
  const now = new Date();
  return now.toISOString().split("T")[0];
}

// Internal query to check global daily usage for interpretations
export const getInterpretationDailyCount = internalQuery({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const today = getTodayDateString();
    const usage = await ctx.db
      .query("globalDailyUsage")
      .withIndex("by_date_and_operation_type", (q) =>
        q.eq("date", today).eq("operationType", "interpretation"),
      )
      .first();

    return usage?.count ?? 0;
  },
});

// Internal query to check global daily usage for sketches
export const getSketchDailyCount = internalQuery({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const today = getTodayDateString();
    const usage = await ctx.db
      .query("globalDailyUsage")
      .withIndex("by_date_and_operation_type", (q) =>
        q.eq("date", today).eq("operationType", "sketch"),
      )
      .first();

    return usage?.count ?? 0;
  },
});

// Internal mutation to increment global daily usage for interpretations
export const incrementInterpretationDailyUsage = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const today = getTodayDateString();
    const usage = await ctx.db
      .query("globalDailyUsage")
      .withIndex("by_date_and_operation_type", (q) =>
        q.eq("date", today).eq("operationType", "interpretation"),
      )
      .first();

    if (usage) {
      await ctx.db.patch(usage._id, { count: usage.count + 1 });
    } else {
      await ctx.db.insert("globalDailyUsage", {
        date: today,
        operationType: "interpretation",
        count: 1,
      });
    }
    return null;
  },
});

// Internal mutation to increment global daily usage for sketches
export const incrementSketchDailyUsage = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const today = getTodayDateString();
    const usage = await ctx.db
      .query("globalDailyUsage")
      .withIndex("by_date_and_operation_type", (q) =>
        q.eq("date", today).eq("operationType", "sketch"),
      )
      .first();

    if (usage) {
      await ctx.db.patch(usage._id, { count: usage.count + 1 });
    } else {
      await ctx.db.insert("globalDailyUsage", {
        date: today,
        operationType: "sketch",
        count: 1,
      });
    }
    return null;
  },
});

// Query to get remaining interpretations for today
export const getRemainingInterpretations = internalQuery({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const today = getTodayDateString();
    const usage = await ctx.db
      .query("globalDailyUsage")
      .withIndex("by_date_and_operation_type", (q) =>
        q.eq("date", today).eq("operationType", "interpretation"),
      )
      .first();

    const currentCount = usage?.count ?? 0;
    return Math.max(0, GLOBAL_DAILY_INTERPRETATION_LIMIT - currentCount);
  },
});

// Query to get remaining sketches for today
export const getRemainingSketches = internalQuery({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const today = getTodayDateString();
    const usage = await ctx.db
      .query("globalDailyUsage")
      .withIndex("by_date_and_operation_type", (q) =>
        q.eq("date", today).eq("operationType", "sketch"),
      )
      .first();

    const currentCount = usage?.count ?? 0;
    return Math.max(0, GLOBAL_DAILY_SKETCH_LIMIT - currentCount);
  },
});
