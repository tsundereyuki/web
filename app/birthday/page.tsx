import { generatePageMetadata } from "../lib/og/metadata";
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
      className="mx-auto flex h-full w-[min(1100px,calc(100%-40px))] flex-col items-center justify-center overflow-hidden"
    >
      <BirthdayCountdown wishes={<BirthdayWishForm />} />
    </main>
  );
}
