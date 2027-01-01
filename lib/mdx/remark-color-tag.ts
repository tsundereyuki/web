type Node = { type: string; name?: string | null; children?: Node[] };

/** Lowercase markdown tags and the components they become. */
const RENAMES: Record<string, string> = {
  color: "Color",
  lgbtq: "Lgbtq",
  dere: "Dere",
  game: "Game",
  names: "Names",
  page: "PageLink",
  languages: "Languages",
  proglang: "Proglang",
};

/**
 * MDX passes lowercase JSX tags straight to the DOM, so `<color>` and
 * `<lgbtq>` (and `<game>`) would not reach a component. Rename them to
 * `<Color>`, `<Lgbtq>` and `<Game>`, which MDX resolves from the `components` prop like any other.
 */
export function remarkColorTag() {
  const visit = (node: Node) => {
    if (
      (node.type === "mdxJsxTextElement" ||
        node.type === "mdxJsxFlowElement") &&
      node.name &&
      Object.hasOwn(RENAMES, node.name)
    )
      node.name = RENAMES[node.name];
    node.children?.forEach(visit);
  };
  return (tree: Node) => visit(tree);
}
