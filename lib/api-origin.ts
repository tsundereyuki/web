/**
 * Where the API is hosted. Every request to it (lyrics, Spotify and Discord
 * status, the live-status WebSocket, the docs' OpenAPI spec and playground)
 * builds its URL from here. Set NEXT_PUBLIC_API_ORIGIN, e.g.
 * `NEXT_PUBLIC_API_ORIGIN=https://api.example.com`, to move it; it's read at
 * build time, as the browser uses it too.
 */
export const DEFAULT_API_ORIGIN = "https://api.yktn.moe";

export function apiOrigin(value: string | undefined): string {
  const raw = value?.trim();
  if (!raw) return DEFAULT_API_ORIGIN;
  try {
    const url = new URL(
      /^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`,
    );
    if (url.protocol !== "https:" && url.protocol !== "http:")
      return DEFAULT_API_ORIGIN;
    return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return DEFAULT_API_ORIGIN;
  }
}

export const API_ORIGIN = apiOrigin(process.env.NEXT_PUBLIC_API_ORIGIN);
/** The same host over WebSocket: https → wss, http → ws. */
export const API_WS_ORIGIN = API_ORIGIN.replace(/^http/, "ws");
