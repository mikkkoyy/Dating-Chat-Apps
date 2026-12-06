import { z } from "zod";

export const schema = z
  .object({
    eventId: z.string(),
    type: z.string(),
  })
  .passthrough();

