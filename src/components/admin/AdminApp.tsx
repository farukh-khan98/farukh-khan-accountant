"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminVideo, Connections } from "@/types/admin";
import AutomationTab from "./AutomationTab";
import ScheduleTab from "./ScheduleTab";
import VideoDetail from "./VideoDetail";
import VideosTab from "./VideosTab";
import { Btn, cx, fmtDateTime } from "./ui";

type Tab = "videos" | "schedule" | "automation";
const TABS: { id: Tab; label: string }[] = [
  { id: "videos", label: "Videos" },
  { id: "schedule", label: "Schedule" },
  { id: "automation", label: "Automation" },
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
  initialVideos?: AdminVideo[];
  initialConnections?: Connections;
  loadError?: string;
}

const NO_CONNECTIONS: Connections = {
  youtube: { connected: false, canConnect: false },
  instagram: { connected: false },
  facebook: { connected: false },
  uploads: false,
};

export default function AdminApp({ ytStatus, initialVideos, initialConnections, loadError }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("videos");
  const [videos, setVideos] = useState<AdminVideo[]>(initialVideos ?? []);
  const [connections, setConnections] = useState<Connections>(initialConnections ?? NO_CONNECTIONS);
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(
    loadError ? { text: loadError, ok: false } : ytStatus ? (YT_MESSAGES[ytStatus] ?? { text: `YouTube: ${ytStatus}`, ok: false }) : null,
  );

  const say = useCallback((text: string, tone: "ok" | "error" = "ok") => setNotice({ text, ok: tone === "ok" }), []);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/videos", { cache: "no-store" });
    if (res.status === 401) {
      router.replace("/admin/login");
      return;
    }
    const data = (await res.json().catch(() => ({}))) as { videos?: AdminVideo[]; connections?: Connections };
    if (res.ok && data.videos) {
      setVideos(data.videos);
      if (data.connections) setConnections(data.connections);
    }
  }, [router]);

  useEffect(() => {
    if (ytStatus) window.history.replaceState(null, "", "/admin"); // tidy the address bar
  }, [ytStatus]);

  // Messages fade away on their own.
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), notice.ok ? 5000 : 12000);
    return () => clearTimeout(t);
  }, [notice]);

  // While something is scheduled or posting, refresh every 20 seconds so the page stays true.
  const watching = videos.some((v) => v.status === "scheduled" || v.status === "publishing");
  const videosRef = useRef(videos);
  useEffect(() => {
    videosRef.current = videos;
  }, [videos]);
  const running = useRef(false);
  useEffect(() => {
    if (!watching) return;
    const tick = async () => {
      // Post anything that has come due (the cron job does the same; this covers it when the page is open).
      const due = videosRef.current.some((v) => v.status === "scheduled" && v.scheduledAt && new Date(v.scheduledAt).getTime() <= Date.now());
      if (due && !running.current) {
        running.current = true;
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
  }, [watching, load]);

  const upsert = (v: AdminVideo) => setVideos((cur) => (cur.some((x) => x.id === v.id) ? cur.map((x) => (x.id === v.id ? v : x)) : [v, ...cur]));
  const upsertMany = (list: AdminVideo[]) => {
    const byId = new Map(list.map((v) => [v.id, v]));
    setVideos((cur) => cur.map((v) => byId.get(v.id) ?? v));
  };

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  const scheduled = videos.filter((v) => v.status === "scheduled");
  const next = scheduled.map((v) => v.scheduledAt ?? "").filter(Boolean).sort()[0] ?? null;
  const open = videos.find((v) => v.id === openId) ?? null;
  const yt = connections.youtube;

  const stats = [
    { label: "Videos", value: videos.length },
    { label: "Scheduled", value: scheduled.length },
    { label: "Published", value: videos.filter((v) => v.status === "published").length },
    { label: "Next post", value: next ? fmtDateTime(next) : "None", small: true },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-white">
      {/* soft blue glows, like the site's hero */}
      <div aria-hidden className="pointer-events-none absolute -top-40 -left-40 size-[34rem] rounded-full bg-[radial-gradient(closest-side,rgb(18_86_255/0.16),transparent)]" />
      <div aria-hidden className="pointer-events-none absolute top-1/3 -right-48 size-[38rem] rounded-full bg-[radial-gradient(closest-side,rgb(0_136_255/0.12),transparent)]" />

      <header className="relative z-10 mx-auto flex max-w-[84rem] flex-wrap items-center justify-between gap-4 px-5 pt-5 sm:px-8 lg:pt-6">
        {/* eslint-disable-next-line @next/next/no-img-element -- local SVG logo */}
        <img src="/images/logos/logo.svg" alt="Farukh Khan" className="h-9 w-auto lg:h-[41px]" />

        <nav aria-label="Studio sections" className="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-full bg-ink-black p-2 sm:order-none sm:w-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? "page" : undefined}
              className={cx(
                "flex-1 rounded-full px-5 py-2.5 text-[16px] whitespace-nowrap transition sm:flex-none",
                tab === t.id ? "bg-brand text-white shadow-btn" : "text-white hover:text-brand-sky",
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Btn variant="ghost" onClick={logout}>
            Sign out
          </Btn>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[84rem] px-5 pt-8 pb-24 sm:px-8">
        <section aria-label="Overview" className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-3xl bg-white/80 px-4 py-3 shadow-card backdrop-blur sm:px-5 sm:py-4">
              <p className="text-xs text-muted sm:text-sm">{s.label}</p>
              <p className={cx("font-heading font-semibold text-ink-black", s.small ? "mt-0.5 text-base leading-snug sm:mt-1 sm:text-lg" : "text-2xl sm:text-3xl")}>{s.value}</p>
            </div>
          ))}
        </section>

        <section aria-label="Connected platforms" className="mb-8 flex flex-wrap items-center gap-2 text-xs sm:mb-10 sm:text-sm">
          <span className="mr-1 text-muted">Platforms:</span>
          <Pill ok={yt.connected} name="YouTube" detail={yt.label}>
            {yt.canConnect ? (
              <a href="/api/admin/youtube/auth" className="font-medium text-brand underline">
                {yt.connected ? "Reconnect" : "Connect"}
              </a>
            ) : (
              <span className="text-muted">add Google keys in Sanity</span>
            )}
          </Pill>
          <Pill ok={connections.instagram.connected} name="Instagram">
            {!connections.instagram.connected && <span className="text-muted">add keys in Sanity</span>}
          </Pill>
          <Pill ok={connections.facebook.connected} name="Facebook">
            {!connections.facebook.connected && <span className="text-muted">add keys in Sanity</span>}
          </Pill>
        </section>

        {tab === "videos" && <VideosTab videos={videos} connections={connections} onAdded={upsert} onOpen={setOpenId} onNotice={say} />}
        {tab === "schedule" && <ScheduleTab videos={videos} connections={connections} onChange={upsert} onOpen={setOpenId} onNotice={say} />}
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

      {notice && (
        <div
          role="status"
          className={cx(
            "fixed bottom-5 left-1/2 z-[60] flex w-[min(92vw,34rem)] -translate-x-1/2 items-start gap-3 rounded-2xl px-5 py-4 text-[15px] shadow-[0_20px_50px_rgb(0_0_0/0.25)]",
            notice.ok ? "bg-ink-black text-white" : "bg-red-600 text-white",
          )}
        >
          <span className="flex-1">{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="text-xl leading-none opacity-80 hover:opacity-100">
            ×
          </button>
        </div>
      )}
    </div>
  );
}

function Pill({ name, ok, detail, children }: { name: string; ok: boolean; detail?: string; children?: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 shadow-card sm:gap-2 sm:px-3.5">
      <span className={cx("size-2.5 rounded-full", ok ? "bg-emerald-500" : "bg-black/25")} aria-hidden />
      <strong className="font-semibold">{name}</strong>
      <span className="text-muted">{ok ? (detail ? `connected · ${detail}` : "connected") : "not connected"}</span>
      {children && <span className="text-xs max-sm:[&>span]:hidden">{children}</span>}
    </span>
  );
}
