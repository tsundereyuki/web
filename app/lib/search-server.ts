import { createFromSource } from "fumadocs-core/search/server";
import { source } from "./docs-source";

/** The docs search index, shared by the docs UI and the agent search. */
export const searchServer = createFromSource(source, { language: "english" });
