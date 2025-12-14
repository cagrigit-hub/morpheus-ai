import { action, internalMutation, mutation, query } from "./_generated/server";
import { v, ConvexError } from "convex/values";
import { getUser } from "./lib/getUser";
import { morpheusPersonality } from "./prompts/personality";
import { interpretationPrompt } from "./prompts/interpretation";
import { generateObject } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { interpretationSchema } from "./output/interpretation";
import { api, internal } from "./_generated/api";
import { rateLimiter } from "./rateLimit";

const GLOBAL_DAILY_INTERPRETATION_LIMIT = 10;

export const interpretDream = action({
  args: { dreamId: v.id("dream") },
  handler: async (ctx, args) => {
    await getUser(ctx);

    // Check global daily interpretation limit
    const currentCount = await ctx.runQuery(
      internal.rateLimit.getInterpretationDailyCount,
      {},
    );
    if (currentCount >= GLOBAL_DAILY_INTERPRETATION_LIMIT) {
      throw new ConvexError({
        kind: "DAILY_LIMIT_REACHED",
        message: `Daily interpretation limit reached (${GLOBAL_DAILY_INTERPRETATION_LIMIT}/day). Please try again tomorrow.`,
        remaining: 0,
      });
    }

    const dream = await ctx.runQuery(api.dream.getDreamById, {
      dreamId: args.dreamId,
    });
    if (!dream) {
      throw new Error("Dream not found");
    }
    const interpretation = await ctx.runQuery(
      api.interpretation.getInterpretationByDreamId,
      {
        dreamId: args.dreamId,
      },
    );
    if (interpretation) {
      throw new Error("Interpretation already exists for this dream");
    }
    const openRouter = createOpenRouter({
      apiKey: process.env.OPENROUTER_API_KEY,
    });
    const dreamContent = dream.content;

    const { object } = await generateObject({
      model: openRouter("openai/gpt-5-mini"),
      messages: [
        { role: "system", content: morpheusPersonality },
        { role: "system", content: interpretationPrompt },
        {
          role: "user",
          content: `Dream content: ${dreamContent}`,
        },
      ],
      schema: interpretationSchema,
    });

    const interpretationId: string = await ctx.runMutation(
      internal.interpretation.createInterpretation,
      {
        dreamId: args.dreamId,
        interpretation: object,
      },
    );

    // Increment global interpretation counter after successful AI operation
    await ctx.runMutation(
      internal.rateLimit.incrementInterpretationDailyUsage,
      {},
    );

    return interpretationId;
  },
});

export const createInterpretation = internalMutation({
  args: {
    dreamId: v.id("dream"),
    interpretation: v.object({
      title: v.string(),
      redpill: v.array(
        v.object({
          title: v.string(),
          content: v.string(),
          order: v.number(),
          image_prompt: v.string(),
        }),
      ),
      bluepill: v.array(
        v.object({
          title: v.string(),
          content: v.string(),
          order: v.number(),
          image_prompt: v.string(),
        }),
      ),
    }),
  },
  returns: v.id("interpretation"),
  handler: async (ctx, args) => {
    const newInterpretationId = await ctx.db.insert("interpretation", {
      title: args.interpretation.title,
      redpill: args.interpretation.redpill,
      bluepill: args.interpretation.bluepill,
      dreamId: args.dreamId,
    });
    return newInterpretationId;
  },
});

export const chooseInterpretation = mutation({
  args: {
    dreamId: v.id("dream"),
    choice: v.union(v.literal("redpill"), v.literal("bluepill")),
  },
  handler: async (ctx, args) => {
    const userId = await getUser(ctx);

    // Apply per-user rate limit
    const rateLimitResult = await rateLimiter.limit(
      ctx,
      "chooseInterpretation",
      {
        key: userId.subject,
      },
    );
    if (!rateLimitResult.ok) {
      throw new ConvexError({
        kind: "RATE_LIMITED",
        message: `Too many requests. Please try again in ${Math.ceil((rateLimitResult.retryAfter ?? 0) / 1000)} seconds.`,
        retryAfter: rateLimitResult.retryAfter,
      });
    }

    const dream = await ctx.db.get(args.dreamId);

    if (!dream) {
      throw new Error("Dream not found");
    }

    const interpretation = await ctx.db
      .query("interpretation")
      .withIndex("by_dream_id", (q) => q.eq("dreamId", args.dreamId))
      .first();
    if (!interpretation) {
      throw new Error("Interpretation not found");
    }

    if (dream.user_id !== userId.subject) {
      throw new Error(
        "User does not have permission to choose an interpretation for this dream",
      );
    }
    const choice = interpretation.choice;
    if (choice) {
      throw new Error("Choice already made");
    }

    await ctx.db.patch(interpretation._id, {
      choice: args.choice,
    });
    return interpretation._id;
  },
});

export const getInterpretationByDreamId = query({
  args: {
    dreamId: v.id("dream"),
  },
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id("interpretation"),
      _creationTime: v.number(),
      dreamId: v.id("dream"),
      title: v.string(),
      redpill: v.array(
        v.object({
          title: v.string(),
          content: v.string(),
          order: v.number(),
          image_prompt: v.string(),
        }),
      ),
      bluepill: v.array(
        v.object({
          title: v.string(),
          content: v.string(),
          order: v.number(),
          image_prompt: v.string(),
        }),
      ),
      choice: v.optional(v.union(v.literal("redpill"), v.literal("bluepill"))),
    }),
  ),
  handler: async (ctx, args) => {
    const userId = await getUser(ctx);
    const dream = await ctx.runQuery(api.dream.getDreamById, {
      dreamId: args.dreamId,
    });
    if (!dream) {
      throw new Error("Dream not found");
    }
    if (dream.user_id !== userId.subject) {
      throw new Error("User does not have permission to get this dream");
    }
    const interpretation = await ctx.db
      .query("interpretation")
      .withIndex("by_dream_id", (q) => q.eq("dreamId", args.dreamId))
      .first();

    return interpretation;
  },
});

export const getInterpretationById = query({
  args: {
    interpretationId: v.id("interpretation"),
  },
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id("interpretation"),
      _creationTime: v.number(),
      dreamId: v.id("dream"),
      title: v.string(),
      redpill: v.array(
        v.object({
          title: v.string(),
          content: v.string(),
          order: v.number(),
          image_prompt: v.string(),
        }),
      ),
      bluepill: v.array(
        v.object({
          title: v.string(),
          content: v.string(),
          order: v.number(),
          image_prompt: v.string(),
        }),
      ),
      choice: v.optional(v.union(v.literal("redpill"), v.literal("bluepill"))),
    }),
  ),
  handler: async (ctx, args) => {
    const userId = await getUser(ctx);
    const interpretation = await ctx.db.get(args.interpretationId);
    if (!interpretation) {
      return null;
    }
    const dreamId = interpretation.dreamId;
    const dream = await ctx.runQuery(api.dream.getDreamById, {
      dreamId: dreamId,
    });
    if (!dream) {
      throw new Error("Dream not found");
    }
    if (dream.user_id !== userId.subject) {
      throw new Error("User does not have permission to get this dream");
    }
    return interpretation;
  },
});
