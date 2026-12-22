"use client";

import { useCallback, useEffect, useState } from "react";
import { CHANNELS, CHANNEL_LABEL, type AdminVideo, type Channel } from "@/types/admin";
import { PageHeading, PlatformIcon, StatusBadge, Thumb, api, cx, fmtDate, fmtDay, fmtTime } from "./ui";

type Stats = Record<string, { views: number; likes?: number }>;
const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });

/** One finished video: when it went out, where, with a link to each post. */
export function PostedRow({ video, onOpen, stats }: { video: AdminVideo; onOpen: (id: string) => void; stats?: Stats | null }) {
  const youTubeId = video.results.find((r) => r.channel === "youtube" && r.status === "posted")?.remoteId;
  const numbers = youTubeId ? stats?.[youTubeId] : undefined;
  const when = video.publishedAt ?? video.results[video.results.length - 1]?.at ?? video.createdAt;
  return (
    <li className="flex items-start gap-4 rounded-3xl bg-white p-3 shadow-card">
      <button type="button" onClick={() => onOpen(video.id)} aria-label={`Open ${video.title || video.fileName}`} className="shrink-0">
        <Thumb video={video} className="w-14 rounded-xl sm:w-16" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <button type="button" onClick={() => onOpen(video.id)} className="min-w-0 flex-1 text-left">
            <span className="block truncate font-semibold text-ink-black">{video.title || video.fileName}</span>
          </button>
          <span className="hidden sm:block">
            <StatusBadge status={video.status} />
          </span>
        </div>
        <p className="mt-0.5 text-sm text-muted">
          <span className="whitespace-nowrap">
            {video.status === "failed" ? "Tried" : "Posted"} {fmtDate(when)}
          </span>{" "}
          <span className="whitespace-nowrap">
            <span aria-hidden>· </span>
            {fmtTime(when)}
          </span>
          {video.youtubeShort && video.channels.includes("youtube") && <span className="ml-2 rounded-full bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand">Short</span>}
        </p>
        {youTubeId && stats && (
          <p className="mt-1 text-sm text-ink">
            {numbers ? (
              <>
                <span className="whitespace-nowrap">
                  <strong className="font-semibold">{compact.format(numbers.views)}</strong> {numbers.views === 1 ? "view" : "views"}
                </span>
                {numbers.likes !== undefined && (
                  <span className="ml-3 whitespace-nowrap">
                    <strong className="font-semibold">{compact.format(numbers.likes)}</strong> {numbers.likes === 1 ? "like" : "likes"}
                  </span>
                )}
              </>
            ) : (
              <span className="text-muted">Not found on YouTube</span>
            )}
          </p>
        )}
        <ul className="mt-2 flex flex-wrap gap-2">
          {video.results.map((r) => {
            const ok = r.status === "posted";
            const cls = cx(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap",
              ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700",
            );
            return (
              <li key={r.channel}>
                {ok && r.url ? (
                  <a href={r.url} target="_blank" rel="noreferrer" className={cx(cls, "hover:bg-emerald-100")}>
                    <PlatformIcon channel={r.channel} size={14} />
                    {CHANNEL_LABEL[r.channel]} ↗
                  </a>
                ) : (
                  <span className={cls} title={r.error}>
                    <PlatformIcon channel={r.channel} size={14} />
                    {CHANNEL_LABEL[r.channel]} {ok ? "✓" : "failed"}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </li>
  );
}

const PAGE = 15;

/** Every video that has been posted, newest first, grouped by day, with a filter per platform. */
export default function PostedTab({ videos, onOpen }: { videos: AdminVideo[]; onOpen: (id: string) => void }) {
  const [filter, setFilter] = useState<Channel | "all">("all");
  const [shown, setShown] = useState(PAGE);
  const [stats, setStats] = useState<Stats | null>(null);
  const [statsError, setStatsError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(
    () =>
      api<{ stats?: Stats }>("/api/admin/youtube/stats")
        .catch(() => ({ stats: undefined, error: "Network problem while loading views and likes." }))
        .then((data) => {
          if (data.stats) setStats(data.stats);
          setStatsError(data.error ?? "");
          setLoading(false);
        }),
    [],
  );
  const hasYouTube = videos.some((v) => v.results.some((r) => r.channel === "youtube" && r.status === "posted"));
  useEffect(() => {
    if (hasYouTube) void loadStats();
  }, [hasYouTube, loadStats]);

  const when = (v: AdminVideo) => v.publishedAt ?? v.createdAt;
  const posted = videos.filter((v) => v.status === "published").sort((a, b) => when(b).localeCompare(when(a)));
  const failed = videos.filter((v) => v.status === "failed");
  const list = filter === "all" ? posted : posted.filter((v) => v.results.some((r) => r.channel === filter && r.status === "posted"));
  const visible = list.slice(0, shown);
  const count = (c: Channel) => posted.filter((v) => v.results.some((r) => r.channel === c && r.status === "posted")).length;

  const groups = visible.reduce<{ day: string; items: AdminVideo[] }[]>((acc, v) => {
    const day = fmtDay(when(v));
    const last = acc[acc.length - 1];
    if (last?.day === day) last.items.push(v);
    else acc.push({ day, items: [v] });
    return acc;
  }, []);

  const pill = (on: boolean) =>
    cx("rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition", on ? "bg-ink-black text-white" : "bg-white text-ink shadow-card hover:bg-black/5");

  return (
    <div className="space-y-8">
      <PageHeading lead="Posted" accent="videos." sub="Everything that has gone out, with the day and time it was posted and a link to each post." />

      {failed.length > 0 && (
        <section>
          <h2 className="font-heading text-xl font-semibold text-red-700">Needs attention</h2>
          <ul className="mt-3 space-y-3">
            {failed.map((v) => (
              <PostedRow key={v.id} video={v} onOpen={onOpen} stats={stats} />
            ))}
          </ul>
        </section>
      )}

      <section>
        {hasYouTube && (
          <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span role="status" className={statsError ? "text-red-700" : "text-muted"}>
              {loading ? "Loading views and likes from YouTube…" : statsError || "Views and likes are from YouTube."}
            </span>
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setLoading(true);
                void loadStats();
              }}
              className="font-medium text-brand hover:underline disabled:opacity-50"
            >
              Refresh
            </button>
          </div>
        )}
        <div className="fk-no-scrollbar -mx-3 -mt-2 flex gap-2 overflow-x-auto px-3 pt-2 pb-6 -mb-4">
          <button type="button" onClick={() => { setFilter("all"); setShown(PAGE); }} className={pill(filter === "all")}>
            All ({posted.length})
          </button>
          {CHANNELS.map((c) => (
            <button key={c} type="button" onClick={() => { setFilter(c); setShown(PAGE); }} className={cx(pill(filter === c), "inline-flex items-center gap-2")}>
              <PlatformIcon channel={c} size={16} />
              {CHANNEL_LABEL[c]} ({count(c)})
            </button>
          ))}
        </div>

        {groups.length === 0 ? (
          <p className="mt-4 rounded-3xl bg-white p-8 text-center text-muted shadow-card">
            {posted.length === 0 ? "Nothing has been posted yet. Posted videos will show up here." : "No posted videos on this platform yet."}
          </p>
        ) : (
          <div className="mt-5 space-y-6">
            {groups.map((g) => (
              <div key={g.day}>
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-brand">
                  <span className="size-2 rounded-full bg-brand" aria-hidden />
                  {g.day}
                </p>
                <ul className="space-y-3 border-l-2 border-brand/15 pl-4 sm:pl-5">
                  {g.items.map((v) => (
                    <PostedRow key={v.id} video={v} onOpen={onOpen} stats={stats} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {list.length > shown && (
          <div className="mt-6 text-center">
            <button type="button" onClick={() => setShown((n) => n + PAGE)} className="rounded-full border border-black/15 bg-white px-6 py-2.5 font-medium hover:bg-black/5">
              Show more ({list.length - shown} left)
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
