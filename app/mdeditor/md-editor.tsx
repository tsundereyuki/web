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
import { remarkColorTag } from "../../lib/mdx/remark-color-tag";
import { profileMdxComponents } from "../../views/profile/mdx-components";
import { motion, useReducedMotion } from "motion/react";
import ring from "@/components/mdx/dialog-border.module.css";
import { borderStyle } from "@/components/mdx/dialog-border";
import {
  TAGS,
  expand,
  suggest,
  type Completion,
  type Suggest,
} from "./completions";
import SuggestWidget, { caretPoint } from "./suggest-widget";

const DRAFT_KEY = "ryn:mdeditor";

/** The MDX compiler, by far the page's largest part, loads after the editor. */
const loadCompiler = () => import("@mdx-js/mdx");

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
 * (`<color>`, `<lgbtq>`, `<dere>`, `<Flag>`, `<Game>`, `<Location>`, `<Time>`).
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

  /** A toolbar tag, put in at the caret (replacing any selection). */
  const insertTag = (item: Completion) => {
    const node = area.current;
    if (!node) return;
    const from = node.selectionStart;
    const to = node.selectionEnd;
    const { text, start, end } = expand(item.insert);
    pendingSelection.current = [from + start, from + end];
    setSource(source.slice(0, from) + text + source.slice(to));
    setOpen(null);
    node.focus();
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

  // Set once the saved draft is in, so the empty first render can't erase it
  // (the frame never comes while the tab is in the background).
  const loaded = useRef(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        setSource(localStorage.getItem(DRAFT_KEY) ?? "");
      } catch {}
      loaded.current = true;
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Keep the text a moment after typing stops.
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        if (!loaded.current) return;
        if (source) localStorage.setItem(DRAFT_KEY, source);
        else localStorage.removeItem(DRAFT_KEY);
      } catch {}
    }, 250);
    return () => clearTimeout(timer);
  }, [source]);

  // Recompile on every change; a slower, older compile never overwrites a
  // newer one.
  useEffect(() => {
    let current = true;
    loadCompiler()
      .then(({ evaluate }) =>
        evaluate(source, {
          ...runtime,
          baseUrl: window.location.href,
          remarkPlugins: [remarkColorTag],
        }),
      )
      .then(
        ({ default: compiled }) => {
          if (!current) return;
          setContent(() => compiled as Compiled);
          setError(null);
        },
        (cause) => {
          // Keep the last preview that worked, and say what's wrong.
          if (current)
            setError(cause instanceof Error ? cause.message : String(cause));
        },
      );
    return () => {
      current = false;
    };
  }, [source]);

  const reduced = useReducedMotion();
  const rise = (delay: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: {
            type: "spring" as const,
            stiffness: 260,
            damping: 26,
            delay,
          },
        };
  const words = source.trim() ? source.trim().split(/\s+/).length : 0;

  return (
    <div className="flex min-h-dvh flex-col gap-4 bg-background p-4 [--glass-strong:rgb(255_255_255/7%)] [--glass:rgb(255_255_255/7%)] text-foreground md:h-dvh md:p-6">
      <motion.header
        {...rise(0)}
        className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2"
      >
        <div>
          <h1 className="text-lg font-semibold tracking-tight md:text-xl">
            <span className="text-muted-foreground">/yuki/</span>mdeditor
          </h1>
          <p className="text-xs text-muted-foreground md:text-sm">
            Markdown with the site&apos;s own tags, previewed live. Saved in
            this browser.
          </p>
        </div>
        <p
          aria-live="polite"
          className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground"
        >
          <span
            aria-hidden
            className={`size-1.5 rounded-full ${error ? "bg-red-400" : "bg-emerald-400"}`}
          />
          {error ? "error" : "rendered"} · {words}{" "}
          {words === 1 ? "word" : "words"}
        </p>
      </motion.header>

      <motion.nav
        {...rise(0.05)}
        aria-label="Insert a tag"
        className="-mx-4 -my-1 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0"
      >
        {TAGS.map((tag) => (
          <motion.button
            key={tag.label}
            type="button"
            title={tag.detail}
            whileHover={reduced ? undefined : { y: -2 }}
            whileTap={reduced ? undefined : { scale: 0.94 }}
            transition={{ type: "spring", stiffness: 500, damping: 28 }}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => insertTag(tag)}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 glass px-3 py-1.5 font-mono text-xs text-popover-foreground transition-colors hover:border-white/25"
          >
            <span className="text-muted-foreground">&lt;</span>
            {tag.label}
            <span className="text-muted-foreground">&gt;</span>
            <span className="hidden font-sans text-[11px] text-muted-foreground sm:inline">
              {tag.detail}
            </span>
          </motion.button>
        ))}
        <span className="hidden shrink-0 self-center pl-1 text-[11px] text-muted-foreground md:inline">
          or type <kbd className="font-mono">&lt;</kbd>, Ctrl+Space for hints
        </span>
      </motion.nav>

      <div className="grid flex-1 gap-4 md:min-h-0 md:grid-cols-2">
        <motion.div
          {...rise(0.1)}
          className={`${ring.animatedBorder} relative flex h-[55dvh] flex-col overflow-hidden rounded-2xl md:h-auto md:min-h-0`}
          style={borderStyle([])}
        >
          <PaneTitle>Markdown</PaneTitle>
          <div className="relative flex-1">
            <textarea
              ref={area}
              aria-label="Markdown"
              aria-autocomplete="list"
              value={source}
              spellCheck={false}
              autoFocus
              placeholder={
                "# Hello\n\nI like <color pink>pink</color>. Type < for tags."
              }
              onChange={(event) => {
                setSource(event.target.value);
                refresh(event.target.value, event.target.selectionStart);
              }}
              onKeyDown={onKeyDown}
              onBlur={() => setOpen(null)}
              onClick={() => setOpen(null)}
              onScroll={() => setOpen(null)}
              className="absolute inset-0 h-full w-full resize-none bg-transparent px-5 py-4 font-mono text-[13px] leading-relaxed outline-none placeholder:text-muted-foreground/50"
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
        </motion.div>

        <motion.section
          {...rise(0.15)}
          aria-label="Preview"
          className="flex min-h-[40dvh] flex-col overflow-hidden rounded-2xl border border-white/10 glass md:min-h-0"
        >
          <PaneTitle>Preview</PaneTitle>
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {error && (
              <pre className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs whitespace-pre-wrap text-red-300">
                {error}
              </pre>
            )}
            {!source.trim() && (
              <p className="text-sm text-muted-foreground">
                The rendered page shows up here.
              </p>
            )}
            <PreviewBoundary resetKey={Content} onError={setError}>
              {Content && (
                <div className="text-sm" data-mdeditor-preview>
                  <Content components={profileMdxComponents} />
                </div>
              )}
            </PreviewBoundary>
          </div>
        </motion.section>
      </div>
    </div>
  );
}

function PaneTitle({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 border-b border-white/10 px-5 py-2.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
      {children}
    </div>
  );
}
