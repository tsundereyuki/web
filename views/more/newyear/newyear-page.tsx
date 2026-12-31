import FitToHeight from "../../../components/layout/fit-to-height";
import { NewYearCountdown } from "../more-client";
import MoreBackLink from "../back-link";

/** /?tab=more&page=newyear, also /newyear and /ny. &next=true skips New Year's Day. */
export default function NewYearView({ next }: { next: boolean }) {
  return (
    <FitToHeight
      className="flex min-h-0 w-full flex-1 flex-col justify-center"
      contentClassName="w-full"
    >
      <MoreBackLink />
      <NewYearCountdown next={next} />
    </FitToHeight>
  );
}
