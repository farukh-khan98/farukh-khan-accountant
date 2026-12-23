import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminSettings } from "@/types/admin";
import { checkConnection } from "./checkConnection";
import { explainGraphError } from "./meta";
import { postToFacebook, postToInstagram } from "./publishers";
import type { VideoDoc } from "./store";

const s: AdminSettings = { facebookPageId: "111", facebookPageToken: "page-token", instagramUserId: "1784", instagramToken: "page-token" };
const video = { _id: "admin.video.x", publicId: "folder/clip", title: "Title", caption: "Caption", tags: ["GST"], duration: 20 } as VideoDoc;

type Answer = [status: number, body: unknown];
let calls: { url: string; method: string; body: string; raw?: BodyInit | null }[];

/** Answers each request with the first matching route; a list is used up one by one (the last answer repeats). */
function mockFetch(routes: [match: string, ...answers: Answer[]][]) {
  calls = [];
  const left = routes.map(([match, ...answers]) => ({ match, answers }));
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    calls.push({ url, method, body: String(init?.body ?? ""), raw: init?.body });
    const route = left.find((r) => `${method} ${url}`.includes(r.match));
    if (!route) throw new Error(`unexpected request ${method} ${url}`);
    const [status, body] = route.answers.length > 1 ? route.answers.shift()! : route.answers[0];
    return new Response(method === "HEAD" ? null : JSON.stringify(body), { status });
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  for (const m of ["error", "warn"] as const) vi.spyOn(console, m).mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function run<T>(p: Promise<T>): Promise<T> {
  await vi.runAllTimersAsync();
  return p;
}

describe("Instagram", () => {
  it("waits for Cloudinary and Instagram, then publishes once", async () => {
    mockFetch([
      ["HEAD https://res.cloudinary.com", [423, ""], [200, ""]],
      ["POST https://graph.facebook.com/v27.0/1784/media_publish", [200, { id: "m1" }]],
      ["POST https://graph.facebook.com/v27.0/1784/media", [200, { id: "c1" }]],
      ["/c1?fields=status_code", [200, { status_code: "IN_PROGRESS" }], [200, { status_code: "FINISHED" }]],
      ["/m1?fields=permalink", [200, { permalink: "https://www.instagram.com/reel/x/" }]],
    ]);
    expect(await run(postToInstagram(video, s))).toEqual({ ok: true, remoteId: "m1", url: "https://www.instagram.com/reel/x/" });
    const create = new URLSearchParams(calls.find((c) => c.url.endsWith("/1784/media"))!.body);
    expect(create.get("media_type")).toBe("REELS");
    expect(create.get("caption")).toBe("Caption\n\n#GST");
  });

  it("does not report a post as failed when it did go out", async () => {
    mockFetch([
      ["HEAD ", [200, ""]],
      ["/1784/media_publish", [500, { error: { message: "unknown error", code: 1 } }]],
      ["/1784/media", [200, { id: "c1" }]],
      ["/c1?fields=status_code", [200, { status_code: "FINISHED" }], [200, { status_code: "PUBLISHED" }]],
    ]);
    expect((await run(postToInstagram(video, s))).ok).toBe(true);
  });

  it("sends the chosen thumbnail as the cover", async () => {
    mockFetch([
      ["HEAD ", [200, ""]],
      ["/1784/media_publish", [200, { id: "m1" }]],
      ["/1784/media", [200, { id: "c1" }]],
      ["/c1?fields=status_code", [200, { status_code: "FINISHED" }]],
      ["/m1?fields=permalink", [200, {}]],
    ]);
    await run(postToInstagram({ ...video, customThumbnail: "https://res.cloudinary.com/c/image/upload/v1/t.jpg" }, s));
    const create = new URLSearchParams(calls.find((c) => c.url.endsWith("/1784/media"))!.body);
    expect(create.get("cover_url")).toBe("https://res.cloudinary.com/c/image/upload/w_1280,c_limit,f_jpg,q_auto/v1/t.jpg");
  });

  it("refuses videos Instagram would refuse, before sending anything", async () => {
    mockFetch([]);
    expect((await postToInstagram({ ...video, duration: 1000 }, s)).error).toContain("15 minutes");
    expect(calls).toHaveLength(0);
  });
});

describe("Facebook", () => {
  it("posts and returns the full link", async () => {
    mockFetch([
      ["HEAD ", [200, ""]],
      ["POST https://graph-video.facebook.com/v27.0/111/videos", [200, { id: "v1" }]],
      ["/v1?fields=status", [200, { status: { video_status: "processing" } }], [200, { status: { video_status: "ready" }, permalink_url: "/111/videos/v1/" }]],
    ]);
    expect(await run(postToFacebook(video, s))).toEqual({ ok: true, remoteId: "v1", url: "https://www.facebook.com/111/videos/v1/" });
  });

  it("uploads the chosen thumbnail with the video, and posts without it if it cannot be read", async () => {
    const withThumb = { ...video, customThumbnail: "https://res.cloudinary.com/c/image/upload/v1/t.jpg" };
    for (const [status, sent] of [[200, true], [404, false]] as const) {
      mockFetch([
        ["HEAD ", [200, ""]],
        ["GET https://res.cloudinary.com/c/image", [status, "jpeg"]],
        ["/111/videos", [200, { id: "v1" }]],
        ["/v1?fields=status", [200, { status: { video_status: "ready" } }]],
      ]);
      expect((await run(postToFacebook(withThumb, s))).ok).toBe(true);
      expect((calls.find((c) => c.url.endsWith("/111/videos"))!.raw as FormData).has("thumb")).toBe(sent);
    }
  });

  it("reports a video Facebook could not process", async () => {
    mockFetch([
      ["HEAD ", [200, ""]],
      ["/111/videos", [200, { id: "v1" }]],
      ["/v1?fields=status", [200, { status: { video_status: "error" } }]],
    ]);
    expect((await run(postToFacebook(video, s))).error).toContain("could not process");
  });
});

describe("check connection", () => {
  const all = ["pages_show_list", "pages_read_engagement", "pages_manage_posts", "instagram_basic", "instagram_content_publish"];

  it("says ok only with the right Page, permissions and no end date", async () => {
    mockFetch([["/me?", [200, { id: "111", name: "Test Page" }]], ["/debug_token", [200, { data: { scopes: all, expires_at: 0 } }]]]);
    expect((await checkConnection("facebook", s)).state).toBe("ok");
    mockFetch([["/me?", [200, { id: "111", name: "Test Page" }]], ["/debug_token", [200, { data: { scopes: all, expires_at: 1800000000 } }]]]);
    expect(await checkConnection("facebook", s)).toMatchObject({ state: "warning", message: expect.stringContaining("15 January 2027") });
    mockFetch([["/me?", [200, { id: "111", name: "Test Page" }]], ["/debug_token", [200, { data: { scopes: ["pages_show_list"] } }]]]);
    expect(await checkConnection("facebook", s)).toMatchObject({ state: "error", message: expect.stringContaining("pages_manage_posts") });
    mockFetch([["/me?", [200, { id: "999", name: "A person" }]]]);
    expect(await checkConnection("facebook", s)).toMatchObject({ state: "error", message: expect.stringContaining("A person") });
  });

  it("shows the Instagram ID when only the Facebook keys are there", async () => {
    mockFetch([["/111?", [200, { instagram_business_account: { id: "1784555", username: "test" } }]]]);
    expect(await checkConnection("instagram", { ...s, instagramUserId: undefined })).toMatchObject({ state: "missing", message: expect.stringContaining("1784555") });
  });
});

it("explains Meta errors in plain words and hides tokens", () => {
  expect(explainGraphError("Facebook", 400, { code: 190, message: `Bad token EAA${"x".repeat(40)}` })).toMatch(/expired or was cancelled.*\[token\]/);
  expect(explainGraphError("Instagram", 403, { code: 200 })).toContain("missing a permission");
});
