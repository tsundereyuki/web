import { generatePageMetadata } from "../lib/og/metadata";
import FitToHeight from "../components/layout/fit-to-height";
import BirthdayCountdown from "./birthday-countdown";
import BirthdayWishForm from "./birthday-wish-form";

export function generateMetadata() {
  return generatePageMetadata("/birthday");
}

export default function BirthdayPage() {
  return (
    <main
      data-no-scroll
      // Developing's column width and heading style, centred on the screen.
      className="mx-auto flex h-full w-[min(1100px,calc(100%-40px))] flex-col overflow-hidden"
    >
      {/* Centred in the space left, and shrunk to fit rather than scrolled. */}
      <FitToHeight
        className="flex min-h-0 w-full flex-1 flex-col justify-center"
        contentClassName="w-full"
      >
        <BirthdayCountdown wishes={<BirthdayWishForm />} />
      </FitToHeight>
    </main>
  );
}
