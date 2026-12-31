"use client";

import { useMemo } from "react";
import { FolderIcon, StarIcon } from "@curet/icons";
import { PythonLogo } from "@/components/logos/python";
import { TypescriptLogo } from "@/components/logos/typescript";
import {
  activityCells,
  countStars,
  languageShares,
  normalizeRepos,
  type normalizeProfile,
} from "@/lib/github/github";
import Group, { glassCard } from "../../views/developing/group";
import styles from "../../views/developing/developing.module.css";
import { useSiteSettings } from "../settings/site-settings-provider";

/** About six months. */
const WEEKS = 26;

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572a5",
  CSS: "#8a63c9",
  SCSS: "#c6538c",
  HTML: "#e34c26",
  Shell: "#89e051",
  MDX: "#fcb32c",
  Astro: "#ff5a03",
  Go: "#00add8",
  Rust: "#dea584",
  Dockerfile: "#5b7f95",
};
const colorOf = (language: string) => LANGUAGE_COLORS[language] ?? "#8b8b8b";
const LANGUAGE_LOGOS: Record<string, typeof TypescriptLogo> = {
  TypeScript: TypescriptLogo,
  Python: PythonLogo,
};

function LanguageIcon({ language, size }: { language: string; size: number }) {
  const Logo = LANGUAGE_LOGOS[language];
  if (Logo)
    return (
      <Logo
        variant="color"
        title=""
        width={size}
        height={size}
        className="rounded-[3px]"
        aria-hidden="true"
      />
    );
  return (
    <span
      className="size-2 rounded-full"
      style={{ background: colorOf(language) }}
      aria-hidden="true"
    />
  );
}

export function GitHubStats({
  profile,
  repos,
  contributions,
}: {
  profile: ReturnType<typeof normalizeProfile>;
  repos: unknown;
  contributions: unknown;
}) {
  const { language, t } = useSiteSettings();
  const year = useMemo(
    () =>
      Array.isArray(contributions)
        ? activityCells(contributions, 53).reduce(
            (sum, day) => sum + day.count,
            0,
          )
        : null,
    [contributions],
  );
  const stats: [string, number | null][] = [
    [t("Repos", "รีโพ"), profile && profile.repos],
    [t("Stars", "ดาว"), profile && countStars(repos)],
    [t("Followers", "ผู้ติดตาม"), profile && profile.followers],
    [t("Past year", "ปีที่ผ่านมา"), year],
  ];
  return (
    <dl
      className={`${glassCard} grid grid-cols-4 divide-x divide-foreground/10 py-2 text-center`}
    >
      {stats.map(([name, value]) => (
        <div key={name} className="min-w-0 px-1">
          <dt className="truncate text-2xs text-muted-foreground">{name}</dt>
          <dd className="text-base leading-snug font-semibold tabular-nums">
            {value === null
              ? "–"
              : value.toLocaleString(language === "th" ? "th-TH" : "en")}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ContributionGraph({
  contributions,
  loading,
}: {
  contributions: unknown;
  loading: boolean;
}) {
  const { language, t } = useSiteSettings();
  const cells = useMemo(
    () => activityCells(contributions, WEEKS),
    [contributions],
  );
  const available = Array.isArray(contributions);
  const total = cells
    .reduce((sum, cell) => sum + cell.count, 0)
    .toLocaleString();
  const dates = new Intl.DateTimeFormat(language === "th" ? "th-TH" : "en", {
    dateStyle: "medium",
    timeZone: "UTC",
  });

  return (
    <Group
      title={t("Contributions", "การมีส่วนร่วม")}
      busy={loading}
      note={
        loading
          ? t("Loading…", "กำลังโหลด…")
          : available
            ? t(`${total} in the last 6 months`, `${total} ครั้งใน 6 เดือนที่ผ่านมา`)
            : t("Unavailable", "ไม่สามารถโหลดได้")
      }
    >
      <div className="p-3.5">
        <div
          className={styles.graph}
          role="group"
          aria-label={t("Contribution calendar", "ปฏิทินการมีส่วนร่วม")}
        >
          {cells.map((cell) => {
            const date = dates.format(new Date(`${cell.key}T00:00:00Z`));
            return (
              <span
                key={cell.key}
                data-level={cell.level}
                data-future={cell.future}
                role="img"
                aria-label={t(
                  `${cell.count} contributions · ${date}`,
                  `มีส่วนร่วม ${cell.count} ครั้ง · ${date}`,
                )}
              >
                <span role="tooltip">
                  {cell.count} · {date}
                </span>
              </span>
            );
          })}
        </div>
      </div>
    </Group>
  );
}

/** Nothing when the languages couldn't be loaded. */
export function Languages({ languages }: { languages: unknown }) {
  const { t } = useSiteSettings();
  const shares = useMemo(() => languageShares(languages), [languages]);
  if (!shares.length) return null;
  const percent = (share: number) =>
    share < 0.01 ? "<1%" : `${Math.round(share * 100)}%`;
  const nameOf = (name: string) =>
    name === "Other" ? t("Other", "อื่น ๆ") : name;
  return (
    <Group title={t("Languages", "ภาษา")}>
      <div className="p-3.5">
        <div
          className="flex h-1.5 gap-px overflow-hidden rounded-full"
          aria-hidden="true"
        >
          {shares.map(({ name, share }) => (
            <span
              key={name}
              className="min-w-0.5"
              style={{ flex: `${share} 1 0`, background: colorOf(name) }}
            />
          ))}
        </div>
        <ul className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs">
          {shares.map(({ name, share }) => (
            <li key={name} className="flex items-center gap-1.5">
              <LanguageIcon language={name} size={14} />
              {nameOf(name)}
              <span className="text-muted-foreground tabular-nums">
                {percent(share)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Group>
  );
}

/** "2 months ago", in the largest unit that fits. */
function timeAgo(date: string, language: string) {
  const days = (Date.parse(date) - Date.now()) / 86_400_000;
  if (!Number.isFinite(days)) return "";
  const format = new Intl.RelativeTimeFormat(language === "th" ? "th" : "en", {
    numeric: "auto",
    style: "narrow",
  });
  if (days <= -365) return format.format(Math.ceil(days / 365), "year");
  if (days <= -30) return format.format(Math.ceil(days / 30), "month");
  if (days <= -1) return format.format(Math.ceil(days), "day");
  return format.format(Math.min(0, Math.ceil(days * 24)), "hour");
}

export function SelectedProjects({
  repos: rawRepos,
  loading,
}: {
  repos: unknown;
  loading: boolean;
}) {
  const { language, t } = useSiteSettings();
  const repos = useMemo(() => normalizeRepos(rawRepos), [rawRepos]);

  return (
    <Group
      title={t("Selected projects", "โปรเจกต์ที่เลือก")}
      note={repos.length || null}
      busy={loading}
    >
      <div className="divide-y divide-foreground/10 px-3.5">
        {loading ? (
          Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="flex h-15 items-center gap-3">
              <span className="size-7 animate-pulse rounded-lg bg-foreground/10" />
              <span className="h-3 w-40 animate-pulse rounded bg-foreground/10" />
            </div>
          ))
        ) : repos.length ? (
          repos.map((repo) => (
            <a
              key={repo.url}
              href={repo.url}
              target="_blank"
              rel="noreferrer"
              className="group flex h-15 items-center gap-3 text-foreground no-underline"
            >
              <span
                className="grid size-7 shrink-0 place-items-center rounded-lg text-xs text-muted-foreground"
                style={{
                  background: `color-mix(in srgb, ${colorOf(repo.language)} 25%, transparent)`,
                }}
                title={repo.language || undefined}
              >
                {repo.language ? (
                  <LanguageIcon language={repo.language} size={18} />
                ) : (
                  "?"
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm underline-offset-4 group-hover:underline">
                  {repo.name}
                </span>
                <span className="flex text-xs text-muted-foreground">
                  <span className="truncate">{repo.description}</span>
                  {repo.pushedAt ? (
                    <span className="shrink-0 whitespace-pre">
                      {" · "}
                      {timeAgo(repo.pushedAt, language)}
                    </span>
                  ) : null}
                </span>
              </span>
              {repo.stars ? (
                <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground tabular-nums">
                  <StarIcon size={13} strokeWidth={1.75} aria-hidden="true" />
                  {repo.stars}
                  <span className="sr-only">{t("stars", "ดาว")}</span>
                </span>
              ) : null}
            </a>
          ))
        ) : (
          <a
            className="flex h-15 items-center gap-2 text-sm text-muted-foreground no-underline hover:text-foreground"
            href="https://github.com/tsundereyuki?tab=repositories"
            target="_blank"
            rel="noreferrer"
          >
            <FolderIcon size={14} strokeWidth={1.75} aria-hidden="true" />
            {t("Explore my projects on GitHub", "สำรวจโปรเจกต์ของเราบน GitHub")}
          </a>
        )}
      </div>
    </Group>
  );
}
