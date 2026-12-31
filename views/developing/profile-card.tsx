"use client";

import Image from "next/image";
import { ArrowUpRightIcon } from "@curet/icons";
import { GithubLogo } from "@/components/logos/github";
import { useSiteSettings } from "../../components/settings/site-settings-provider";
import type { normalizeProfile } from "../../lib/github/github";
import { glassCard } from "./group";

export default function ProfileCard({
  profile,
}: {
  profile: ReturnType<typeof normalizeProfile>;
}) {
  const { t } = useSiteSettings();
  return (
    <section
      className={`${glassCard} p-3.5 pt-4 text-center`}
      aria-label={t("GitHub profile", "โปรไฟล์ GitHub")}
    >
      <div className="mx-auto size-18 overflow-hidden rounded-full bg-muted [@media(max-height:420px)]:hidden">
        {profile?.avatar ? (
          <Image
            src={profile.avatar}
            alt=""
            width={72}
            height={72}
            unoptimized
            className="size-full object-cover"
          />
        ) : null}
      </div>
      <p className="mt-2 text-xl leading-snug font-semibold">
        {profile?.name ?? "Yuki"}
      </p>
      <p className="text-xs text-muted-foreground">
        @{profile?.login ?? "tsundereyuki"}
        {profile?.since
          ? t(` · since ${profile.since}`, ` · ตั้งแต่ปี ${profile.since}`)
          : null}
      </p>
      <a
        href="https://github.com/tsundereyuki"
        target="_blank"
        rel="noreferrer"
        aria-label={t("Open on GitHub", "เปิดบน GitHub")}
        className="mt-3.5 flex h-10 items-center justify-center gap-2 rounded-2xl border bg-foreground/5 text-sm text-foreground no-underline transition-colors hover:bg-foreground/10"
      >
        <GithubLogo
          variant="mono"
          title=""
          width={15}
          height={15}
          aria-hidden="true"
        />
        {t("Open", "เปิด")}
        <ArrowUpRightIcon size={14} strokeWidth={1.75} aria-hidden="true" />
      </a>
    </section>
  );
}
