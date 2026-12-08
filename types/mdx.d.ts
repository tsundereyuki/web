declare module "*.mdx" {
  import type { ComponentType } from "react";

  const content: ComponentType<Record<string, unknown>>;
  export default content;
}
