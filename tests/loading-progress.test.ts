import assert from "node:assert/strict";
import { test } from "node:test";
import { createLoadingProgress } from "../lib/loading-progress";

test("the first load ends with the document, not with the first page shown", () => {
  const progress = createLoadingProgress();
  progress.pageShown("/");
  assert.deepEqual(progress.getSnapshot(), { id: 0, loading: true });
  progress.documentLoaded();
  assert.deepEqual(progress.getSnapshot(), { id: 0, loading: false });
});

test("a page change loads until its page is shown", () => {
  const progress = createLoadingProgress();
  let updates = 0;
  const unsubscribe = progress.subscribe(() => updates++);
  progress.pageShown("/");
  progress.navigationStarted("https://yuki.in.th/?tab=dev");
  assert.deepEqual(progress.getSnapshot(), { id: 1, loading: true });
  // The first document finishing late doesn't end the page change.
  progress.documentLoaded();
  assert.equal(progress.getSnapshot().loading, true);
  progress.pageShown("/?tab=dev");
  assert.deepEqual(progress.getSnapshot(), { id: 1, loading: false });
  assert.equal(updates, 2);
  unsubscribe();
});

test("going to the page already shown loads nothing", () => {
  const progress = createLoadingProgress();
  progress.pageShown("/blog");
  progress.documentLoaded();
  progress.navigationStarted("/blog#top");
  assert.deepEqual(progress.getSnapshot(), { id: 0, loading: false });
  // Back again before the other page arrived.
  progress.navigationStarted("/collections");
  progress.navigationStarted("/blog");
  assert.deepEqual(progress.getSnapshot(), { id: 1, loading: false });
});
