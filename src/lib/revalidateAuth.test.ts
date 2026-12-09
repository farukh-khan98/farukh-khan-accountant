import { describe, expect, it } from "vitest";
import { isAuthorized } from "./revalidateAuth";

const h = (init: Record<string, string>) => new Headers(init);

describe("revalidate webhook secret", () => {
  it("accepts the secret as a bearer token or the custom header", () => {
    expect(isAuthorized(h({ authorization: "Bearer s3cret" }), "s3cret")).toBe(true);
    expect(isAuthorized(h({ "x-revalidate-secret": "s3cret" }), "s3cret")).toBe(true);
  });
  it("rejects a wrong, empty or missing secret", () => {
    expect(isAuthorized(h({ authorization: "Bearer nope" }), "s3cret")).toBe(false);
    expect(isAuthorized(h({ "x-revalidate-secret": "" }), "s3cret")).toBe(false);
    expect(isAuthorized(h({}), "s3cret")).toBe(false);
  });
  it("refuses everything when no secret is configured", () => {
    expect(isAuthorized(h({ authorization: "Bearer " }), undefined)).toBe(false);
    expect(isAuthorized(h({ "x-revalidate-secret": "undefined" }), undefined)).toBe(false);
    expect(isAuthorized(h({ "x-revalidate-secret": "" }), "")).toBe(false);
  });
});
