"use client";

import Image from "next/image";
import { StatusIcon } from "./status-icon";
import { useSiteSettings } from "../settings/site-settings-provider";
import type { DiscordProfile } from "../../lib/status/status-types";
import styles from "../../views/home/home.module.css";

/** Avatar, presence, name and Server Tag: on Home, and in other pages' corner. */
export default function DiscordIdentity({
  discord,
}: {
  discord: DiscordProfile | null;
}) {
  const { t } = useSiteSettings();
  return (
    <div
      // Names keep their own capitalization (the site is lowercase otherwise).
      className={`${styles.profile} normal-case`}
      // Its own layer in the language-switch transition, kept still: nothing
      // in it is translated, so it shouldn't fade out and back in.
      style={{ viewTransitionName: "discord-profile" }}
      role="group"
      aria-label={t("Discord profile", "โปรไฟล์ Discord")}
    >
      <span className={styles.avatar} data-morph="avatar">
        {discord?.avatar ? (
          <Image src={discord.avatar} alt="" fill sizes="32px" priority />
        ) : (
          <StatusIcon name="discord" size={18} />
        )}
        <span
          className={styles.presence}
          data-status={discord?.status ?? "offline"}
          role="img"
          aria-label={`Discord: ${discord?.status ?? "offline"}`}
        />
      </span>
      <span className={styles.profileText} data-morph="name">
        <span className={styles.nameRow}>
          <strong>
            {discord?.displayName ||
              discord?.globalName ||
              discord?.username ||
              "Rynnie"}
          </strong>
          {discord?.serverTag && (
            <span
              className={styles.serverTag}
              title={t("Server Tag", "แท็กเซิร์ฟเวอร์")}
            >
              {discord.serverTag.badge && (
                <Image
                  src={discord.serverTag.badge}
                  alt=""
                  width={14}
                  height={14}
                  // Already a 32px image from Discord's CDN.
                  unoptimized
                />
              )}
              <span>{discord.serverTag.tag}</span>
            </span>
          )}
        </span>
        <span>@{discord?.username || "melrynni"}</span>
      </span>
    </div>
  );
}
