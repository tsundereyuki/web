type Node = {
  type: string;
  data?: { hProperties?: Record<string, string> };
  children?: Node[];
};

/**
 * Keeps headings in content/pages out of Fumadocs' table of contents, which
 * only the docs show. It is code outside the page's component, where a tag like
 * `<color>` in a heading isn't defined, and would break the page.
 */
export function remarkPageHeadings() {
  return (tree: Node, file: { path?: string }) => {
    if (!file.path?.replaceAll("\\", "/").includes("content/pages/")) return;
    for (const node of tree.children ?? [])
      if (node.type === "heading")
        node.data = {
          ...node.data,
          hProperties: { ...node.data?.hProperties, "data-fd-toc": "hidden" },
        };
  };
}
