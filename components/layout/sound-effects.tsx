"use client";

import { Suspense, useEffect, useRef, type RefObject } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { onSlowConnection, whenIdle } from "../../lib/network";

/** Loads a module once, on the first call; a failed load is tried again. */
function once<T>(load: () => Promise<T>) {
  let loading: Promise<T> | undefined;
  return () =>
    (loading ??= load().catch((error) => {
      loading = undefined;
      throw error;
    }));
}

// The sounds load apart from the page: the engine and the click sounds when
// the browser is idle or on the first press, and the typing sounds (~140 KB of
// samples) once a text field is in use.
const loadBank = once(() => import("./sound-bank"));
const loadTyping = once(() => import("./typing-sounds"));

/** Sounds still loading after this long are dropped, so none land late. */
const LATE_MS = 300;

async function play(
  sound: "nib" | "notch" | "swish" | "keycap" | "enter" | "erase",
) {
  const start = performance.now();
  try {
    if (sound === "nib" || sound === "notch" || sound === "swish") {
      const bank = await loadBank();
      if (performance.now() - start > LATE_MS) return;
      await bank.playSound(bank[sound]);
    } else {
      const [bank, typing] = await Promise.all([loadBank(), loadTyping()]);
      if (performance.now() - start > LATE_MS) return;
      await bank.playSound(typing[sound], TYPING_TUNE);
    }
  } catch {
    // A sound that can't load or play is no loss.
  }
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
function typingSound(event: KeyboardEvent) {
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
      loadBank().then((bank) => {
        for (const sound of [bank.nib, bank.notch, bank.swish])
          bank.preloadSound(sound);
      }, quiet);
    };
    let typingReady = false;
    const warmTyping = (target: EventTarget | null) => {
      if (typingReady || !isTyping(target)) return;
      typingReady = true;
      Promise.all([loadBank(), loadTyping()]).then(([bank, typing]) => {
        for (const sound of [typing.keycap, typing.enter, typing.erase])
          bank.preloadSound(sound, TYPING_TUNE);
      }, quiet);
    };
    const onClick = (event: MouseEvent) => {
      warm();
      void play(isClickable(event.target) ? "notch" : "nib");
    };
    const onKey = (event: KeyboardEvent) => {
      warm();
      warmTyping(event.target);
      const sound = isTyping(event.target) && typingSound(event);
      if (sound) void play(sound);
    };
    const onFocus = (event: FocusEvent) => warmTyping(event.target);
    // A field may already have the focus (autoFocus).
    warmTyping(document.activeElement);
    // Fetch the click sounds once the page is idle, so the first click already
    // has its sound; on slow links the first press fetches them instead.
    const cancel = onSlowConnection()
      ? quiet
      : whenIdle(() => loadBank().catch(quiet));
    window.addEventListener("pointerdown", warm, { capture: true });
    window.addEventListener("focusin", onFocus);
    window.addEventListener("keydown", onKey, { capture: true });
    window.addEventListener("click", onClick, { capture: true });
    return () => {
      cancel();
      window.removeEventListener("pointerdown", warm, { capture: true });
      window.removeEventListener("focusin", onFocus);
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
    if (ready.current) void play("swish");
  }, [page, ready]);
  return null;
}
