# yuki.in.th

Yuki's personal site: a short bio, a live Discord profile with what Yuki is doing right now, the Spotify track playing with synced lyrics, GitHub projects, docs, and a browser start page. Built with Next.js 16, React 19, TypeScript and Tailwind CSS 4.

[Website](https://yuki.in.th) · [Docs](https://yuki.in.th/docs) · [New tab](https://yuki.in.th/newtab) · [Credits](https://yuki.in.th/docs/credits) · [API](https://github.com/tsundereyuki/api)

## Pages

| Route                      | What it shows                                                                                        |
| -------------------------- | ---------------------------------------------------------------------------------------------------- |
| `/`                        | The bio, the live Discord profile and activities, and the Spotify track playing, with synced lyrics. |
| `/?tab=dev`                | Selected repositories, this year's GitHub contribution calendar, and the tools Yuki works with.      |
| `/?tab=more`               | Links to the pages below and the docs. Each opens with `&page=`.                                     |
| `/?tab=more&page=ask`      | Anonymous questions, sent to Discord.                                                                |
| `/?tab=more&page=newyear`  | A Bangkok-time New Year countdown with fireworks. On More from December 1 to January 1.              |
| `/?tab=more&page=birthday` | A Bangkok-time countdown, and anonymous birthday wishes during the birthday window.                  |
| `/?tab=more&page=socials`  | Where to find Yuki online.                                                                           |
| `/docs`                    | These docs (Fumadocs), with search and the API reference.                                            |
| `/newtab`                  | A browser start page: clock, search, shortcuts and an interactive grid background.                   |
| `/redirect`                | Named destinations, or any HTTP(S) URL with `?url=`. `/r/…` is a short form.                         |

Old paths still work: `/dev` and `/developing` go to the Developing tab; `/more`, `/ask`, `/birthday`, `/socials` and `/newyear` (or `/ny`) go to More; `/nt` goes to `/newtab`; `/sitemap` and `/sm.xml` go to `/sitemap.xml`.

English is the default. Pick Thai with the language button in the navbar, or add `#th` (or `#lang=th`) to a link. `/th/blog` and `/th/blog/<slug>` open the blog in Thai; posts without a translation in the CMS stay in their own language.

Add `next=true` to the New Year page (`/ny?next=true`) to skip the January 1 celebration and count to the following year straight away.

When a Project SEKAI song plays on Spotify, its music video plays behind the page, served by the API.

## Development

Use Bun 1.4.4, as pinned in [package.json](package.json).

```bash
bun install --frozen-lockfile
bun run dev
```

Open [localhost:3000](http://localhost:3000). To reach it from another device:

```bash
bun run dev --hostname 0.0.0.0 --port 3001
```

Add that address to `allowedDevOrigins` in [next.config.ts](next.config.ts). `dev` and `build` regenerate the profile picture list from `public/pfp/` first.

Read [AGENTS.md](AGENTS.md) before changing code: this Next.js version differs from older ones, and its guides are in `node_modules/next/dist/docs/`.

```bash
bun run lint
bunx tsc --noEmit
bun test
bun run format:check
bun run build
```

`bun run format` applies Prettier.

## Project layout

| Folder        | What goes there                                              |
| ------------- | ------------------------------------------------------------ |
| `app/`        | Routes, API handlers, global CSS and fonts                   |
| `views/`      | The tabs of `/` (home, profile, developing, more)            |
| `components/` | Shared React components                                      |
| `hooks/`      | Shared React hooks                                           |
| `lib/`        | Logic without UI, grouped by topic (`lyrics/`, `status/`, …) |
| `config/`     | Site configuration                                           |
| `generated/`  | Files written by `scripts/`; don't edit by hand              |
| `content/`    | Docs, page text and name lists                               |

## Environment

All variables are optional. Set them in `.env.local` or on the host, and restart after a change. Keep secrets out of client code and Git.

| Variable                               | Purpose                                                                                              |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_ORIGIN`               | Where the API lives (default `https://api.yktn.moe`). Read at build time.                            |
| `NEXT_PUBLIC_L2D_MODEL_URL`            | The `/l2d` model's `.model3.json`, on a host that allows this site through CORS. Read at build time. |
| `GITHUB_TOKEN`                         | A read-only token, for higher GitHub API limits.                                                     |
| `ASK_DISCORD_WEBHOOK_URL`              | The webhook anonymous questions are sent to.                                                         |
| `BIRTHDAY_DISCORD_WEBHOOK_URL`         | The webhook birthday wishes are sent to.                                                             |
| `IGDB_CLIENT_ID`, `IGDB_CLIENT_SECRET` | A Twitch app (dev.twitch.tv), adding IGDB to the `<Game>` tag.                                       |
| `RAWG_API_KEY`                         | A RAWG key (rawg.io/apidocs), adding RAWG to the `<Game>` tag.                                       |

Set your own webhooks when deploying a copy: the built-in defaults are only Base64-encoded, not encrypted.

## Where the live data comes from

- **Discord profile and activities:** the [API](https://github.com/tsundereyuki/api). The profile is fetched on the server and kept for a day (`lib/status/discord-profile.ts`); the browser then follows `wss://api.yktn.moe/ws/discord` for status and activity changes (`lib/status/status-stream.ts`).
- **Spotify:** `wss://api.yktn.moe/ws/spotify`.
- **Lyrics:** `GET /v3/lyrics` on the API, proxied by `app/api/lyrics/route.ts` (the API sends no CORS headers). Lyrics are shown only when they're for the song on the card.
- **Background videos:** `GET /v3/background` on the API.
- **GitHub:** repositories from the GitHub API, and the contribution calendar from [github-contributions-api](https://github.com/grubersjoe/github-contributions-api), in `app/api/status/github/`. Only public contributions count, plus private ones when "Include private contributions on my profile" is on in GitHub.

## Docs

Docs pages are MDX files in `content/docs`; each folder's `meta.json` sets the sidebar order. The site's canonical origin is `https://yuki.in.th` (`SITE_URL` in `lib/og/resolver.ts`).

## Deploy

The site needs a Next.js server: API routes and server rendering don't work as a static export.

```bash
bun install --frozen-lockfile
bun run build
bun run start
```

## Credits

The site stands on a lot of other people's work. The full list, with licenses, is in the credits button under the frame and on the [Credits page](https://yuki.in.th/docs/credits) ([source](content/docs/credits.mdx)). In short:

- **Framework:** [Next.js](https://nextjs.org), [React](https://react.dev), [TypeScript](https://www.typescriptlang.org), [Tailwind CSS](https://tailwindcss.com), [Bun](https://bun.sh).
- **Interface:** [shadcn/ui](https://ui.shadcn.com), [Radix UI](https://www.radix-ui.com), [Animate UI](https://animate-ui.com), [Motion](https://motion.dev), [React Bits](https://reactbits.dev) (ShapeGrid), [Curet Icons](https://ui.cur.et), and brand logos from [LogoForge](https://logoforge.terravidhal.me).
- **Docs:** [Fumadocs](https://fumadocs.dev), with Turndown and domino for the Markdown versions of pages.
- **Fonts:** Geist, Poppins, Prompt, M PLUS Rounded 1c, LINE Seed Sans KR, and Noto Sans JP, SC, TC and KR, all under the SIL Open Font License.
- **Data:** Discord, Spotify, GitHub, github-contributions-api, the lyrics providers the API uses (LRCLIB, lrc.red, Spicy Lyrics, Musixmatch), and pronouns.page for the flag explanations.
- **Music videos and character art:** Project SEKAI COLORFUL STAGE! feat. Hatsune Miku (© SEGA / © Colorful Palette Inc. / © Crypton Future Media, INC. www.piapro.net All rights reserved.), and Algorhythm Project, Lumina Project and FromILLUSION for their music videos. They belong to their owners and are shown here as a fan.

Brand names and logos belong to their owners.
