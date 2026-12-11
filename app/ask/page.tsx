import { IconMessageQuestion } from "@tabler/icons-react";
import FitToHeight from "../components/layout/fit-to-height";
import LocalizedText from "../components/settings/localized-text";
import { generatePageMetadata } from "../lib/og/metadata";
import AskForm from "./ask-form";

export function generateMetadata() {
  return generatePageMetadata("/ask");
}

export default function AskPage() {
  return (
    <main
      data-no-scroll
      // Developing's column width and heading style, centred on the screen.
      className="mx-auto flex h-full w-[min(1100px,calc(100%-40px))] flex-col overflow-hidden"
    >
      {/* Centred in the space left, and shrunk to fit rather than scrolled. */}
      <FitToHeight
        className="flex min-h-0 w-full flex-1 flex-col justify-center"
        contentClassName="flex w-full flex-col items-center"
      >
        <header
          className="vt-text-center mb-8 w-full max-w-xl shrink-0 text-center"
          style={{ viewTransitionName: "page-header" }}
        >
          <p className="mb-2 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <IconMessageQuestion size={14} stroke={1.75} aria-hidden="true" />
            <LocalizedText en="Anonymous note" th="ข้อความไม่ระบุชื่อ" />
          </p>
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
    </main>
  );
}
