# Page text

One folder per page, named after it, with one MDX file per language:

```
content/pages/<page>/en.mdx
content/pages/<page>/th.mdx
```

- `home/`: the bio on the home page.
- `blog/`: the intro under the Blog heading.
- `collections/`: the intro under the Collections heading.

The same MDX tags as the docs work here (`<color>`, `<Flag>`, `<Location>`, `<Time>`, `<names>`, `<page>`, …).
`<names />` lists names from `content/names/index.ts`; add more lists there and pick one with `<names list="id" />`.
Show a page's text with `<LocalizedMdx en={En} th={Th} />` (app/components/settings/localized-mdx.tsx).
