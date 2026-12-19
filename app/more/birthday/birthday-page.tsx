import FitToHeight from "../../components/layout/fit-to-height";
import BirthdayCountdown from "./birthday-countdown";
import BirthdayWishForm from "./birthday-wish-form";
import MoreBackLink from "../back-link";

/** /?tab=more&page=birthday */
export default function BirthdayView() {
  return (
    // Centred in the space left, and shrunk to fit rather than scrolled.
    <FitToHeight
      className="flex min-h-0 w-full flex-1 flex-col justify-center"
      contentClassName="w-full"
    >
      <MoreBackLink />
      <BirthdayCountdown wishes={<BirthdayWishForm />} />
    </FitToHeight>
  );
}
