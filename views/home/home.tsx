"use client";

import { Suspense, use } from "react";
import LiveStatus from "../../components/status/live-status";
import styles from "./home.module.css";
import type { loadDiscordProfile } from "../../lib/status/discord-profile";
import type { DiscordProfile } from "../../lib/status/status-types";
import LocalizedMdx from "../../components/settings/localized-mdx";
import AutoHeight from "../../components/home/auto-height";

function ProfileStatus({
  profile,
}: {
  profile: ReturnType<typeof loadDiscordProfile>;
}) {
  const discord = use(profile);
  return (
    <LiveStatus
      initialDiscord={discord?.profile ?? null}
      discordUpdatedAt={discord?.updatedAt ?? 0}
    />
  );
}

export default function Home({
  initialNow,
  initialDiscord = null,
  discordUpdatedAt = 0,
  profile,
}: {
  initialNow?: number;
  initialDiscord?: DiscordProfile | null;
  discordUpdatedAt?: number;
  profile?: ReturnType<typeof loadDiscordProfile>;
}) {
  return (
    <main
      className={`home-page ${styles.page}`}
      aria-label="Home"
      data-no-scroll
    >
      <section id="top" className={styles.hero}>
        <div className={styles.content}>
          <div className={styles.overview}>
            <div className={styles.about}>
              <article
                className={`${styles.bio} vt-text`}
                style={{ viewTransitionName: "home-bio" }}
              >
                {/* The age collapsing or opening rewraps the bio: its height
                    springs to the new size, so the text below glides along. */}
                <AutoHeight>
                  <div className={styles.text}>
                    <LocalizedMdx page="home" initialNow={initialNow} />
                  </div>
                </AutoHeight>
              </article>
              {profile ? (
                <Suspense
                  fallback={
                    <LiveStatus
                      initialDiscord={initialDiscord}
                      discordUpdatedAt={discordUpdatedAt}
                    />
                  }
                >
                  <ProfileStatus profile={profile} />
                </Suspense>
              ) : (
                <LiveStatus
                  initialDiscord={initialDiscord}
                  discordUpdatedAt={discordUpdatedAt}
                />
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
