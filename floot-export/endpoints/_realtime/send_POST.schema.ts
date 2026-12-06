import { z } from "zod";
import superjson from "superjson";

const message = z.object({
  channel: z.string(),
  data: z.unknown(),
});

// One message, or a batch: RealtimeClient.send() puts everything sent within
