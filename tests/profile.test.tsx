import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import Profile from "../app/profile/profile";
import SiteSettingsProvider from "../app/components/settings/site-settings-provider";
import { findTab, tabHref } from "../app/lib/tabs";

test("/?tab=profile is a tab of its own", () => {
  assert.equal(findTab("profile"), "profile");
  assert.equal(tabHref("profile"), "/?tab=profile");
});

test("the profile page renders its markdown", () => {
  const html = renderToStaticMarkup(
    <SiteSettingsProvider>
      <Profile />
    </SiteSettingsProvider>,
  );
  assert.match(html, /<h1[^>]*>Profile<\/h1>/);
  assert.match(html, /<h2[^>]*>About me<\/h2>/);
  assert.match(html, /<ul [^>]*>\s*<li>Games<\/li>/);
});
