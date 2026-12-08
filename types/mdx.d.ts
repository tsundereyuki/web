declare module "*.mdx" {
  import type { ReactElement } from "react";

  const content: any;
  export default content;

  export const ThaiBio: (props: { initialNow?: number }) => ReactElement;
  export const EnglishBio: (props: { initialNow?: number }) => ReactElement;
}
