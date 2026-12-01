import { z } from "zod"

export const httpsUrl = z
  .string()
  .min(1)
  .url({ message: "must be a valid URL" })
  .refine((u) => u.startsWith("https://"), {
    message: "URL must use https",
  })

const optHttpsUrl = z.union([z.literal(""), httpsUrl]).optional()
const shortStr = z.string().max(128).optional()

export const ACTIVITY_TYPES = [0, 1, 2, 3, 5] as const
export type ActivityType = (typeof ACTIVITY_TYPES)[number]

export const richDataSchema = z.object({
  name: z.string().min(1).max(128),
  type: z.union(ACTIVITY_TYPES.map((n) => z.literal(n)) as never),
  url: optHttpsUrl,
  details: shortStr,
  details_url: optHttpsUrl,
  state: shortStr,
  state_url: optHttpsUrl,
  assets: z
    .object({
      large_image: optHttpsUrl,
      large_text: shortStr,
      large_url: optHttpsUrl,
      small_image: optHttpsUrl,
      small_text: shortStr,
      small_url: optHttpsUrl,
    })
    .partial()
    .optional(),
  buttons: z
    .array(z.object({ label: z.string().min(1).max(32), url: httpsUrl }))
    .max(2)
    .optional(),
  timestamps: z
    .object({
      start: z.number().int().nonnegative().optional(),
      end: z.number().int().nonnegative().optional(),
    })
    .optional(),
})

export const statusDataSchema = z.object({
  state: z.string().min(1).max(128),
  emoji: z.string().max(64).optional(),
  status: z.enum(["online", "idle", "dnd", "invisible"]),
})

export const RELOAD_VALUES = [5, 10, 20, 60, 120, 180, 300, 600, 3600] as const
export const settingsPatchSchema = z.object({
  presence_mode: z.enum(["random", "loop", "static"]).optional(),
  presence_reload_seconds: z
    .union(RELOAD_VALUES.map((n) => z.literal(n)) as never)
    .optional(),
  presence_static_id: z.number().optional(),
  status_mode: z.enum(["random", "loop", "static"]).optional(),
  status_reload_seconds: z
    .union(RELOAD_VALUES.map((n) => z.literal(n)) as never)
    .optional(),
  status_static_id: z.number().optional(),
})

export type RichData = z.infer<typeof richDataSchema>
export type StatusData = z.infer<typeof statusDataSchema>