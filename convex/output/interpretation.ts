// JSON Schema for OpenRouter structured outputs
// Matches the interpretation schema: redpill scenes + bluepill scenes
import { z } from "zod";
export const interpretationSchema = z.object({
  title: z.string(),
  redpill: z.array(
    z.object({
      title: z.string(),
      content: z.string(),
      order: z.number(),
      image_prompt: z.string(),
    }),
  ),
  bluepill: z.array(
    z.object({
      title: z.string(),
      content: z.string(),
      order: z.number(),
      image_prompt: z.string(),
    }),
  ),
});
