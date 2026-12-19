export type SiteSearchResult = {
  title: string;
  url: string;
  snippets: string[];
};

/** Search results as Markdown, under the heading agents look for. */
export function searchResultsMarkdown(
  query: string,
  results: SiteSearchResult[],
) {
  const lines = [`# Search results for: ${JSON.stringify(query)}`, ""];
  if (!results.length) lines.push("No results found.", "");
  results.forEach((result, index) => {
    lines.push(`${index + 1}. [${result.title}](<${result.url}>)`);
    for (const snippet of result.snippets)
      lines.push(`   - ${snippet.replace(/\s+/g, " ")}`);
    lines.push("");
  });
  return lines.join("\n");
}
