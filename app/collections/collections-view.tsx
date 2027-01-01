"use client";

import { useSearchParams } from "next/navigation";
import { Tabs } from "radix-ui";
import LocalizedMdx from "../../components/settings/localized-mdx";
import { useSiteSettings } from "../../components/settings/site-settings-provider";
import {
  FILTERS,
  filterItems,
  filterOptions,
  readSelection,
  thaiGenre,
  type FilterId,
  type Selection,
} from "../../lib/cms/collection-filters";
import { coverSrcSet } from "../../lib/cms/cover-sizes";
import type { CollectionItem } from "../../lib/cms/collections";

/** Covers likely on screen at once: loaded right away, the rest on scroll. */
const FIRST_COVERS = 8;
/** A cover's width in Shelf's grid, to pick a file from its srcSet. */
const COVER_SIZES =
  "(min-width: 1024px) 130px, (min-width: 768px) 16vw, (min-width: 640px) 19vw, (min-width: 480px) 24vw, 31vw";

const TABS = ["books", "wishlist"] as const;

/**
 * /collections: the books Yuki owns and the wishlist, one tab each. The open
 * tab and the book filters are in the address (/collections?tab=wishlist,
 * /collections?tag=Romance), so any view can be linked to.
 */
export default function CollectionsView({
  books,
  wishes,
}: {
  /** null when the list couldn't be loaded. */
  books: CollectionItem[] | null;
  wishes: CollectionItem[] | null;
}) {
  const { t } = useSiteSettings();
  const params = useSearchParams();
  const tab = TABS.find((id) => id === params?.get("tab")) ?? "books";
  const selection = readSelection(books ?? [], params);
  const shown = books && filterItems(books, selection);
  // Both lists are already here: only the address changes, with no trip to the
  // server. Next keeps useSearchParams in step with it.
  const setParams = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    window.history.replaceState(
      null,
      "",
      next.size ? `/collections?${next}` : "/collections",
    );
  };
  const shelves = {
    books: { name: t("Books", "หนังสือ"), items: books },
    wishlist: { name: t("Wishlist", "ของที่อยากได้"), items: wishes },
  };
  return (
    <main data-wide className="mx-auto w-full max-w-6xl px-5 py-16">
      <h1 className="mb-2 text-3xl font-semibold tracking-tight">
        {t("Collections", "คอลเลกชัน")}
      </h1>
      <p className="mb-8 text-muted-foreground">
        <LocalizedMdx page="collections" />
      </p>
      <Tabs.Root
        value={tab}
        onValueChange={(next) =>
          setParams({ tab: next === "books" ? undefined : next })
        }
      >
        <Tabs.List
          aria-label={t("Collections", "คอลเลกชัน")}
          className="mb-6 inline-flex max-w-full gap-1 rounded-full border glass p-1"
        >
          {TABS.map((id) => (
            <Tabs.Trigger
              key={id}
              value={id}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[state=active]:bg-foreground/15 data-[state=active]:text-foreground"
            >
              {shelves[id].name}
              {shelves[id].items?.length ? (
                <span className="text-xs font-normal text-muted-foreground">
                  {shelves[id].items.length}
                </span>
              ) : null}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {TABS.map((id) => (
          <Tabs.Content
            key={id}
            value={id}
            className="rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {id === "books" && books?.length ? (
              <Filters
                books={books}
                selection={selection}
                shown={shown?.length ?? 0}
                onChange={setParams}
              />
            ) : null}
            <Shelf items={id === "books" ? shown : wishes} />
          </Tabs.Content>
        ))}
      </Tabs.Root>
    </main>
  );
}

/** One dropdown per filter; each lists only what the others leave to pick. */
function Filters({
  books,
  selection,
  shown,
  onChange,
}: {
  books: CollectionItem[];
  selection: Selection;
  shown: number;
  onChange: (changes: Partial<Record<FilterId, string | undefined>>) => void;
}) {
  const { t } = useSiteSettings();
  const names = {
    tag: { label: t("Tag", "แท็ก"), all: t("All tags", "ทุกแท็ก") },
    genre: { label: t("Genre", "แนว"), all: t("All genres", "ทุกแนว") },
    series: { label: t("Series", "ซีรีส์"), all: t("All series", "ทุกซีรีส์") },
  };
  const filtered = FILTERS.some((id) => selection[id] !== undefined);
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      {FILTERS.map((id) => (
        <select
          key={id}
          aria-label={names[id].label}
          value={selection[id] ?? ""}
          onChange={(event) =>
            onChange({ [id]: event.target.value || undefined })
          }
          data-chosen={selection[id] !== undefined || undefined}
          // 16px text on phones, or iOS zooms in on focus.
          className="h-9 max-w-[calc(50%-4px)] max-[743px]:min-h-[28px] min-w-0 rounded-lg border glass px-2.5 text-[16px] text-ellipsis text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-chosen:bg-accent data-chosen:text-foreground sm:max-w-56 sm:text-sm"
        >
          <option value="">{names[id].all}</option>
          {filterOptions(books, id, selection).map(({ value, count }) => (
            <option key={value} value={value}>
              {`${id === "genre" ? t(value, thaiGenre(value)) : value} (${count})`}
            </option>
          ))}
        </select>
      ))}
      {filtered ? (
        <button
          type="button"
          onClick={() =>
            onChange({ tag: undefined, genre: undefined, series: undefined })
          }
          className="h-9 rounded-lg px-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {t("Clear", "ล้าง")}
        </button>
      ) : null}
      <p role="status" className="text-xs text-muted-foreground">
        {filtered
          ? t(
              `${shown} of ${books.length} books`,
              `${shown} จาก ${books.length} เล่ม`,
            )
          : null}
      </p>
    </div>
  );
}

function Shelf({ items }: { items: CollectionItem[] | null }) {
  const { t } = useSiteSettings();
  return items?.length ? (
    <ul className="grid grid-cols-3 gap-x-3 gap-y-5 min-[480px]:grid-cols-4 sm:grid-cols-5 sm:gap-y-6 md:grid-cols-6 lg:grid-cols-8">
      {items.map((item, index) => (
        <li key={item.key} className="min-w-0">
          <Item item={item} first={index < FIRST_COVERS} />
        </li>
      ))}
    </ul>
  ) : (
    <p className="text-sm text-muted-foreground">
      {items
        ? t("Nothing here yet.", "ยังไม่มีอะไรตรงนี้")
        : t(
            "Couldn't load this right now. Try again in a bit.",
            "โหลดไม่ได้ในตอนนี้ ลองใหม่อีกครั้งภายหลัง",
          )}
    </p>
  );
}

function Item({ item, first }: { item: CollectionItem; first: boolean }) {
  const { t } = useSiteSettings();
  const facts = [
    item.volume && t(`Vol. ${item.volume}`, `เล่ม ${item.volume}`),
    item.price,
    item.quantity > 1 && `×${item.quantity}`,
  ].filter(Boolean);
  const body = (
    <>
      <span className="grid aspect-2/3 place-items-center overflow-hidden rounded-xl border bg-foreground/5">
        {item.image ? (
          // The covers are on whichever bookshop had them, so next/image,
          // which needs every host listed, would break on a new one.
          // /api/cover shrinks and caches them instead.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            srcSet={coverSrcSet(item.image)}
            sizes={COVER_SIZES}
            src={item.image}
            alt=""
            loading={first ? "eager" : "lazy"}
            decoding="async"
            referrerPolicy="no-referrer"
            className="size-full object-cover transition-opacity group-hover:opacity-80"
          />
        ) : (
          <span
            aria-hidden="true"
            className="px-3 text-center text-xs text-muted-foreground"
          >
            {item.title}
          </span>
        )}
      </span>
      <span className="mt-2 line-clamp-2 text-sm font-medium wrap-anywhere">
        {item.title}
      </span>
      {facts.length ? (
        <span className="mt-0.5 block text-xs">{facts.join(" · ")}</span>
      ) : null}
      {item.detail ? (
        <span className="mt-0.5 line-clamp-1 text-xs wrap-anywhere text-muted-foreground">
          {item.detail}
        </span>
      ) : null}
    </>
  );
  return item.href ? (
    <a
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
      className="group block rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {body}
      <span className="sr-only">
        {" "}
        {t("(opens in a new tab)", "(เปิดในแท็บใหม่)")}
      </span>
    </a>
  ) : (
    <div>{body}</div>
  );
}
