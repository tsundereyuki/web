import assert from "node:assert/strict";
import { test } from "node:test";
import { apiOrigin, DEFAULT_API_ORIGIN } from "../app/lib/api-origin";

test("the API origin comes from NEXT_PUBLIC_API_ORIGIN, normalized", () => {
  assert.equal(apiOrigin(undefined), DEFAULT_API_ORIGIN);
  assert.equal(apiOrigin("  "), DEFAULT_API_ORIGIN);
  assert.equal(
    apiOrigin("https://api.example.com/"),
    "https://api.example.com",
  );
  assert.equal(apiOrigin("api.example.com"), "https://api.example.com");
  assert.equal(apiOrigin("http://localhost:8787"), "http://localhost:8787");
  assert.equal(
    apiOrigin("https://example.com/api/"),
    "https://example.com/api",
  );
  assert.equal(apiOrigin("ftp://example.com"), DEFAULT_API_ORIGIN);
  assert.equal(apiOrigin("https://"), DEFAULT_API_ORIGIN);
});
