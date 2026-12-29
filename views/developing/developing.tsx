"use client";

import { useCallback, useEffect, useState } from "react";
import Stacks from "../../components/home/stacks";
import {
  ContributionGraph,
  SelectedProjects,
} from "../../components/status/github-showcase";
import WidgetPreloads from "../../components/status/widget-preloads";
import FitToHeight from "../../components/layout/fit-to-height";
import {
  readWidgetSnapshot,
  requestWidget,
} from "../../lib/github/widget-request";
import { useSiteSettings } from "../../components/settings/site-settings-provider";

type GitHubPayload = { repos: unknown; contributions: unknown };

export default function Developing() {
  const { t } = useSiteSettings();
  const [github, setGitHub] = useState<GitHubPayload>({
    repos: [],
    contributions: null,
  });
  const [githubLoading, setGitHubLoading] = useState(true);
  const loadGitHub = useCallback(async () => {
    try {
      const next = await requestWidget<GitHubPayload>("/api/status/github");
      setGitHub(next);
    } catch {
      // The showcase falls back to its empty state when GitHub is unavailable.
    } finally {
      setGitHubLoading(false);
    }
  }, []);

  useEffect(() => {
    let interval: number | undefined;
    const refresh = () => {
      window.clearInterval(interval);
      if (document.hidden) return;
      void loadGitHub();
      interval = window.setInterval(loadGitHub, 300_000);
    };
    document.addEventListener("visibilitychange", refresh);
    const frame = window.requestAnimationFrame(() => {
      const cached = readWidgetSnapshot<GitHubPayload>("/api/status/github");
      if (cached) {
        setGitHub(cached);
        setGitHubLoading(false);
      }
      refresh();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [loadGitHub]);

  return (
    <main
      className="mx-auto flex h-full w-[min(1100px,calc(100%-40px))] flex-col"
      aria-label={t("Developing", "งานพัฒนา")}
      data-no-scroll
    >
      {/*
        The page doesn't scroll: everything shrinks to fit the viewport instead,
        centred in the frame like the other pages.
      */}
      <FitToHeight
        className="flex min-h-0 w-full flex-1 flex-col justify-center"
        contentClassName="w-full"
      >
        <header
          className="vt-text mb-6 max-w-xl"
          style={{ viewTransitionName: "page-header" }}
        >
          <h1 className="text-3xl font-medium tracking-tight">
            {t("Developing", "งานพัฒนา")}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {t(
              "Discord bots, websites, and the tools I use to bring ideas to life.",
              "บอท Discord เว็บไซต์ และเครื่องมือที่เราใช้สร้างไอเดียให้เป็นจริง",
            )}
          </p>
        </header>
        <WidgetPreloads />
        {/*
          Two columns on desktop: a compact contribution graph with the stack
          under it, and the projects beside them. The graph's squares follow its
          width, so half the page keeps it from towering over everything.
          grid-cols-1 keeps the phone column at the page's width: long project
          descriptions are cut short instead of pushing the cards off screen.
        */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:items-start">
          <div className="grid min-w-0 grid-cols-1 gap-6">
            <ContributionGraph
              contributions={github.contributions}
              loading={githubLoading}
            />
            <Stacks />
          </div>
          <SelectedProjects repos={github.repos} loading={githubLoading} />
        </div>
      </FitToHeight>
    </main>
  );
}
