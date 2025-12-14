import { mutation, query } from "./_generated/server";
import { v, ConvexError } from "convex/values";
import { getUser } from "./lib/getUser";
import { api } from "./_generated/api";
import { rateLimiter } from "./rateLimit";

// Create a new task with the given text
export const createDream = mutation({
  args: { content: v.string() },
  handler: async (ctx, args) => {
    const userId = await getUser(ctx);

    // Apply per-user rate limit
    const rateLimitResult = await rateLimiter.limit(ctx, "createDream", {
      key: userId.subject,
    });
    if (!rateLimitResult.ok) {
      throw new ConvexError({
        kind: "RATE_LIMITED",
        message: `Too many dream creations. Please try again in ${Math.ceil((rateLimitResult.retryAfter ?? 0) / 1000)} seconds.`,
        retryAfter: rateLimitResult.retryAfter,
      });
    }

    // Validate that content is not empty
    if (!args.content || args.content.trim().length === 0) {
      throw new Error("Dream content cannot be empty");
    }

    // Validate that content does not exceed 5000 characters
    if (args.content.length > 5000) {
      throw new Error(
        "Dream content exceeds the maximum length of 5000 characters",
      );
    }

    const isUserHasDreamOfToday = await ctx.runQuery(
      api.dream.isUserHasDreamOfToday,
    );
    if (isUserHasDreamOfToday.showErrorMessage) {
      throw new Error(
        "User has already created a dream today and 30 seconds have passed",
      );
    }
    const newDreamId = await ctx.db.insert("dream", {
      content: args.content,
      user_id: userId.subject,
    });
    return newDreamId;
  },
});

export const isUserHasDreamOfToday = query({
  args: {},
  returns: v.object({
    isDreamOfToday: v.boolean(),
    showErrorMessage: v.boolean(),
  }),
  handler: async (ctx) => {
    const userId = await getUser(ctx);
    const today = new Date().toISOString().split("T")[0];
    const dream = await ctx.db
      .query("dream")
      .withIndex("by_user_id", (q) => q.eq("user_id", userId.subject))
      .order("desc")
      .first();
    if (!dream) {
      return {
        isDreamOfToday: false,
        showErrorMessage: false,
      };
    }

    const dreamDate = new Date(dream._creationTime);
    const isDreamOfToday = dreamDate.toISOString().split("T")[0] === today;
    // Check if 30 seconds have passed since the dream was created
    const isThirtySecondsPassed =
      new Date().getTime() - dreamDate.getTime() > 30 * 1000;
    return {
      isDreamOfToday,
      showErrorMessage: isDreamOfToday && isThirtySecondsPassed,
    };
  },
});

export const deleteDream = mutation({
  args: { dreamId: v.id("dream") },
  handler: async (ctx, args) => {
    const userId = await getUser(ctx);
    const dream = await ctx.db.get(args.dreamId);
    if (!dream) {
      throw new Error("Dream not found");
    }
    if (dream.user_id !== userId.subject) {
      throw new Error("User does not have permission to delete this dream");
    }
    await ctx.db.delete(args.dreamId);
  },
});

export const getDreamById = query({
  args: { dreamId: v.id("dream") },
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id("dream"),
      _creationTime: v.number(),
      content: v.string(),
      user_id: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const userId = await getUser(ctx);
    const dream = await ctx.db.get(args.dreamId);
    if (!dream) {
      throw new Error("Dream not found");
    }
    if (dream.user_id !== userId.subject) {
      throw new Error("User does not have permission to get this dream");
    }
    return dream;
  },
});
