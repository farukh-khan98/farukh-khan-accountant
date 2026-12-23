import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let doc: Record<string, string> | undefined;
let readFails = false;
let saveFails = false;

vi.mock("./store", () => ({
  SETTINGS_ID: "admin.settings",
  clearSettingsCache: () => undefined,
  sanityWriteClient: () => ({
    getDocument: async () => {
      if (readFails) throw new Error("Sanity is down");
      return doc && { ...doc };
    },
    patch: () => ({
      set: (set: Record<string, string>) => ({
        unset: (keys: string[]) => ({
          commit: async () => {
            if (saveFails) throw new Error("conflict");
            doc = { ...doc, ...set };
            for (const k of keys) delete doc[k];
          },
        }),
      }),
    }),
  }),
}));

import { POST } from "@/app/api/admin/login/route";
import { checkLogin, credentialOf, getLogin, protectTypedPassword } from "./login";
import { createSessionToken, verifySessionToken } from "./session";

const EMAIL = "owner@example.test";
const PASS = "correct horse battery";

beforeEach(() => {
  doc = { _rev: "1", loginEmail: "Owner@Example.test", password: PASS };
  readFails = saveFails = false;
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("ADMIN_SESSION_SECRET", "test-secret");
  vi.stubEnv("ADMIN_PASSWORD", "");
  vi.stubEnv("ADMIN_EMAIL", "");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("admin login", () => {
  it("needs both the right email and the right password", async () => {
    const login = await getLogin(true);
    expect(await checkLogin(login, " OWNER@example.test ", PASS)).toBe(true);
    expect(await checkLogin(login, "other@example.test", PASS)).toBe(false);
    expect(await checkLogin(login, EMAIL, "wrong")).toBe(false);
    expect(await checkLogin(login, EMAIL, "")).toBe(false);
  });

  it("does not lock anybody out while no email is set", async () => {
    delete doc!.loginEmail;
    const login = await getLogin(true);
    expect(await checkLogin(login, "anything@example.test", PASS)).toBe(true);
    expect(await checkLogin(login, "anything@example.test", "wrong")).toBe(false);
  });

  it("replaces a typed password with a fingerprint that still works", async () => {
    const after = await protectTypedPassword(await getLogin(true));
    expect(doc!.password).toBeUndefined();
    expect(JSON.stringify(doc)).not.toContain(PASS);
    const login = await getLogin(true);
    expect(credentialOf(login)).toBe(credentialOf(after));
    expect(await checkLogin(login, EMAIL, PASS)).toBe(true);
    expect(await checkLogin(login, EMAIL, "wrong")).toBe(false);
  });

  it("lets a newly typed password win over the old fingerprint", async () => {
    await protectTypedPassword(await getLogin(true));
    doc!.password = "a brand new password";
    const login = await getLogin(true);
    expect(await checkLogin(login, EMAIL, PASS)).toBe(false);
    expect(await checkLogin(login, EMAIL, "a brand new password")).toBe(true);
  });

  it("ignores ADMIN_PASSWORD once Sanity holds a password", async () => {
    await protectTypedPassword(await getLogin(true));
    vi.stubEnv("ADMIN_PASSWORD", "old fallback");
    expect(await checkLogin(await getLogin(true), EMAIL, "old fallback")).toBe(false);
  });

  it("keeps working when the fingerprint cannot be saved, and never writes from a developer's computer", async () => {
    saveFails = true;
    expect(credentialOf(await protectTypedPassword(await getLogin(true)))).toBe(`${EMAIL}|${PASS}`);
    saveFails = false;
    vi.stubEnv("NODE_ENV", "development");
    await protectTypedPassword(await getLogin(true));
    expect(doc!.password).toBe(PASS);
  });

  it("signs devices out when the email or the password changes", async () => {
    const token = await createSessionToken(credentialOf(await protectTypedPassword(await getLogin(true)))!);
    await getLogin(true);
    expect(await verifySessionToken(token)).toBe(true);
    doc!.loginEmail = "new@example.test";
    await getLogin(true);
    expect(await verifySessionToken(token)).toBe(false);
    doc!.loginEmail = EMAIL;
    doc!.password = "changed password";
    await getLogin(true);
    expect(await verifySessionToken(token)).toBe(false);
  });
});

describe("POST /api/admin/login", () => {
  const send = (email: string, password: string, ip: string) =>
    POST(new Request("https://example.test/api/admin/login", { method: "POST", headers: { "x-forwarded-for": ip }, body: JSON.stringify({ email, password }) }));

  it("gives one general error, then blocks after 6 wrong attempts", async () => {
    const errors = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const res = await (i % 2 ? send(EMAIL, "wrong", "1.1.1.1") : send("other@example.test", PASS, "1.1.1.1"));
      expect(res.status).toBe(401);
      errors.add(((await res.json()) as { error: string }).error);
    }
    expect([...errors]).toEqual(["Wrong email or password."]);
    expect((await send(EMAIL, PASS, "1.1.1.1")).status).toBe(429);
    const ok = await send(EMAIL, PASS, "2.2.2.2");
    expect(ok.status).toBe(200);
    expect(ok.headers.get("set-cookie")).toMatch(/fk_admin=.*HttpOnly/i);
  }, 15_000);

  it("does not fall back to ADMIN_PASSWORD when Sanity is down", async () => {
    readFails = true;
    vi.stubEnv("ADMIN_PASSWORD", "old fallback");
    expect((await send(EMAIL, "old fallback", "3.3.3.3")).status).toBe(503);
  });
});
