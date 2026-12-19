import type { ComponentProps } from "react";
import { siteMdxComponents } from "@/components/mdx/site-components";

/**
 * Markdown styles for the profile: the site's own tags (`<color>`, `<lgbtq>`,
 * `<Location>`, `<Time>`…) plus headings, lists, quotes and rules.
 */
export const profileMdxComponents = {
  ...siteMdxComponents,
  h2: (props: ComponentProps<"h2">) => (
    <h2
      className="mt-8 mb-2 text-lg font-medium tracking-tight first:mt-0"
      {...props}
    />
  ),
  h3: (props: ComponentProps<"h3">) => (
    <h3 className="mt-6 mb-2 text-base font-medium" {...props} />
  ),
  p: (props: ComponentProps<"p">) => (
    <p className="my-3 leading-relaxed text-pretty" {...props} />
  ),
  ul: (props: ComponentProps<"ul">) => (
    <ul className="my-3 list-disc space-y-1 pl-5" {...props} />
  ),
  ol: (props: ComponentProps<"ol">) => (
    <ol className="my-3 list-decimal space-y-1 pl-5" {...props} />
  ),
  blockquote: (props: ComponentProps<"blockquote">) => (
    <blockquote
      className="my-4 border-l-2 pl-4 text-muted-foreground"
      {...props}
    />
  ),
  hr: () => <hr className="my-8 border-border" />,
};
