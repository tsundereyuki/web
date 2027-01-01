"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { profileImages } from "@/generated/pfp-images";
import {
  isWinterSeason,
  WINTER_MODES,
  type WinterMode,
} from "@/lib/theme/winter";
import { useSiteSettings } from "../settings/site-settings-provider";
import styles from "./portfolio-navbar.module.css";

const subscribe = () => () => {};
const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "th", label: "ไทย" },
] as const;
const WINTER_LABELS: Record<WinterMode, [english: string, thai: string]> = {
  auto: ["Auto", "อัตโนมัติ"],
  on: ["On", "เปิด"],
  off: ["Off", "ปิด"],
};

/**
 * The round profile picture at the start of the navbar (as on cosmin.gg),
 * picked at random from public/pfp on each visit. It opens the settings
 * (SettingsPanel), which slide up inside the navbar's notch.
 */
export function SettingsButton({
  open,
  panelId,
  onToggle,
}: {
  open: boolean;
  panelId: string;
  onToggle: () => void;
}) {
  const { t } = useSiteSettings();
  // Picked after hydration, so the server and client HTML agree.
  const [avatar, setAvatar] = useState("");
  useEffect(() => {
    const pick =
      profileImages[Math.floor(Math.random() * profileImages.length)];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- random, client-only
    setAvatar(pick);
  }, []);
  return (
    <button
      type="button"
      className={styles.avatarButton}
      aria-label={t("Settings", "การตั้งค่า")}
      aria-expanded={open}
      aria-controls={panelId}
      onClick={onToggle}
    >
      {avatar && (
        // eslint-disable-next-line @next/next/no-img-element -- a 24px avatar, from the 96px copies in public/pfp-thumb
        <img
          src={avatar.replace("/pfp/", "/pfp-thumb/")}
          alt=""
          width={24}
          height={24}
          decoding="async"
        />
      )}
    </button>
  );
}

function OnOffRow({
  name,
  label,
  description,
  on,
  onChange,
}: {
  name: string;
  label: string;
  description: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  const { t } = useSiteSettings();
  return (
    <div className={styles.settingsRow}>
      <span>{label}</span>
      <div
        role="radiogroup"
        aria-label={description}
        className={styles.segmented}
      >
        {[true, false].map((value) => (
          <button
            key={String(value)}
            type="button"
            role="radio"
            aria-checked={on === value}
            data-setting={`${name}-${value ? "on" : "off"}`}
            onClick={() => onChange(value)}
          >
            {value ? t("On", "เปิด") : t("Off", "ปิด")}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * The site's settings, shown in the notch above the navigation: language, the
 * Live2D character and whether she follows the cursor, and winter mode in December.
 */
export function SettingsPanel({ id }: { id: string }) {
  const {
    language,
    setLanguage,
    winter,
    setWinter,
    model,
    setModel,
    followCursor,
    setFollowCursor,
    t,
  } = useSiteSettings();
  // The month is the visitor's, so it is only known in the browser.
  const winterSeason = useSyncExternalStore(
    subscribe,
    () => isWinterSeason(new Date()),
    () => false,
  );
  return (
    <div
      id={id}
      role="group"
      aria-label={t("Settings", "การตั้งค่า")}
      className={styles.settings}
    >
      <div className={styles.settingsRow}>
        <span>{t("Language", "ภาษา")}</span>
        <div
          role="radiogroup"
          aria-label={t("Language", "ภาษา")}
          className={styles.segmented}
        >
          {LANGUAGES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="radio"
              lang={value}
              aria-checked={language === value}
              data-language-toggle={language === value ? undefined : ""}
              onClick={() => setLanguage(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <OnOffRow
        name="model"
        label={t("Model", "โมเดล")}
        description={t("Show the character", "แสดงตัวละคร")}
        on={model}
        onChange={setModel}
      />
      {model && (
        <OnOffRow
          name="follow-cursor"
          label={t("Follow cursor", "มองตามเคอร์เซอร์")}
          description={t(
            "Character follows the cursor",
            "ตัวละครมองตามเคอร์เซอร์",
          )}
          on={followCursor}
          onChange={setFollowCursor}
        />
      )}
      {winterSeason && (
        <div className={styles.settingsRow}>
          <span>{t("Winter", "ฤดูหนาว")}</span>
          <div
            role="radiogroup"
            aria-label={t("Winter mode", "โหมดฤดูหนาว")}
            title={t("Auto snows in December", "อัตโนมัติ: หิมะตกในเดือนธันวาคม")}
            className={styles.segmented}
          >
            {WINTER_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={winter === mode}
                data-winter-mode={mode}
                onClick={() => setWinter(mode)}
              >
                {t(...WINTER_LABELS[mode])}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
