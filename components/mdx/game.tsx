"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Dialog } from "radix-ui";
import { GamepadIcon, XIcon } from "@curet/icons";
import { useOptionalSiteSettings } from "@/app/components/settings/site-settings-provider";
import { GROW_SPRING as SPRING, originAt } from "@/app/lib/dialog-origin";
import type { GameInfo } from "@/app/lib/games";
import { readWidgetSnapshot, requestWidget } from "@/app/lib/widget-request";
import styles from "./game.module.css";
import { borderStyle, colorsAround } from "./dialog-border";
import borderStyles from "./dialog-border.module.css";

type Text = { en: string; th: string };

/** The /api/game address for the props given, or null with nothing to look up. */
export function gameUrl({
  name,
  steam,
  igdb,
  rawg,
}: {
  name?: string;
  steam?: string | number;
  igdb?: string | number;
  rawg?: string | number;
}) {
  const params = new URLSearchParams();
  if (name?.trim()) params.set("name", name.trim());
  if (steam !== undefined) params.set("steam", String(steam));
  if (igdb !== undefined) params.set("igdb", String(igdb));
  if (rawg !== undefined) params.set("rawg", String(rawg));
  return params.size ? `/api/game?${params}` : null;
}

type State =
  | { status: "loading" }
  | { status: "ready"; game: GameInfo }
  | { status: "missing" };

const isGame = (value: unknown): value is GameInfo =>
  !!value &&
  typeof value === "object" &&
  typeof (value as GameInfo).name === "string" &&
  Array.isArray((value as GameInfo).links);

function useGame(url: string | null): State {
  const [state, setState] = useState<State>({ status: "loading" });
  useEffect(() => {
    if (!url) return;
    let live = true;
    const frame = requestAnimationFrame(() => {
      const saved = readWidgetSnapshot<GameInfo>(url);
      if (isGame(saved)) setState({ status: "ready", game: saved });
      requestWidget<unknown>(url)
        .then((data) => {
          if (live)
            setState(
              isGame(data)
                ? { status: "ready", game: data }
                : { status: "missing" },
            );
        })
        .catch(() => {
          if (live && !isGame(saved)) setState({ status: "missing" });
        });
    });
    return () => {
      live = false;
      cancelAnimationFrame(frame);
    };
  }, [url]);
  return state;
}

/** The game's art, or a controller while it loads (or when there is none). */
function GameIcon({
  src,
  className,
}: {
  src?: string | null;
  className: string;
}) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? (
    // eslint-disable-next-line @next/next/no-img-element -- art from three CDNs, shown small
    <img
      src={src}
      alt=""
      aria-hidden="true"
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  ) : (
    <span className={`${className} ${styles.iconFallback}`} aria-hidden="true">
      <GamepadIcon size="60%" strokeWidth={1.8} />
    </span>
  );
}

/**
 * Markdown `<Game>` tag: a game's icon with its name beside it, opening a
 * dialog with its info from IGDB, RAWG and Steam (see app/lib/games.ts).
 *
 * `<Game name="Celeste" />` searches by name; `steam="504230"`,
 * `igdb="celeste"` or `rawg="celeste"` pick the exact game in that database.
 * Text inside replaces the shown name: `<Game name="Celeste">my fave</Game>`.
 * (`<game>` works too, renamed at compile time like `<color>`.)
 */
export default function Game({
  name,
  steam,
  igdb,
  rawg,
  children,
}: {
  name?: string;
  steam?: string | number;
  igdb?: string | number;
  rawg?: string | number;
  children?: ReactNode;
}) {
  const settings = useOptionalSiteSettings();
  const language = settings?.language ?? "en";
  const t = (text: Text) => (language === "th" ? text.th : text.en);
  const url = gameUrl({ name, steam, igdb, rawg });
  const state = useGame(url);
  const reduced = useReducedMotion();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const [border, setBorder] = useState<string[]>([]);
  if (!url) return null;
  const game = state.status === "ready" ? state.game : null;
  const title = game?.name ?? name ?? "…";
  const toggle = (next: boolean) => {
    setOrigin(originAt(trigger.current));
    // The ring takes the colors of the text that opened it.
    if (next) setBorder(colorsAround(trigger.current));
    setOpen(next);
  };
  const hidden = reduced
    ? { opacity: 0 }
    : { opacity: 0, scale: 0.12, filter: "blur(6px)" };
  const facts: [Text, string][] = game
    ? (
        [
          [
            { en: "Released", th: "วางจำหน่าย" },
            game.released &&
              new Date(`${game.released}T00:00:00Z`).toLocaleDateString(
                language === "th" ? "th-TH" : "en-GB",
                {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                },
              ),
          ],
          [{ en: "Developer", th: "ผู้พัฒนา" }, game.developers.join(", ")],
          [{ en: "Publisher", th: "ผู้จัดจำหน่าย" }, game.publishers.join(", ")],
          [{ en: "Genres", th: "แนวเกม" }, game.genres.join(", ")],
          [{ en: "Platforms", th: "แพลตฟอร์ม" }, game.platforms.join(", ")],
          [
            { en: "Rating", th: "คะแนน" },
            game.rating && `${game.rating.score}/100 (${game.rating.source})`,
          ],
        ] as [Text, string | null][]
      ).filter((fact): fact is [Text, string] => !!fact[1])
    : [];
  return (
    <Dialog.Root open={open} onOpenChange={toggle}>
      <Dialog.Trigger
        ref={trigger}
        className={styles.trigger}
        data-game={game?.name ?? name ?? ""}
        data-game-status={state.status}
        title={t({ en: `About ${title}`, th: `เกี่ยวกับ ${title}` })}
      >
        <GameIcon src={game?.icon} className={styles.icon} />
        <span className={styles.name}>{children ?? title}</span>
      </Dialog.Trigger>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay forceMount asChild>
              <motion.div
                className={styles.overlay}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              />
            </Dialog.Overlay>
            <Dialog.Content forceMount asChild>
              <motion.div
                className={`${styles.content} ${borderStyles.animatedBorder}`}
                style={{ transformOrigin: origin, ...borderStyle(border) }}
                initial={hidden}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={hidden}
                transition={reduced ? { duration: 0.15 } : SPRING}
              >
                {game?.banner && (
                  // eslint-disable-next-line @next/next/no-img-element -- remote store art
                  <img src={game.banner} alt="" className={styles.banner} />
                )}
                <div className={styles.heading}>
                  <GameIcon src={game?.icon} className={styles.headingIcon} />
                  <div className={styles.headingText}>
                    <Dialog.Title className={styles.title}>
                      {title}
                    </Dialog.Title>
                    {game?.developers[0] && (
                      <p className={styles.byline}>
                        {game.developers[0]}
                        {game.released && ` · ${game.released.slice(0, 4)}`}
                      </p>
                    )}
                  </div>
                </div>
                <Dialog.Description className={styles.summary}>
                  {state.status === "loading"
                    ? t({ en: "Loading…", th: "กำลังโหลด…" })
                    : state.status === "missing"
                      ? t({
                          en: "Couldn't find this game's info right now.",
                          th: "ตอนนี้หาข้อมูลของเกมนี้ไม่เจอ",
                        })
                      : (game?.summary ??
                        t({ en: "No description yet.", th: "ยังไม่มีคำอธิบาย" }))}
                </Dialog.Description>
                {facts.length > 0 && (
                  <dl className={styles.facts}>
                    {facts.map(([label, value]) => (
                      <div key={label.en} className={styles.fact}>
                        <dt>{t(label)}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {game && game.links.length > 0 && (
                  <p className={styles.credit}>
                    {t({ en: "Info from ", th: "ข้อมูลจาก " })}
                    {game.links.map((link, index) => (
                      <span key={link.source}>
                        {index > 0 && " · "}
                        <a href={link.url} target="_blank" rel="noreferrer">
                          {link.source}
                        </a>
                      </span>
                    ))}
                    {game.website && (
                      <>
                        {" · "}
                        <a href={game.website} target="_blank" rel="noreferrer">
                          {t({ en: "Website", th: "เว็บไซต์" })}
                        </a>
                      </>
                    )}
                  </p>
                )}
                <Dialog.Close
                  className={styles.close}
                  aria-label={t({ en: "Close", th: "ปิด" })}
                >
                  <XIcon size={16} aria-hidden />
                </Dialog.Close>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
