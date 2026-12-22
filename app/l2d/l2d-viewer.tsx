"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { MODEL_URL, TOGGLES, flip } from "./model";
import { createStage, type Framing, type Stage } from "./stage";

const FRAMINGS: { id: Framing; label: string }[] = [
  { id: "full", label: "Full body" },
  { id: "portrait", label: "Portrait" },
];

type Status = "loading" | "ready" | "missing" | "error";

const MESSAGES: Record<Exclude<Status, "ready">, string> = {
  loading: "Loading model…",
  missing: "No model here yet. Add one with: bun run l2d:import <folder>",
  error: "The model could not be loaded. Reload the page to try again.",
};

/** The Live2D model with controls for its expressions and framing. */
export default function L2dViewer() {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage>(undefined);
  const [status, setStatus] = useState<Status>("loading");
  const [active, setActive] = useState<string[]>([]);
  const [framing, setFraming] = useState<Framing>("full");

  useEffect(() => {
    const abort = new AbortController();
    createStage(host.current!, MODEL_URL, abort.signal).then(
      (created) => {
        if (!created) return;
        if (abort.signal.aborted) return created.destroy();
        stage.current = created;
        setStatus("ready");
      },
      (error: Error) => {
        if (abort.signal.aborted) return;
        if (error.message === "missing-model") return setStatus("missing");
        console.error(error);
        setStatus("error");
      },
    );
    return () => {
      abort.abort();
      stage.current?.destroy();
      stage.current = undefined;
    };
  }, []);

  useEffect(() => stage.current?.setToggles(active), [active, status]);
  useEffect(() => stage.current?.setFraming(framing), [framing, status]);

  return (
    <main className="flex h-dvh flex-col bg-background text-foreground md:flex-row">
      <div className="relative min-h-0 flex-1">
        <div
          ref={host}
          role="img"
          aria-label="Live2D character"
          className={`absolute inset-0 cursor-grab touch-none overflow-hidden transition-opacity duration-500 active:cursor-grabbing motion-reduce:transition-none ${status === "ready" ? "opacity-100" : "opacity-0"}`}
        />
        {status !== "ready" && (
          <p
            role="status"
            className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted-foreground"
          >
            {MESSAGES[status]}
          </p>
        )}
      </div>

      <aside className="flex max-h-[38dvh] shrink-0 flex-col gap-4 overflow-y-auto border-t border-border p-4 md:max-h-none md:w-64 md:border-t-0 md:border-l md:p-6">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            <span className="text-muted-foreground">/yuki/</span>l2d
          </h1>
          <p className="text-xs text-muted-foreground">
            Drag to move, scroll to zoom.
          </p>
        </div>
        <Group title="View">
          {FRAMINGS.map(({ id, label }) => (
            <Choice
              key={id}
              label={label}
              pressed={framing === id}
              disabled={status !== "ready"}
              onClick={() => {
                setFraming(id);
                // Also recentres when this framing is already picked.
                stage.current?.setFraming(id);
              }}
            />
          ))}
        </Group>
        {TOGGLES.map(({ title, items }) => (
          <Group key={title} title={title}>
            {items.map(({ id, label }) => (
              <Choice
                key={id}
                label={label}
                pressed={active.includes(id)}
                disabled={status !== "ready"}
                onClick={() => setActive((current) => flip(current, id))}
              />
            ))}
          </Group>
        ))}
      </aside>
    </main>
  );
}

function Group({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={title}>
      <h2 className="mb-2 text-xs font-medium text-muted-foreground">
        {title}
      </h2>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </section>
  );
}

function Choice({
  label,
  pressed,
  ...props
}: {
  label: string;
  pressed: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant={pressed ? "default" : "outline"}
      aria-pressed={pressed}
      {...props}
    >
      {label}
    </Button>
  );
}
