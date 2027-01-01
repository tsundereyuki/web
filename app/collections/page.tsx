import type { Metadata } from "next";
import { connection } from "next/server";
import {
  listBooks,
  listWishes,
  type CollectionItem,
} from "../../lib/cms/collections";
import CollectionsView from "./collections-view";

export const metadata: Metadata = {
  title: "Collections",
  description: "Yuki's books and wishlist.",
  alternates: { canonical: "/collections" },
};

/** A list, or null if it couldn't be loaded, so one failing leaves the other. */
async function orNull(name: string, items: Promise<CollectionItem[]>) {
  try {
    return await items;
  } catch (error) {
    console.error(`collections: could not load ${name}`, error);
    return null;
  }
}

export default async function CollectionsPage() {
  // Rendered per request (the lists themselves are cached for a minute), so a
  // build without the API, or a failed load, is never kept as the page.
  await connection();
  const [books, wishes] = await Promise.all([
    orNull("books", listBooks()),
    orNull("the wishlist", listWishes()),
  ]);
  return <CollectionsView books={books} wishes={wishes} />;
}
