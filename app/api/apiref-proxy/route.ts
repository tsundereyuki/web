import { API_ORIGIN, openapi } from "@/lib/docs/openapi";

// Only the documented API may be reached through this proxy.
export const { GET, HEAD, PUT, POST, PATCH, DELETE } = openapi.createProxy({
  allowedOrigins: [API_ORIGIN],
});
