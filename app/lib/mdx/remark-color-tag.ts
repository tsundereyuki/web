type Node = { type: string; name?: string | null; children?: Node[] };

/**
 * MDX passes lowercase JSX tags straight to the DOM, so `<color>` would not
 * reach a component. Rename it to `<Color>`, which MDX resolves from the
 * `components` prop like any other component.
 */
export function remarkColorTag() {
  const visit = (node: Node) => {
    if (
      (node.type === "mdxJsxTextElement" ||
        node.type === "mdxJsxFlowElement") &&
      node.name === "color"
    )
      node.name = "Color";
    node.children?.forEach(visit);
  };
  return (tree: Node) => visit(tree);
}
