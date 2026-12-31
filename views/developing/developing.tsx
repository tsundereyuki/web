"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Stacks from "../../components/home/stacks";
import {
  ContributionGraph,
  GitHubStats,
  Languages,
  SelectedProjects,
} from "../../components/status/github-showcase";
import FitToHeight from "../../components/layout/fit-to-height";
import WidgetPreloads from "../../components/status/widget-preloads";
import {
  readWidgetSnapshot,
  requestWidget,
} from "../../lib/github/widget-request";
import { useSiteSettings } from "../../components/settings/site-settings-provider";
import { normalizeProfile } from "../../lib/github/github";
import ProfileCard from "./profile-card";

type GitHubPayload = {
  profile?: unknown;
  repos: unknown;
  languages?: unknown;
  contributions: unknown;
};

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

  const profile = useMemo(
    () => normalizeProfile(github.profile),
    [github.profile],
  );

  // The GitHub profile and its numbers, with the stack and projects to its
  // right, or below it on phones. It never scrolls: it shrinks to fit instead.
  return (
    <main
      data-wide
      data-no-scroll
      className="mx-auto flex h-full w-[min(69rem,calc(100%-32px))] flex-col"
      aria-label={t("Developing", "งานพัฒนา")}
    >
      <WidgetPreloads />
      <h1 className="sr-only">{t("Developing", "งานพัฒนา")}</h1>
      <FitToHeight
        className="flex min-h-0 w-full flex-1 flex-col justify-center"
        contentClassName="grid grid-cols-1 md:grid-cols-2 md:items-start md:gap-6"
      >
        <div className="min-w-0">
          <div className="grid grid-cols-1 gap-2.5">
            <ProfileCard profile={profile} />
            <GitHubStats
              profile={profile}
              repos={github.repos}
              contributions={github.contributions}
            />
          </div>
          <ContributionGraph
            contributions={github.contributions}
            loading={githubLoading}
          />
          <Languages languages={github.languages} />
        </div>
        {/* Its first title lines up with the top of the profile. */}
        <div className="min-w-0 md:[&>section:first-child>div:first-child]:pt-0">
          <Stacks />
          <SelectedProjects repos={github.repos} loading={githubLoading} />
        </div>
      </FitToHeight>
    </main>
  );
}
