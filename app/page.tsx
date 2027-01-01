import Developing from "../views/developing/developing-tab";
import Home from "../views/home/home";
import Profile from "../views/profile/profile-tab";
import MoreView from "../views/more/more-view";
import { generateMoreMetadata } from "../views/more/more-metadata";
import { loadDiscordProfile } from "../lib/status/discord-profile";
import { generatePageMetadata } from "../lib/og/metadata";
import { findTab } from "../lib/tabs";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata({ searchParams }: Props) {
  const params = await searchParams;
  switch (findTab(params.tab)) {
    case "profile":
      return generatePageMetadata("/profile");
    case "dev":
      return generatePageMetadata("/developing");
    case "more":
      return generateMoreMetadata(params.page);
    default:
      return generatePageMetadata("/");
  }
}

/** Every top-level page: Home, /?tab=profile, /?tab=dev and /?tab=more(&page=…). */
export default async function RootPage({ searchParams }: Props) {
  const params = await searchParams;
  switch (findTab(params.tab)) {
    case "profile":
      return <Profile />;
    case "dev":
      return <Developing />;
    case "more":
      return <MoreView page={params.page} next={params.next} />;
    default: {
      // eslint-disable-next-line react-hooks/purity -- Serialize one server clock snapshot for deterministic client hydration.
      const initialNow = Date.now();
      return <Home initialNow={initialNow} profile={loadDiscordProfile()} />;
    }
  }
}
