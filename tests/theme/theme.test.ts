import assert from "node:assert/strict";
import { test } from "node:test";
import { bootScript } from "../../lib/theme/theme";

function inApp(userAgent: string) {
  const root = { dataset: {} as Record<string, string> };
  new Function("document", "navigator", bootScript)(
    { documentElement: root },
    { userAgent },
  );
  return root.dataset.inApp;
}

const SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const INSTAGRAM =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0 (iPhone15,2; iOS 18_0; en_US)";

test("the boot script marks Instagram's in-app browser", () => {
  assert.equal(inApp(SAFARI), undefined);
  assert.equal(inApp(INSTAGRAM), "instagram");
});
