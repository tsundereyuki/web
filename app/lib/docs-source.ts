import { defineDocs } from "fumadocs-mdx/macro";
import { loader, multiple } from "fumadocs-core/source";
import { openapi } from "./openapi";
import { i18n } from "./i18n";

const docs = defineDocs({ dir: "content/docs" });

const API_DIR = "apiref";
const API_TITLE = "API References";

// Folder slugs come from tag names, so "Last.fm" becomes `last.fm` (titled
// "Fm"). Each tag listed here is moved to a clean slug with its real title.
const TAG_FOLDERS: Record<string, { slug: string; title: string }> = {
  "last.fm": { slug: "lastfm", title: "Last.fm" },
};

// One page per endpoint, grouped into a folder per tag.
const endpoints = await openapi.staticSource({
  baseDir: API_DIR,
  groupBy: "tag",
  meta: { folderStyle: "folder" },
});

// The section's own page: every endpoint and its playground in one place.
const overview = await openapi.staticSource({ baseDir: API_DIR, per: "file" });

for (const file of endpoints.files) {
  for (const [from, to] of Object.entries(TAG_FOLDERS)) {
    const prefix = `${API_DIR}/${from}/`;
    if (!file.path.startsWith(prefix)) continue;
    file.path = `${API_DIR}/${to.slug}/${file.path.slice(prefix.length)}`;
    if (file.type === "meta") file.data.title = to.title;
  }
  if (file.type === "meta" && file.path === `${API_DIR}/meta.json`) {
    const folders = (file.data.pages ?? []).map(
      (name) => TAG_FOLDERS[name]?.slug ?? name,
    );
    file.data = {
      ...file.data,
      title: API_TITLE,
      pages: ["index", ...folders],
    };
  }
}

for (const file of overview.files) {
  if (file.type !== "page") continue;
  file.path = `${API_DIR}/index.mdx`;
  file.data = {
    ...file.data,
    title: API_TITLE,
    description:
      "Every endpoint of the API. Open Try in Playground on any of them to send a live request.",
  };
  endpoints.files.push(file);
}

export const source = loader(
  multiple({
    docs: docs.toFumadocsSource(),
    openapi: endpoints,
  }),
  {
    baseUrl: "/docs",
    i18n,
    plugins: [openapi.loaderPlugin()],
  },
);
