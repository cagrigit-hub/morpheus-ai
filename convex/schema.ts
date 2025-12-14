import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// The schema is entirely optional.
// You can delete this file (schema.ts) and the
// app will continue to work.
// The schema provides more precise TypeScript types.
export default defineSchema({
  dream: defineTable({
    content: v.string(),
    user_id: v.string(), // user id from clerk
  }).index("by_user_id", ["user_id"]),
  score: defineTable({
    dreamId: v.id("dream"),
    score: v.union(v.literal("like"), v.literal("dislike")),
    user_id: v.string(),
  })
    .index("by_dream_id", ["dreamId"])
    .index("by_dream_id_and_user_id", ["dreamId", "user_id"]),
  interpretation: defineTable({
    title: v.string(),
    dreamId: v.id("dream"),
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
  }).index("by_dream_id", ["dreamId"]),
  sketch: defineTable({
    interpretation_id: v.id("interpretation"),
    sketch_id: v.id("_storage"),
    order: v.number(),
  }).index("by_interpretation_id", ["interpretation_id"]),
  globalDailyUsage: defineTable({
    date: v.string(), // YYYY-MM-DD format
    operationType: v.union(v.literal("interpretation"), v.literal("sketch")),
    count: v.number(),
  }).index("by_date_and_operation_type", ["date", "operationType"]),
});
