declare module "*.mdx" {
  import type { ComponentType, ReactElement } from "react";

  const content: ComponentType<Record<string, unknown>>;
  export default content;

  export const ThaiBio: (props: { initialNow?: number }) => ReactElement;
  export const EnglishBio: (props: { initialNow?: number }) => ReactElement;
}
