import { createFromSource } from "fumadocs-core/search/server";
import { source } from "./docs-source";

/**
 * The docs search index, shared by the docs UI and the agent search. It
 * indexes every docs language; the default multilingual tokenizer handles
 * Thai, which has no spaces between words, as well as English.
 */
export const searchServer = createFromSource(source);
