"use client";

import { Suspense, useEffect, useRef, type RefObject } from "react";
import { usePathname, useSearchParams } from "next/navigation";

type SoundBank = typeof import("./sound-bank");
type SoundName = "nib" | "notch" | "swish" | "keycap" | "enter" | "erase";

let bank: SoundBank | null = null;
let loading: Promise<SoundBank> | null = null;

/**
 * The sound engine and its samples (~140 KB) load apart from the page, when
 * the browser is idle or on the first press, so they never hold up first paint.
 */
function loadBank() {
  loading ??= import("./sound-bank").then(
    (loaded) => (bank = loaded),
    (error) => {
      loading = null;
      throw error;
    },
  );
  return loading;
}

/** Sounds still loading after this long are dropped, so none land late. */
const LATE_MS = 300;

function play(name: SoundName, tune?: { pitch: number }) {
  const start = performance.now();
  const go = (loaded: SoundBank) => {
    if (performance.now() - start > LATE_MS) return;
    loaded.playSound(loaded[name], tune).catch(quiet);
  };
  if (bank) go(bank);
  else loadBank().then(go, quiet);
}

type NetworkInformation = { saveData?: boolean; effectiveType?: string };

/** Data Saver or a 2G/3G-class link: wait for the first press instead. */
function onSlowConnection() {
  const connection = (
    navigator as Navigator & { connection?: NetworkInformation }
  ).connection;
  return Boolean(
    connection?.saveData ||
    (connection?.effectiveType &&
      /(?:^|-)(?:2g|3g)$/.test(connection.effectiveType)),
  );
}

/** Things that do something when clicked. */
const CLICKABLE = [
  "a[href]",
  "button",
  "summary",
  "label",
  "select",
  "input:not([type=hidden])",
  "textarea",
  "[role=button]",
  "[role=link]",
  "[role=tab]",
  "[role=menuitem]",
  "[role=menuitemradio]",
  "[role=menuitemcheckbox]",
  "[role=option]",
  "[role=switch]",
  "[role=checkbox]",
  "[role=radio]",
  "[role=slider]",
].join(",");

function isClickable(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  if (target.closest(CLICKABLE)) return true;
  // Anything else styled as clickable, such as a card with its own handler.
  return getComputedStyle(target).cursor === "pointer";
}

const quiet = () => undefined;

/** Typing sounds play 5 semitones higher than React Bits ships them. */
const TYPING_TUNE = { pitch: 5 };

/** Somewhere text is typed: a text box, a text area or editable content. */
function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target instanceof HTMLTextAreaElement)
    return true;
  return (
    target instanceof HTMLInputElement &&
    /^(text|search|email|url|tel|password|number)$/.test(target.type)
  );
}

/** The typing sound for a key: Erase, Enter, Keycap, or none (Shift, arrows…). */
function typingSound(event: KeyboardEvent): SoundName | null {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey)
    return null;
  if (event.key === "Backspace" || event.key === "Delete") return "erase";
  if (event.key === "Enter") return "enter";
  return event.key.length === 1 ? "keycap" : null;
}

/**
 * The site's sound effects, from React Bits' Sound Lab (components/sounds):
 * Notch for clicking something clickable, Nib for a click anywhere else, and
 * Swish when the page changes, and Keycap, Enter and Erase when typing. Sounds are made with Web Audio when first
 * needed; browsers only allow that after the first click or key press.
 */
export default function SoundEffects() {
  const ready = useRef(false);

  useEffect(() => {
    // Render the sounds ahead on the first press, before its click lands.
    const warm = () => {
      if (ready.current) return;
      ready.current = true;
      loadBank().then((loaded) => {
        for (const sound of [loaded.nib, loaded.notch, loaded.swish])
          loaded.preloadSound(sound);
        for (const sound of [loaded.keycap, loaded.enter, loaded.erase])
          loaded.preloadSound(sound, TYPING_TUNE);
      }, quiet);
    };
    const onClick = (event: MouseEvent) => {
      warm();
      play(isClickable(event.target) ? "notch" : "nib");
    };
    const onKey = (event: KeyboardEvent) => {
      warm();
      const sound = isTyping(event.target) && typingSound(event);
      if (sound) play(sound, TYPING_TUNE);
    };
    // Fetch the bank once the page is idle, so the first click already has
    // its sound; on slow links the first press fetches it instead.
    let idle: ReturnType<typeof setTimeout> | number | undefined;
    if (!onSlowConnection()) {
      const prefetch = () => void loadBank().catch(quiet);
      idle =
        "requestIdleCallback" in window
          ? window.requestIdleCallback(prefetch, { timeout: 5000 })
          : setTimeout(prefetch, 3000);
    }
    window.addEventListener("pointerdown", warm, { capture: true });
    window.addEventListener("keydown", onKey, { capture: true });
    window.addEventListener("click", onClick, { capture: true });
    return () => {
      if (idle !== undefined) {
        if ("cancelIdleCallback" in window)
          window.cancelIdleCallback(idle as number);
        else clearTimeout(idle);
      }
      window.removeEventListener("pointerdown", warm, { capture: true });
      window.removeEventListener("keydown", onKey, { capture: true });
      window.removeEventListener("click", onClick, { capture: true });
    };
  }, []);

  // Reading the query needs a Suspense boundary, so static pages still render.
  return (
    <Suspense fallback={null}>
      <PageChangeSound ready={ready} />
    </Suspense>
  );
}

/**
 * Swish when the page changes: a new path, or a new query, as the portfolio's
 * pages are /?tab=profile, /?tab=dev and /?tab=more&page=… (a #hash change doesn't count).
 */
function PageChangeSound({ ready }: { ready: RefObject<boolean> }) {
  const page = `${usePathname()}?${useSearchParams().toString()}`;
  const last = useRef(page);
  useEffect(() => {
    if (page === last.current) return;
    last.current = page;
    // No sound before the visitor has interacted (browsers would block it).
    if (ready.current) play("swish");
  }, [page, ready]);
  return null;
}
