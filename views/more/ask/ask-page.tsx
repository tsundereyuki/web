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
        <header
          // Same width as the form, so the heading lines up with its left edge.
          className="vt-text mb-8 w-full max-w-xl shrink-0 text-left"
          style={{ viewTransitionName: "page-header" }}
        >
          <h1
            id="ask-title"
            className="text-3xl font-medium tracking-tight text-balance"
          >
            <LocalizedText en="Ask a question" th="ถามคำถาม" />
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-pretty text-muted-foreground">
            <LocalizedText
              en="Send one question. Your name is not included."
              th="ส่งคำถามได้หนึ่งข้อ โดยไม่ต้องใส่ชื่อ"
            />
          </p>
        </header>
        <section aria-labelledby="ask-title" className="w-full max-w-xl">
          <AskForm />
        </section>
      </FitToHeight>
    </>
  );
}
