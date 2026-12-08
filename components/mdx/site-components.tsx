import type { ComponentProps, ReactNode } from "react";
import IntentLink from "@/app/components/layout/intent-link";
import Color from "./color";

/** Components available to the site's own markdown (the home bio). */
export const siteMdxComponents = {
  // `<color>` is renamed to `<Color>` at compile time (see remark-color-tag).
  Color,
  // Internal links keep client-side navigation and intent prefetching.
  a: ({ href = "", ...props }: ComponentProps<"a">) =>
    href.startsWith("/") ? (
      <IntentLink href={href} {...props} />
    ) : (
      <a href={href} {...props} />
    ),
};

/** Inline markdown: drop the paragraph wrapper so the text can sit inside an existing element. */
export const inlineMdxComponents = {
  ...siteMdxComponents,
  p: ({ children }: { children?: ReactNode }) => <>{children}</>,
};
