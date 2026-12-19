"use client";

import {
  Component,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ComponentType,
  type ReactNode,
} from "react";
import * as runtime from "react/jsx-runtime";
import { evaluate } from "@mdx-js/mdx";
import { remarkColorTag } from "../lib/mdx/remark-color-tag";
import { profileMdxComponents } from "../profile/mdx-components";
import { expand, suggest, type Completion, type Suggest } from "./completions";
import SuggestWidget, { caretPoint } from "./suggest-widget";

const DRAFT_KEY = "ryn:mdeditor";

type Compiled = ComponentType<{ components?: Record<string, unknown> }>;

/** Keeps a tag's render error from blanking the page. */
class PreviewBoundary extends Component<
  {
    children: ReactNode;
    resetKey: unknown;
    onError: (message: string) => void;
  },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.onError(error.message);
  }
  componentDidUpdate(previous: { resetKey: unknown }) {
    if (previous.resetKey !== this.props.resetKey && this.state.failed)
      this.setState({ failed: false });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Markdown on the left, rendered on the right, with the site's custom tags
 * (`<color>`, `<lgbtq>`, `<Flag>`, `<Game>`, `<Location>`, `<Time>`).
 * The text is kept in this browser.
 */
export default function MdEditor() {
  const [source, setSource] = useState("");
  const [Content, setContent] = useState<Compiled | null>(null);
  const [error, setError] = useState<string | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  // The open suggestion list (VS Code-style autocomplete), if any.
  const [open, setOpen] = useState<
    (Suggest & { active: number; left: number; top: number }) | null
  >(null);
  // The selection to restore once an accepted suggestion is in the text.
  const pendingSelection = useRef<[number, number] | null>(null);

  useLayoutEffect(() => {
    const selection = pendingSelection.current;
    if (!selection || !area.current) return;
    pendingSelection.current = null;
    area.current.setSelectionRange(...selection);
  }, [source]);

  const refresh = (text: string, caret: number, forced = false) => {
    const node = area.current;
    const found = node && suggest(text, caret, forced);
    if (!node || !found) return setOpen(null);
    const point = caretPoint(node, found.from);
    // Under the line, kept inside the editor.
    const left = Math.max(4, Math.min(point.left, node.clientWidth - 344));
    setOpen({ ...found, active: 0, left, top: point.top + point.height + 2 });
  };

  const accept = (item: Completion) => {
    const node = area.current;
    if (!node || !open) return;
    const caret = node.selectionStart;
    const { text, start, end } = expand(item.insert);
    pendingSelection.current = [open.from + start, open.from + end];
    setSource(source.slice(0, open.from) + text + source.slice(caret));
    setOpen(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const node = event.currentTarget;
    if (event.key === " " && event.ctrlKey) {
      event.preventDefault();
      refresh(node.value, node.selectionStart, true);
      return;
    }
    if (!open) return;
    const count = open.items.length;
    const move = (by: number) => {
      event.preventDefault();
      setOpen({ ...open, active: (open.active + by + count) % count });
    };
    if (event.key === "ArrowDown") move(1);
    else if (event.key === "ArrowUp") move(-1);
    else if (event.key === "PageDown")
      move(Math.min(8, count - 1 - open.active) || 0);
    else if (event.key === "PageUp") move(-Math.min(8, open.active));
    else if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();
      accept(open.items[open.active]);
    } else if (
      event.key === "Escape" ||
      event.key === "ArrowLeft" ||
      event.key === "ArrowRight" ||
      event.key === "Home" ||
      event.key === "End"
    )
      setOpen(null);
  };

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        setSource(localStorage.getItem(DRAFT_KEY) ?? "");
      } catch {}
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Recompile (and keep the text) a moment after typing stops.
  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        if (source) localStorage.setItem(DRAFT_KEY, source);
        else localStorage.removeItem(DRAFT_KEY);
      } catch {}
      try {
        const { default: compiled } = await evaluate(source, {
          ...runtime,
          baseUrl: window.location.href,
          remarkPlugins: [remarkColorTag],
        });
        setContent(() => compiled as Compiled);
        setError(null);
      } catch (cause) {
        // Keep the last preview that worked, and say what's wrong.
        setError(cause instanceof Error ? cause.message : String(cause));
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [source]);

  return (
    <div className="grid h-dvh bg-background text-foreground md:grid-cols-2">
      <div className="relative min-h-[50dvh] overflow-hidden border-b md:min-h-0 md:border-r md:border-b-0">
        <textarea
          ref={area}
          aria-label="Markdown"
          aria-autocomplete="list"
          value={source}
          spellCheck={false}
          autoFocus
          onChange={(event) => {
            setSource(event.target.value);
            refresh(event.target.value, event.target.selectionStart);
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setOpen(null)}
          onClick={() => setOpen(null)}
          onScroll={() => setOpen(null)}
          className="absolute inset-0 h-full w-full resize-none bg-transparent p-6 font-mono text-[13px] leading-relaxed outline-none"
        />
        {open && (
          <SuggestWidget
            items={open.items}
            query={open.query}
            active={open.active}
            position={{ left: open.left, top: open.top }}
            onPick={accept}
            onHover={(active) => setOpen({ ...open, active })}
          />
        )}
      </div>
      <section aria-label="Preview" className="min-h-0 overflow-y-auto p-6">
        {error && (
          <pre className="mb-4 rounded-md border border-red-500/40 bg-red-500/10 p-3 text-xs whitespace-pre-wrap text-red-300">
            {error}
          </pre>
        )}
        <PreviewBoundary resetKey={Content} onError={setError}>
          {Content && (
            <div className="text-sm" data-mdeditor-preview>
              <Content components={profileMdxComponents} />
            </div>
          )}
        </PreviewBoundary>
      </section>
    </div>
  );
}
