"use client";

import { useEffect, useRef } from "react";
import { fuzzy, type Completion, type Kind } from "./completions";

/** VS Code's suggestion icons: a letter in its kind's color. */
const ICONS: Record<Kind, { letter: string; color: string }> = {
  tag: { letter: "<>", color: "#4fc1ff" },
  attribute: { letter: "=", color: "#9cdcfe" },
  value: { letter: "v", color: "#b180d7" },
  snippet: { letter: "{}", color: "#d7ba7d" },
  word: { letter: "ab", color: "#c5c5c5" },
};

/** Pixel position of `index` in a textarea, from a hidden copy of its text. */
export function caretPoint(area: HTMLTextAreaElement, index: number) {
  const style = getComputedStyle(area);
  const mirror = document.createElement("div");
  for (const name of [
    "boxSizing",
    "width",
    "paddingTop",
    "paddingRight",
    "paddingBottom",
    "paddingLeft",
    "borderTopWidth",
    "borderRightWidth",
    "borderBottomWidth",
    "borderLeftWidth",
    "fontFamily",
    "fontSize",
    "fontWeight",
    "lineHeight",
    "letterSpacing",
    "tabSize",
    "textIndent",
    "wordSpacing",
  ] as const)
    mirror.style[name] = style[name];
  Object.assign(mirror.style, {
    position: "absolute",
    visibility: "hidden",
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
    top: "0",
    left: "-9999px",
  });
  mirror.textContent = area.value.slice(0, index);
  const marker = document.createElement("span");
  marker.textContent = "​";
  mirror.append(marker);
  document.body.append(mirror);
  const point = {
    left: marker.offsetLeft - area.scrollLeft,
    top: marker.offsetTop - area.scrollTop,
    height: parseFloat(style.lineHeight) || 20,
  };
  mirror.remove();
  return point;
}

function Label({ label, query }: { label: string; query: string }) {
  const hits = new Set(fuzzy(label, query.replace(/^</, ""))?.hits ?? []);
  return (
    <span className="truncate">
      {[...label].map((char, i) =>
        hits.has(i) ? (
          <b key={i} className="font-semibold text-[#2aaaff]">
            {char}
          </b>
        ) : (
          char
        ),
      )}
    </span>
  );
}

/** The suggestion list under the caret, styled like VS Code's. */
export default function SuggestWidget({
  items,
  query,
  active,
  position,
  onPick,
  onHover,
}: {
  items: Completion[];
  query: string;
  active: number;
  position: { left: number; top: number };
  onPick: (item: Completion) => void;
  onHover: (index: number) => void;
}) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <ul
      ref={list}
      role="listbox"
      aria-label="Suggestions"
      style={position}
      className="absolute z-20 normal-case max-h-[216px] w-[340px] max-w-[calc(100%-16px)] overflow-y-auto rounded-[3px] border border-[#454545] bg-[#252526b3] py-0 backdrop-blur-md font-mono text-[12.5px] leading-6 text-[#cccccc] shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
    >
      {items.map((item, i) => {
        const icon = ICONS[item.kind];
        return (
          <li
            key={`${item.kind}:${item.label}`}
            role="option"
            aria-selected={i === active}
            onMouseDown={(event) => {
              // Keep the textarea focused.
              event.preventDefault();
              onPick(item);
            }}
            onMouseMove={() => onHover(i)}
            className={`flex cursor-pointer items-center gap-1.5 px-1.5 ${
              i === active
                ? "bg-[#04395e] text-white outline outline-1 -outline-offset-1 outline-[#007fd4]"
                : "hover:bg-white/10"
            }`}
          >
            <span
              aria-hidden
              className="w-4 shrink-0 text-center text-[10px] font-bold"
              style={{ color: icon.color }}
            >
              {icon.letter}
            </span>
            <Label label={item.label} query={query} />
            {item.detail && (
              <span className="ml-auto truncate pl-3 text-[11.5px] text-[#9d9d9d]">
                {item.detail}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
