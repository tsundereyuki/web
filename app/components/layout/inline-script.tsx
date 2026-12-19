"use client";

/**
 * An inline script that runs while the HTML is parsed, before first paint.
 * React warns about rendering <script> on the client (where it would never
 * run), so it's `text/plain` there and real JavaScript only in the server
 * HTML; `suppressHydrationWarning` accepts the differing type. This is the
 * pattern from Next's "Preventing flash before hydration" guide.
 */
export default function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
