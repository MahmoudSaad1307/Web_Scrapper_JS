import { z } from "zod";

export const StepSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("navigate"), url: z.string().url() }),
  z.object({
    action: z.literal("capture"),
    selector: z.string(),
    as: z.string().optional(),
    merge: z.boolean().optional()
  }),
  z.object({
    action: z.literal("click"),
    selector: z.string(),
    waitForNav: z.boolean().optional()
  }),
  z.object({
    action: z.literal("waitFor"),
    selector: z.string(),
    timeout: z.number().int().positive().optional()
  }),
  z.object({
    action: z.literal("save"),
    variable: z.string(),
    output: z.string(),
    format: z.enum(["json", "csv"])
  }),
  z.object({ action: z.literal("screenshot"), output: z.string() }),
  z.object({
    action: z.literal("paginate"),
    nextSelector: z.string(),
    maxPages: z.number().int().positive(),
    captureSelector: z.string(),
    as: z.string()
  })
]);

export const WorkflowSchema = z.object({
  name: z.string().min(1),
  config: z
    .object({
      headless: z.boolean().optional(),
      delay: z.number().int().nonnegative().optional(),
      retries: z.number().int().positive().optional(),
      concurrency: z.number().int().positive().optional(),
      userAgent: z.union([z.literal("random"), z.string()]).optional()
    })
    .optional(),
  steps: z.array(StepSchema).min(1)
});

export type Workflow = z.infer<typeof WorkflowSchema>;
export type WorkflowStep = z.infer<typeof StepSchema>;
