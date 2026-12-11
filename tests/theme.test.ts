import assert from "node:assert/strict";
import { test } from "node:test";
import { THEME_COLORS, parseTheme, themeBootScript } from "../app/lib/theme";

function runBootScript({
  saved,
  userAgent,
  storageThrows = false,
}: {
  saved: string | null;
  userAgent: string;
  storageThrows?: boolean;
}) {
  const classes = new Set<string>();
  const root = {
    dataset: {} as Record<string, string>,
    classList: {
      toggle: (name: string, on: boolean) =>
        on ? classes.add(name) : classes.delete(name),
    },
  };
  const meta = {
    content: "",
    setAttribute: (_: string, v: string) => (meta.content = v),
  };
  const document = {
    documentElement: root,
    querySelector: () => meta,
  };
  const localStorage = {
    getItem: () => {
      if (storageThrows) throw new Error("blocked");
      return saved;
    },
  };
  new Function("document", "localStorage", "navigator", themeBootScript)(
    document,
    localStorage,
    { userAgent },
  );
  return { dataset: root.dataset, classes, themeColor: meta.content };
}

const SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const INSTAGRAM =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0 (iPhone15,2; iOS 18_0; en_US)";

test("the boot script applies the saved theme before paint, dark by default", () => {
  const light = runBootScript({ saved: "light", userAgent: SAFARI });
  assert.equal(light.dataset.theme, "light");
  assert.deepEqual([...light.classes], ["light"]);
  assert.equal(light.themeColor, THEME_COLORS.light);

  for (const saved of [null, "dark", "sepia"]) {
    const result = runBootScript({ saved, userAgent: SAFARI });
    assert.equal(result.dataset.theme, "dark");
    assert.deepEqual([...result.classes], ["dark"]);
  }
  assert.equal(parseTheme("sepia"), "dark");
});

test("the boot script marks Instagram's in-app browser, even without storage", () => {
  const inApp = (userAgent: string, storageThrows = false) =>
    runBootScript({ saved: null, userAgent, storageThrows }).dataset.inApp;
  assert.equal(inApp(SAFARI), undefined);
  assert.equal(inApp(INSTAGRAM), "instagram");
  assert.equal(inApp(INSTAGRAM, true), "instagram");
});
