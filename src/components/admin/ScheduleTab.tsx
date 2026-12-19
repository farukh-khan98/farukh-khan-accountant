"use client";

import { useState } from "react";
import { CHANNELS, CHANNEL_LABEL, type AdminVideo, type Channel, type Connections } from "@/types/admin";
import { DateTimePicker } from "./pickers";
import { Btn, PageHeading, PlatformDots, PlatformPicker, StatusBadge, Thumb, api, cx, fmtDateTime, fmtDay } from "./ui";

interface Props {
  videos: AdminVideo[];
  connections: Connections;
  onChange: (video: AdminVideo) => void;
  onOpen: (id: string) => void;
  onNotice: (text: string, tone?: "ok" | "error") => void;
}

/** Default: tomorrow 10:00 in the browser's time zone. */
function tomorrowAt10(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function ScheduleTab({ videos, connections, onChange, onOpen, onNotice }: Props) {
  const free = videos.filter((v) => v.status === "draft" || v.status === "failed");
  const [pickedId, setPickedId] = useState<string>("");
  const [channels, setChannels] = useState<Channel[]>(() => CHANNELS.filter((c) => connections[c].connected));
  const [short, setShort] = useState(false);
  const [when, setWhen] = useState(tomorrowAt10);
  const [busy, setBusy] = useState(false);

  const picked = free.find((v) => v.id === pickedId);
  const upcoming = videos.filter((v) => v.status === "scheduled" || v.status === "publishing").sort((a, b) => (a.scheduledAt ?? "").localeCompare(b.scheduledAt ?? ""));
  const done = videos
    .filter((v) => v.status === "published" || v.status === "failed")
    .sort((a, b) => (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt))
    .slice(0, 8);

  const groups = upcoming.reduce<{ day: string; items: AdminVideo[] }[]>((acc, v) => {
    const day = v.scheduledAt ? fmtDay(v.scheduledAt) : "Posting now";
    const last = acc[acc.length - 1];
    if (last?.day === day) last.items.push(v);
    else acc.push({ day, items: [v] });
    return acc;
  }, []);

  async function schedule() {
    if (!picked) return onNotice("Choose a video to schedule.", "error");
    if (!channels.length) return onNotice("Choose at least one platform.", "error");
    setBusy(true);
    const data = await api<{ video: AdminVideo }>(`/api/admin/videos/${picked.id}`, {
      method: "PATCH",
      body: JSON.stringify({ channels, youtubeShort: short, scheduledAt: new Date(when).toISOString() }),
    });
    setBusy(false);
    if (data.error || !data.video) return onNotice(data.error ?? "Could not schedule.", "error");
    onChange(data.video);
    setPickedId("");
    onNotice(`Scheduled for ${fmtDateTime(data.video.scheduledAt)}.`);
  }

  async function unschedule(v: AdminVideo) {
    const data = await api<{ video: AdminVideo }>(`/api/admin/videos/${v.id}`, { method: "PATCH", body: JSON.stringify({ scheduledAt: null }) });
    if (data.error || !data.video) return onNotice(data.error ?? "Could not unschedule.", "error");
    onChange(data.video);
    onNotice("Moved back to your library as a draft.");
  }

  return (
    <div className="space-y-8">
      <PageHeading lead="Schedule" accent="a post." sub="Pick a video, choose where it goes and when. It posts by itself at that time, even if this page is closed." />

      <section className="rounded-[2rem] bg-white p-5 shadow-card sm:p-7">
        <h2 className="font-heading text-xl font-semibold text-ink-black">1. Choose a video</h2>
        {free.length === 0 ? (
          <p className="mt-3 text-muted">No unscheduled videos. Upload some in the Videos tab.</p>
        ) : (
          <ul className="-mx-1 mt-4 flex gap-3 overflow-x-auto px-1 pb-3">
            {free.map((v) => (
              <li key={v.id} className="w-28 shrink-0">
                <button
                  type="button"
                  onClick={() => setPickedId(v.id)}
                  aria-pressed={pickedId === v.id}
                  className={cx("block w-full rounded-2xl border-2 p-1 text-left transition", pickedId === v.id ? "border-brand shadow-[0_8px_20px_rgb(18_86_255/0.2)]" : "border-transparent hover:border-black/15")}
                >
                  <Thumb video={v} />
                  <span className="mt-1.5 block line-clamp-2 px-1 text-xs leading-snug font-medium">{v.title || v.fileName}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <h2 className="mt-7 font-heading text-xl font-semibold text-ink-black">2. Choose platforms</h2>
        <div className="mt-3">
          <PlatformPicker value={channels} onChange={setChannels} connections={connections} short={short} onShort={setShort} />
        </div>

        <h2 className="mt-7 font-heading text-xl font-semibold text-ink-black">3. Pick the time</h2>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <div className="w-full sm:max-w-sm sm:flex-1">
            <DateTimePicker label="Date and time" value={when} onChange={setWhen} />
          </div>
          <Btn onClick={schedule} disabled={busy || !picked || !channels.length || !when}>
            {busy ? "Scheduling…" : picked ? "Schedule this video" : "Choose a video first"}
          </Btn>
        </div>
      </section>

      <section>
        <h2 className="font-heading text-2xl font-semibold text-ink-black">Coming up</h2>
        {groups.length === 0 ? (
          <p className="mt-3 rounded-3xl bg-white p-8 text-center text-muted shadow-card">Nothing scheduled yet.</p>
        ) : (
          <div className="mt-4 space-y-6">
            {groups.map((g) => (
              <div key={g.day}>
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-brand">
                  <span className="size-2 rounded-full bg-brand" aria-hidden />
                  {g.day}
                </p>
                <ul className="space-y-3 border-l-2 border-brand/15 pl-5">
                  {g.items.map((v) => (
                    <li key={v.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl bg-white p-3 shadow-card">
                      <Thumb video={v} className="w-14 shrink-0 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-ink-black">{v.title || v.fileName}</p>
                        <p className="text-sm text-muted">{v.status === "publishing" ? "Posting now…" : new Date(v.scheduledAt ?? "").toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</p>
                        <div className="mt-1">
                          <PlatformDots video={v} />
                        </div>
                      </div>
                      <div className="flex w-full gap-2 sm:w-auto">
                        <Btn variant="ghost" onClick={() => onOpen(v.id)} className="flex-1 sm:flex-none">
                          Edit
                        </Btn>
                        <Btn variant="ghost" onClick={() => void unschedule(v)} disabled={v.status === "publishing"} className="flex-1 sm:flex-none">
                          Unschedule
                        </Btn>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {done.length > 0 && (
        <section>
          <h2 className="font-heading text-2xl font-semibold text-ink-black">Recently posted</h2>
          <ul className="mt-4 space-y-3">
            {done.map((v) => (
              <li key={v.id}>
                <button type="button" onClick={() => onOpen(v.id)} className="flex w-full items-center gap-4 rounded-3xl bg-white p-3 text-left shadow-card transition hover:shadow-[0_14px_40px_rgb(18_86_255/0.15)]">
                  <Thumb video={v} className="w-12 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink-black">{v.title || v.fileName}</p>
                    <p className="truncate text-sm text-muted">
                      {v.results.map((r) => `${CHANNEL_LABEL[r.channel]} ${r.status === "posted" ? "✓" : "✗"}`).join("  ·  ")}
                    </p>
                  </div>
                  <StatusBadge status={v.status} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
