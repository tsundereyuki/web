import { findMorePage } from "../../lib/more-pages";
import { isNewYearSeason } from "../../lib/newyear";
import AskView from "./ask/ask-page";
import BirthdayView from "./birthday/birthday-page";
import NewYearView from "./newyear/newyear-page";
import { MoreHub, MoreTransition, SocialsView } from "./more-client";

type PageParam = string | string[] | undefined;

const VIEWS = {
  newyear: NewYearView,
  birthday: BirthdayView,
  ask: AskView,
  socials: SocialsView,
};

/** The More tab, or one of its views: /?tab=more&page=newyear, birthday, ask, socials. */
export default function MoreView({ page: param }: { page: PageParam }) {
  const page = findMorePage(param);
  const View = page ? VIEWS[page.id] : null;
  return (
    <main
      data-no-scroll
      // Developing's column width and heading style, centred on the screen.
      className="mx-auto flex h-full w-[min(76rem,calc(100%-40px))] flex-col overflow-hidden"
    >
      <MoreTransition page={page?.id}>
        {View ? (
          <View />
        ) : (
          // eslint-disable-next-line react-hooks/purity -- One server clock snapshot, so hydration matches.
          <MoreHub initialNewYear={isNewYearSeason(Date.now())} />
        )}
      </MoreTransition>
    </main>
  );
}
