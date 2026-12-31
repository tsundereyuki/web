import FitToHeight from "../../../components/layout/fit-to-height";
import LocalizedText from "../../../components/settings/localized-text";
import { AskForm } from "../more-client";
import MoreBackLink from "../back-link";

/** /?tab=more&page=ask */
export default function AskView() {
  return (
    <>
      {/* Centred in the space left, and shrunk to fit rather than scrolled. */}
      <FitToHeight
        className="flex min-h-0 w-full flex-1 flex-col justify-center"
        contentClassName="flex w-full flex-col items-center"
      >
        <MoreBackLink />
        <h1 id="ask-title" className="sr-only">
          <LocalizedText en="Ask a question" th="ถามคำถาม" />
        </h1>
        <section aria-labelledby="ask-title" className="w-full max-w-xl">
          <AskForm />
        </section>
      </FitToHeight>
    </>
  );
}
