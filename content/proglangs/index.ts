import type { KnownList } from "@/components/mdx/known-list";
import { PythonLogo } from "@/components/logos/python";
import { TypescriptLogo } from "@/components/logos/typescript";

/**
 * The programming languages `<proglang />` lists, in this order. `logo` is a
 * component from components/logos; leave it out to show only the name.
 */
export const PROGRAMMING_LANGUAGES: KnownList = {
  /** Start the full list with "2 programming languages, "; a tag can override it. */
  showCount: true,
  unit: {
    one: "programming language",
    many: "programming languages",
    th: "ภาษาโปรแกรม",
  },
  items: [
    { name: "TypeScript", logo: TypescriptLogo },
    { name: "Python", logo: PythonLogo },
  ],
};
