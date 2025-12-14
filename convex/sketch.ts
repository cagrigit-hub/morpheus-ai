import { v, ConvexError } from "convex/values";
import { action, internalMutation, query } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import { getUser } from "./lib/getUser";

const GLOBAL_DAILY_SKETCH_LIMIT = 10;

export const createSketch = action({
  args: {
    interpretationId: v.id("interpretation"),
    style: v.union(
      v.literal("sketch"),
      v.literal("cartoonish"),
      v.literal("realistic"),
      v.literal("anime"),
      v.literal("fantastic"),
      v.literal("surreal"),
    ),
  },
  handler: async (ctx, args) => {
    await getUser(ctx);

    // Then check rate limit
    const currentCount = await ctx.runQuery(
      internal.rateLimit.getSketchDailyCount,
      {},
    );
    if (currentCount >= GLOBAL_DAILY_SKETCH_LIMIT) {
      throw new ConvexError({
        kind: "DAILY_LIMIT_REACHED",
        message: `Daily sketch limit reached (${GLOBAL_DAILY_SKETCH_LIMIT}/day). Please try again tomorrow.`,
        remaining: 0,
      });
    }

    const interpretation = await ctx.runQuery(
      api.interpretation.getInterpretationById,
      {
        interpretationId: args.interpretationId,
      },
    );
    if (!interpretation) {
      throw new Error("Interpretation not found");
    }
    const dreamId = interpretation.dreamId;
    const dream = await ctx.runQuery(api.dream.getDreamById, {
      dreamId: dreamId,
    });
    if (!dream) {
      throw new Error("Dream not found");
    }

    // if date is not today, throw an error
    if (
      new Date(dream._creationTime).toDateString() !== new Date().toDateString()
    ) {
      throw new Error("Dream is not from today");
    }

    const sketches = await ctx.runQuery(
      api.sketch.getSketchesByInterpretationId,
      {
        interpretationId: args.interpretationId,
      },
    );
    if (sketches.length > 0) {
      throw new Error("Sketches already exist for this interpretation");
    }

    // Get the chosen pill scenes (or default to redpill)
    const scenes =
      interpretation.choice === "bluepill"
        ? interpretation.bluepill
        : interpretation.redpill;

    // Sort scenes by order
    const sortedScenes = [...scenes].sort((a, b) => a.order - b.order);

    const sketchIds: string[] = [];

    // Generate images in parallel for all scenes
    const results = await Promise.all(
      sortedScenes.map(async (scene) => {
        const response = await fetch(
          "https://openrouter.ai/api/v1/chat/completions",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: process.env.OPENROUTER_IMAGE_MODEL,
              messages: [
                {
                  role: "user",
                  content: `
                  Draw this scene: ${scene.image_prompt} Pill: ${interpretation.choice} 
                  Depending on the pill give the atmosphere we need. Redpill Bluepill like in matrix.
                  Style: ${args.style}

                  Style-specific clarifications:
                  - **Realistic:**  
                    Natural colors, believable lighting, clear details.  
                    Realistic but *not hyper-realistic or uncanny*.  
                    Aim for a natural photographic feel with smooth forms. 

                  - **Cartoonish:**  
                    Simplified shapes, bolder outlines, expressive but not exaggerated.  
                    Keep proportions stable and avoid too abstract or chaotic forms.  
                    Colors should be vivid but controlled.
             

                  - **Sketch:**  
                    Pencil or ink drawing vibe, visible linework, simple shading.  
                    Consistent hand-drawn appearance. Comic-like but not exactly

                  - **Anime:**  
                    Clean lineart, controlled shading, expressive eyes.  
                    Stable proportions and smooth gradients typical of anime illustrations.

                  - **Fantastic:**  
                    Slightly magical or mythical tone, enhanced lighting or color accents.  
                    Still keep characters recognizable and consistent across images.

                  - **Surreal:**  
                    Dreamlike or strange elements but with coherent composition. Like salvador dali painting but not exactly keep style original.
                    Avoid randomness; surreal elements should have visual purpose.
                  `,
                },
              ],
              modalities: ["image", "text"],
            }),
          },
        );

        const result = await response.json();

        if (result.choices && result.choices[0]?.message?.images?.[0]) {
          const image = result.choices[0].message.images[0];
          const imageUrl = image.image_url.url;

          let blob: Blob;
          if (imageUrl.startsWith("data:")) {
            const base64Data = imageUrl.split(",")[1];
            const binaryData = Uint8Array.from(atob(base64Data), (c) =>
              c.charCodeAt(0),
            );
            blob = new Blob([binaryData], { type: "image/png" });
          } else {
            const imageResponse = await fetch(imageUrl);
            blob = await imageResponse.blob();
          }

          const storageId = await ctx.storage.store(blob);
          return ctx.runMutation(internal.sketch.saveSketch, {
            interpretationId: args.interpretationId,
            sketchId: storageId,
            order: scene.order,
          });
        }
        return null;
      }),
    );

    sketchIds.push(...results.filter((id): id is Id<"sketch"> => id !== null));

    // Increment global sketch counter after successful AI operation
    await ctx.runMutation(internal.rateLimit.incrementSketchDailyUsage, {});

    return sketchIds;
  },
});

// Internal mutation - only callable by createSketch action
export const saveSketch = internalMutation({
  args: {
    interpretationId: v.id("interpretation"),
    sketchId: v.id("_storage"),
    order: v.number(),
  },
  returns: v.id("sketch"),
  handler: async (ctx, args) => {
    const sketchId = await ctx.db.insert("sketch", {
      interpretation_id: args.interpretationId,
      sketch_id: args.sketchId,
      order: args.order,
    });
    return sketchId;
  },
});

export const getSketchesByInterpretationId = query({
  args: { interpretationId: v.id("interpretation") },
  handler: async (ctx, args) => {
    const sketches = await ctx.db
      .query("sketch")
      .withIndex("by_interpretation_id", (q) =>
        q.eq("interpretation_id", args.interpretationId),
      )
      .collect();

    return sketches;
  },
});

export const getSketchUrls = query({
  args: { interpretationId: v.id("interpretation") },
  handler: async (ctx, args) => {
    const sketches = await ctx.db
      .query("sketch")
      .withIndex("by_interpretation_id", (q) =>
        q.eq("interpretation_id", args.interpretationId),
      )
      .collect();

    // Sort by order
    sketches.sort((a, b) => a.order - b.order);

    // Get URLs for each sketch
    const sketchUrls = await Promise.all(
      sketches.map(async (sketch) => ({
        url: await ctx.storage.getUrl(sketch.sketch_id),
        order: sketch.order,
      })),
    );

    return sketchUrls;
  },
});

export const getGalleryByDreamId = query({
  args: { dreamId: v.id("dream") },
  returns: v.union(
    v.null(),
    v.object({
      status: v.union(
        v.literal("pending_interpretation"),
        v.literal("pending_choice"),
        v.literal("awaiting_sketches"),
        v.literal("ready"),
      ),
      dream: v.object({
        _id: v.id("dream"),
        title: v.string(),
        content: v.string(),
        user_id: v.string(),
      }),
      interpretation: v.object({
        choice: v.union(v.literal("redpill"), v.literal("bluepill"), v.null()),
        scenes: v.array(
          v.object({
            title: v.string(),
            content: v.string(),
            order: v.number(),
          }),
        ),
      }),
      sketches: v.array(
        v.object({
          url: v.union(v.string(), v.null()),
          order: v.number(),
        }),
      ),
    }),
  ),
  handler: async (ctx, args) => {
    const dream = await ctx.db.get(args.dreamId);
    if (!dream) {
      return null;
    }

    const interpretation = await ctx.db
      .query("interpretation")
      .withIndex("by_dream_id", (q) => q.eq("dreamId", args.dreamId))
      .first();

    const baseResponse = {
      dream: {
        _id: dream._id,
        title: interpretation?.title ?? "",
        content: dream.content,
        user_id: dream.user_id,
      },
    };

    if (!interpretation) {
      return {
        status: "pending_interpretation" as const,
        ...baseResponse,
        interpretation: { choice: null, scenes: [] },
        sketches: [],
      };
    }

    if (!interpretation.choice) {
      return {
        status: "pending_choice" as const,
        ...baseResponse,
        interpretation: { choice: null, scenes: [] },
        sketches: [],
      };
    }

    const chosenScenes =
      interpretation.choice === "bluepill"
        ? interpretation.bluepill
        : interpretation.redpill;

    const orderedScenes = [...chosenScenes].sort((a, b) => a.order - b.order);

    const sketches = await ctx.db
      .query("sketch")
      .withIndex("by_interpretation_id", (q) =>
        q.eq("interpretation_id", interpretation._id),
      )
      .collect();

    if (sketches.length === 0) {
      return {
        status: "awaiting_sketches" as const,
        ...baseResponse,
        interpretation: {
          choice: interpretation.choice,
          scenes: orderedScenes.map((scene) => ({
            title: scene.title,
            content: scene.content,
            order: scene.order,
          })),
        },
        sketches: [],
      };
    }

    const sketchData = await Promise.all(
      [...sketches]
        .sort((a, b) => a.order - b.order)
        .map(async (sketch) => ({
          url: await ctx.storage.getUrl(sketch.sketch_id),
          order: sketch.order,
        })),
    );

    return {
      status: "ready" as const,
      ...baseResponse,
      interpretation: {
        choice: interpretation.choice,
        scenes: orderedScenes.map((scene) => ({
          title: scene.title,
          content: scene.content,
          order: scene.order,
        })),
      },
      sketches: sketchData,
    };
  },
});
