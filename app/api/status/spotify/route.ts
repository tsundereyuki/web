import { API_ORIGIN } from "@/app/lib/api-origin";
import { createStatusHandler } from "@/app/lib/status-handler";

export const GET = createStatusHandler({
  freshSeconds: 0,
  name: "Spotify",
  key: "spotify",
  url: `${API_ORIGIN}/v2/spotify`,
});
