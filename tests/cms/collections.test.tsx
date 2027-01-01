import assert from "node:assert/strict";
import { test } from "node:test";
import { createDocument } from "@mixmark-io/domino";
import { renderToStaticMarkup } from "react-dom/server";
import { SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import CollectionsView from "../../app/collections/collections-view";
import SiteSettingsProvider from "../../components/settings/site-settings-provider";
import {
  filterItems,
  filterOptions,
  readSelection,
  thaiGenre,
} from "../../lib/cms/collection-filters";
import {
  formatPrice,
  shelveBooks,
  wishItem,
  type ApiBook,
  type CollectionItem,
} from "../../lib/cms/collections";

const book = (id: number, extra: Partial<ApiBook> = {}): ApiBook => ({
  id,
  title: `Book ${id}`,
  series: null,
  volumeNumber: null,
  authors: ["A", "B"],
  tags: [],
  category: null,
  coverImageUrl: "https://covers.example/1",
  ...extra,
});

const wish = {
  kind: "book",
  id: 1,
  title: "Wanted",
  detail: "Author",
  price: "295.00",
  currency: "THB",
  quantity: 2,
  url: "https://shop.example/1",
  imageUrl: null,
};

const render = (
  books: CollectionItem[] | null,
  wishes: CollectionItem[] | null,
  search = "",
) =>
  createDocument(
    renderToStaticMarkup(
      <SearchParamsContext.Provider value={new URLSearchParams(search)}>
        <SiteSettingsProvider>
          <CollectionsView books={books} wishes={wishes} />
        </SiteSettingsProvider>
      </SearchParamsContext.Provider>,
    ),
  );

/** The open tab's name and what its panel shows. */
const open = (document: ReturnType<typeof render>) => ({
  tab: document.querySelector('[role="tab"][aria-selected="true"]')!
    .textContent,
  panel: document.querySelector('[role="tabpanel"][data-state="active"]')!,
});

test("a series stands together in volume order", () => {
  const items = shelveBooks([
    book(5, { series: "S", volumeNumber: "10" }),
    book(4),
    book(3, { series: "S", volumeNumber: "2" }),
  ]);
  assert.deepEqual(
    items.map(({ title, volume }) => [title, volume]),
    [
      ["S", "2"],
      ["S", "10"],
      ["Book 4", null],
    ],
  );
});

test("what a book cost and when it was bought never reach the page", () => {
  const owned = { ...book(1), price: "295.00", purchasedOn: "2026-12-01" };
  const [item] = shelveBooks([owned]);
  assert.equal(item.price, null);
  assert.doesNotMatch(JSON.stringify(item), /295|2026/);
});

test("only web addresses are linked or loaded", () => {
  assert.equal(wishItem({ ...wish, url: "javascript:alert(1)" }).href, null);
  assert.equal(shelveBooks([book(1, { coverImageUrl: "x" })])[0].image, null);
});

test("prices drop empty decimals and survive odd currencies", () => {
  assert.equal(formatPrice("295.00", "THB"), "฿295");
  assert.equal(formatPrice("9.50", "USD"), "$9.50");
  assert.equal(formatPrice("5", "??"), "5 ??");
  assert.equal(formatPrice(null, "THB"), null);
});

test("the address picks the tab, and Books is the default", () => {
  const books = shelveBooks([book(1)]);
  const wishes = [wishItem(wish)];
  for (const search of ["", "tab=books", "tab=nope"]) {
    const { tab, panel } = open(render(books, wishes, search));
    assert.equal(tab, "Books1");
    assert.match(panel.textContent!, /Book 1/);
    assert.doesNotMatch(panel.textContent!, /Wanted/);
  }
  const { tab, panel } = open(render(books, wishes, "tab=wishlist"));
  assert.equal(tab, "Wishlist1");
  assert.match(panel.textContent!, /Wanted.*฿295 · ×2/);
  assert.equal(
    panel.querySelector("a")?.getAttribute("href"),
    "https://shop.example/1",
  );
});

test("one list failing leaves the other", () => {
  const wishes = [wishItem(wish)];
  assert.match(open(render(null, wishes)).panel.textContent!, /Couldn't load/);
  assert.match(
    open(render(null, wishes, "tab=wishlist")).panel.textContent!,
    /Wanted/,
  );
  assert.match(open(render([], [])).panel.textContent!, /Nothing here yet/);
});

const library = shelveBooks([
  book(1, { series: "S", volumeNumber: "1", tags: ["Romance", "School"] }),
  book(2, { series: "S", volumeNumber: "2", tags: ["Romance"] }),
  book(3, { tags: ["Art"], category: "Manga" }),
]);

test("filters combine, and each lists only what the others leave", () => {
  const keys = (selection: Parameters<typeof filterItems>[1]) =>
    filterItems(library, selection).map(({ key }) => key);
  assert.deepEqual(keys({}), ["book-1", "book-2", "book-3"]);
  assert.deepEqual(keys({ tag: "Romance" }), ["book-1", "book-2"]);
  assert.deepEqual(keys({ tag: "School", series: "S" }), ["book-1"]);
  assert.deepEqual(filterOptions(library, "tag", { series: "S" }), [
    { value: "Romance", count: 2 },
    { value: "School", count: 1 },
  ]);
  // Its own choice doesn't narrow a filter, so it can be changed directly.
  assert.equal(filterOptions(library, "tag", { tag: "Art" }).length, 3);
});

test("genres have Thai names, and a new one shows as it is", () => {
  assert.equal(thaiGenre("Manga"), "มังงะ");
  assert.equal(thaiGenre("Light novel"), "ไลท์โนเวล");
  assert.equal(thaiGenre("Webtoon"), "เว็บตูน");
  assert.equal(thaiGenre("Artbook"), "Artbook");
});

test("the address sets the filters, ignoring values no book has", () => {
  const read = (search: string) =>
    readSelection(library, new URLSearchParams(search));
  assert.deepEqual(read("tag=romance&series=S"), {
    tag: "Romance",
    series: "S",
  });
  assert.deepEqual(read("tag=nope&genre="), {});

  const document = render(library, [], "genre=manga");
  const { panel } = open(document);
  assert.equal(panel.querySelectorAll("li").length, 1);
  assert.match(panel.textContent!, /1 of 3 books/);
  assert.equal(panel.querySelectorAll("select").length, 3);
  // Wishes have nothing to filter by.
  const wishes = open(render(library, [wishItem(wish)], "tab=wishlist"));
  assert.equal(wishes.panel.querySelectorAll("select").length, 0);
});
