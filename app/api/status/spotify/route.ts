import { API_ORIGIN } from "@/lib/api-origin";
import { createStatusHandler } from "@/lib/status/status-handler";

export const GET = createStatusHandler({
  freshSeconds: 0,
  name: "Spotify",
  key: "spotify",
  url: `${API_ORIGIN}/v2/spotify`,
});
