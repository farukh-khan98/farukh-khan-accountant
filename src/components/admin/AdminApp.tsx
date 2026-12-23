"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CHANNEL_LABEL, type AdminVideo, type Connections } from "@/types/admin";
import AutomationTab from "./AutomationTab";
import { ConfirmProvider, Spinner, ToastProvider, useConfirm, useScrollLock, useToast, type ToastTone } from "./overlay";
import PlatformsTab from "./PlatformsTab";
import PostedTab from "./PostedTab";
import ScheduleTab from "./ScheduleTab";
import VideoDetail from "./VideoDetail";
import VideosTab from "./VideosTab";
import { ADMIN_SETTINGS_URL, Btn, cx, fmtDateTime } from "./ui";

type Tab = "videos" | "schedule" | "automation" | "posted" | "platforms";
const ICON: Record<Tab, string> = {
  videos: "M5 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm14 5 2-1v8l-2-1M9 9.5v5l4-2.5-4-2.5Z",
  schedule: "M7 3v3m10-3v3M4 9h16M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm4 9h4",
  automation: "M13 2 4 14h7l-1 8 9-12h-7l1-8Z",
  posted: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-3.5-9 2.5 2.5 4.5-5",
  platforms: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1",
};

const TABS: { id: Tab; label: string }[] = [
  { id: "videos", label: "Videos" },
  { id: "schedule", label: "Schedule" },
  { id: "automation", label: "Automation" },
  { id: "posted", label: "Posted" },
  { id: "platforms", label: "Platforms" },
];

const YT_MESSAGES: Record<string, { text: string; ok: boolean }> = {
  connected: { text: "YouTube connected.", ok: true },
  cancelled: { text: "YouTube connection was cancelled.", ok: false },
  invalid_state: { text: "YouTube connection expired. Try again.", ok: false },
  missing_client: { text: "Add the Google OAuth client ID and secret in Sanity → Admin settings first.", ok: false },
  token_error: { text: "Google refused the sign-in. Check the client ID, secret and redirect URI.", ok: false },
  no_refresh_token: { text: "Google gave no long-lived token. Remove the app at myaccount.google.com/permissions and connect again.", ok: false },
  save_error: { text: "Could not save the YouTube connection.", ok: false },
};

interface Props {
  ytStatus?: string;
  welcome?: boolean;
  initialVideos?: AdminVideo[];
  initialConnections?: Connections;
  loadError?: string;
  /** No login email is set yet, so the password alone opens the studio. */
  loginEmailMissing?: boolean;
}

const NO_CONNECTIONS: Connections = {
  youtube: { connected: false, canConnect: false },
  instagram: { connected: false },
  facebook: { connected: false },
  uploads: false,
};

export default function AdminApp(props: Props) {
  const initial: { text: string; tone: ToastTone } | null = props.loadError
    ? { text: props.loadError, tone: "error" }
    : props.ytStatus
      ? { text: YT_MESSAGES[props.ytStatus]?.text ?? `YouTube: ${props.ytStatus}`, tone: YT_MESSAGES[props.ytStatus]?.ok ? "ok" : "error" }
      : props.welcome
        ? { text: "Signed in. Welcome back!", tone: "ok" }
        : null;
  return (
    <ToastProvider initial={initial}>
      <ConfirmProvider>
        <Studio {...props} />
      </ConfirmProvider>
    </ToastProvider>
  );
}

function Studio({ ytStatus, welcome, initialVideos, initialConnections, loginEmailMissing }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(ytStatus ? "platforms" : "videos");
  const [videos, setVideos] = useState<AdminVideo[]>(initialVideos ?? []);
  const [connections, setConnections] = useState<Connections>(initialConnections ?? NO_CONNECTIONS);
  const [openId, setOpenId] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const confirm = useConfirm();
  const say = useToast();
  useScrollLock(leaving);

  // The latest list, so a refresh can tell which videos just changed state.
  const videosRef = useRef(videos);
  useEffect(() => {
    videosRef.current = videos;
  }, [videos]);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/videos", { cache: "no-store" });
    if (res.status === 401) {
      router.replace("/admin/login?msg=expired");
      return;
    }
    const data = (await res.json().catch(() => ({}))) as { videos?: AdminVideo[]; connections?: Connections };
    if (res.ok && data.videos) {
      // Tell the admin when a scheduled video has gone out (or failed) while they were looking at the page.
      const before = new Map(videosRef.current.map((v) => [v.id, v]));
      for (const v of data.videos) {
        const was = before.get(v.id);
        if (!was || was.status === v.status || (was.status !== "scheduled" && was.status !== "publishing")) continue;
        const name = v.title || v.fileName;
        if (v.status === "published") {
          const where = v.results.filter((r) => r.status === "posted").map((r) => CHANNEL_LABEL[r.channel]).join(" & ");
          say(`“${name}” was posted${where ? ` to ${where}` : ""}.`, "ok");
        } else if (v.status === "failed") {
          const why = v.results.find((r) => r.status !== "posted" && r.error)?.error;
          say(`“${name}” could not be posted${why ? `: ${why}` : "."}`, "error");
        }
      }
      setVideos(data.videos);
      if (data.connections) setConnections(data.connections);
    }
  }, [router, say]);

  useEffect(() => {
    if (ytStatus || welcome) window.history.replaceState(null, "", "/admin"); // tidy the address bar
  }, [ytStatus, welcome]);

  // While something is scheduled or posting, refresh every 20 seconds so the page stays true.
  const watching = videos.some((v) => v.status === "scheduled" || v.status === "publishing");
  const running = useRef(false);
  useEffect(() => {
    if (!watching) return;
    const tick = async () => {
      // Post anything that has come due (the cron job does the same; this covers it when the page is open).
      const due = videosRef.current.some((v) => v.status === "scheduled" && v.scheduledAt && new Date(v.scheduledAt).getTime() <= Date.now());
      if (due && !running.current) {
        running.current = true;
        say("A scheduled video is posting now…", "info");
        const refresh = setInterval(() => void load(), 5_000); // show "posting now" while it works
        await fetch("/api/admin/run-due", { method: "POST" }).catch((e: unknown) => console.error("[admin] run-due", e));
        clearInterval(refresh);
        running.current = false;
      }
      await load();
    };
    void tick();
    const t = setInterval(() => void tick(), 20_000);
    return () => clearInterval(t);
  }, [watching, load, say]);

  const upsert = (v: AdminVideo) => setVideos((cur) => (cur.some((x) => x.id === v.id) ? cur.map((x) => (x.id === v.id ? v : x)) : [v, ...cur]));
  const upsertMany = (list: AdminVideo[]) => {
    const byId = new Map(list.map((v) => [v.id, v]));
    setVideos((cur) => cur.map((v) => byId.get(v.id) ?? v));
  };

  async function logout() {
    const r = await confirm({
      title: "Sign out?",
      body: "You will need your email and password to sign in again. Scheduled posts still go out on time.",
      confirmLabel: "Sign out",
    });
    if (!r.ok) return;
    setLeaving(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      router.replace("/admin/login?msg=out");
      router.refresh();
    } catch (error) {
      console.error("[admin] sign out failed", error);
      setLeaving(false);
      say("Could not sign out. Check your connection and try again.", "error");
    }
  }

  const scheduled = videos.filter((v) => v.status === "scheduled");
  const next = scheduled.map((v) => v.scheduledAt ?? "").filter(Boolean).sort()[0] ?? null;
  const open = videos.find((v) => v.id === openId) ?? null;

  const stats = [
    { label: "Videos", value: videos.length },
    { label: "Scheduled", value: scheduled.length },
    { label: "Published", value: videos.filter((v) => v.status === "published").length },
    { label: "Next post", value: next ? fmtDateTime(next) : "None", small: true },
  ];

  return (
    <div className="fk-admin relative min-h-screen overflow-x-clip bg-white">
      {/* soft blue glows, like the site's hero */}
      <div aria-hidden className="pointer-events-none absolute -top-40 -left-40 size-[34rem] rounded-full bg-[radial-gradient(closest-side,rgb(18_86_255/0.16),transparent)]" />
      <div aria-hidden className="pointer-events-none absolute top-1/3 -right-48 size-[38rem] rounded-full bg-[radial-gradient(closest-side,rgb(0_136_255/0.12),transparent)]" />

      <header className="relative z-10 mx-auto flex max-w-[84rem] flex-wrap items-center justify-between gap-4 px-5 pt-5 sm:px-8 lg:pt-6">
        {/* eslint-disable-next-line @next/next/no-img-element -- local SVG logo */}
        <img src="/images/logos/logo.svg" alt="Farukh Khan" className="h-9 w-auto lg:h-[41px]" />

        <nav aria-label="Studio sections" className="hidden items-center gap-1 rounded-full bg-ink-black p-2 sm:flex">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? "page" : undefined}
              className={cx(
                "rounded-full px-5 py-2.5 text-[16px] whitespace-nowrap transition",
                tab === t.id ? "bg-brand text-white shadow-btn" : "text-white hover:text-brand-sky",
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Btn variant="ghost" onClick={() => void logout()}>
            Sign out
          </Btn>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[84rem] px-5 pt-8 pb-28 sm:px-8 sm:pb-24">
        {loginEmailMissing && (
          <p role="status" className="mb-6 rounded-3xl bg-amber-50 px-5 py-4 text-[15px] text-amber-900">
            <strong className="font-semibold">No login email is set yet.</strong> Until you add one, the password alone opens this studio.{" "}
            <a href={ADMIN_SETTINGS_URL} target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2">
              Add it in Sanity ↗
            </a>
          </p>
        )}
        <section aria-label="Overview" className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-3xl bg-white/80 px-4 py-3 shadow-card backdrop-blur sm:px-5 sm:py-4">
              <p className="text-xs text-muted sm:text-sm">{s.label}</p>
              <p className={cx("font-heading font-semibold text-ink-black", s.small ? "mt-0.5 text-base leading-snug sm:mt-1 sm:text-lg" : "text-2xl sm:text-3xl")}>{s.value}</p>
            </div>
          ))}
        </section>

        {tab === "videos" && <VideosTab videos={videos} connections={connections} onAdded={upsert} onOpen={setOpenId} onNotice={say} />}
        {tab === "schedule" && <ScheduleTab videos={videos} connections={connections} onChange={upsert} onOpen={setOpenId} onNotice={say} onViewPosted={() => setTab("posted")} />}
        {tab === "platforms" && <PlatformsTab connections={connections} onConnections={setConnections} />}
        {tab === "posted" && <PostedTab videos={videos} onOpen={setOpenId} />}
        {tab === "automation" && <AutomationTab videos={videos} connections={connections} onChanged={upsertMany} onDone={() => setTab("schedule")} onNotice={say} />}
      </main>

      {open && (
        <VideoDetail
          key={open.id}
          video={open}
          connections={connections}
          onChange={upsert}
          onDeleted={(id) => setVideos((cur) => cur.filter((v) => v.id !== id))}
          onNotice={say}
          onClose={() => setOpenId(null)}
        />
      )}

      <nav aria-label="Studio sections" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-black/10 bg-white/95 px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined} className={cx("flex flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-medium transition", tab === t.id ? "text-brand" : "text-muted")}>
            <span className={cx("grid h-8 w-14 place-items-center rounded-full transition", tab === t.id && "bg-brand/10")}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={ICON[t.id]} />
              </svg>
            </span>
            {t.label}
          </button>
        ))}
      </nav>

      {leaving && (
        <div role="status" className="fk-admin-fade fixed inset-0 z-[95] grid place-items-center bg-white/80 backdrop-blur-sm">
          <p className="flex items-center gap-3 rounded-full bg-white px-6 py-3 text-[15px] font-medium shadow-card">
            <Spinner className="size-5 text-brand" /> Signing out…
          </p>
        </div>
      )}
    </div>
  );
}
