"use client";

import { Suspense, useEffect, useRef, type RefObject } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { playSound, preloadSound } from "@/components/sounds/react-bits-sound";
import nib from "@/components/sounds/nib";
import notch from "@/components/sounds/notch";
import swish from "@/components/sounds/swish";
import keycap from "@/components/sounds/keycap";
import enter from "@/components/sounds/enter";
import erase from "@/components/sounds/erase";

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
  if (event.key === "Backspace" || event.key === "Delete") return erase;
  if (event.key === "Enter") return enter;
  return event.key.length === 1 ? keycap : null;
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
      for (const sound of [nib, notch, swish]) preloadSound(sound);
      for (const sound of [keycap, enter, erase])
        preloadSound(sound, TYPING_TUNE);
    };
    const onClick = (event: MouseEvent) => {
      warm();
      playSound(isClickable(event.target) ? notch : nib).catch(quiet);
    };
    const onKey = (event: KeyboardEvent) => {
      warm();
      const sound = isTyping(event.target) && typingSound(event);
      if (sound) playSound(sound, TYPING_TUNE).catch(quiet);
    };
    window.addEventListener("pointerdown", warm, { capture: true });
    window.addEventListener("keydown", onKey, { capture: true });
    window.addEventListener("click", onClick, { capture: true });
    return () => {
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
    if (ready.current) playSound(swish).catch(quiet);
  }, [page, ready]);
  return null;
}
