"use client";

import { useState } from "react";
import { CHANNELS, CHANNEL_LABEL, type AdminVideo, type Channel, type Connections } from "@/types/admin";
import { useConfirm } from "./overlay";
import { DateTimePicker } from "./pickers";
import { PostedRow } from "./PostedTab";
import { channelList, postToChannels, postingPlan } from "./posting";
import { Btn, PageHeading, PlatformDots, PlatformPicker, Thumb, api, cx, fmtDateTime, fmtDay } from "./ui";

interface Props {
  videos: AdminVideo[];
  connections: Connections;
  onChange: (video: AdminVideo) => void;
  onOpen: (id: string) => void;
  onNotice: (text: string, tone?: "ok" | "error" | "info") => void;
  onViewPosted: () => void;
}

/** Default: tomorrow 10:00 in the browser's time zone. */
function tomorrowAt10(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function ScheduleTab({ videos, connections, onChange, onOpen, onNotice, onViewPosted }: Props) {
  const confirm = useConfirm();
  const free = videos.filter((v) => v.status === "draft" || v.status === "failed");
  const [pickedId, setPickedId] = useState<string>("");
  const [channels, setChannels] = useState<Channel[]>(() => CHANNELS.filter((c) => connections[c].connected));
  const [short, setShort] = useState(false);
  const [when, setWhen] = useState(tomorrowAt10);
  const [busy, setBusy] = useState("");

  const picked = free.find((v) => v.id === pickedId);
  const upcoming = videos.filter((v) => v.status === "scheduled" || v.status === "publishing").sort((a, b) => (a.scheduledAt ?? "").localeCompare(b.scheduledAt ?? ""));
  const postedAt = (v: AdminVideo) => v.publishedAt ?? v.createdAt;
  const allPosted = videos.filter((v) => v.status === "published").sort((a, b) => postedAt(b).localeCompare(postedAt(a)));
  const recent = allPosted.slice(0, 3);
  const failed = videos.filter((v) => v.status === "failed");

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
    setBusy("Scheduling…");
    const data = await api<{ video: AdminVideo }>(`/api/admin/videos/${picked.id}`, {
      method: "PATCH",
      body: JSON.stringify({ channels, youtubeShort: short, scheduledAt: new Date(when).toISOString() }),
    });
    setBusy("");
    if (data.error || !data.video) return onNotice(data.error ?? "Could not schedule.", "error");
    onChange(data.video);
    setPickedId("");
    onNotice(`Scheduled for ${fmtDateTime(data.video.scheduledAt)}. It will post by itself.`);
  }

  async function publishNow() {
    if (!picked) return onNotice("Choose a video to publish.", "error");
    if (!channels.length) return onNotice("Choose at least one platform.", "error");
    const { todo, missing } = postingPlan(picked, channels, connections);
    if (!todo.length) return onNotice("That video is already posted to these platforms.", "error");
    if (missing.length) return onNotice(`${channelList(missing)} not connected. Add the keys in Sanity → Admin settings.`, "error");
    const r = await confirm({ title: "Post this video now?", body: `“${picked.title || picked.fileName}” will be posted to ${channelList(todo)} right away.`, confirmLabel: "Post now" });
    if (!r.ok) return;
    setBusy("Saving…");
    try {
      const saved = await api<{ video: AdminVideo }>(`/api/admin/videos/${picked.id}`, {
        method: "PATCH",
        body: JSON.stringify({ channels, youtubeShort: short, scheduledAt: null }),
      });
      if (saved.error || !saved.video) return onNotice(saved.error ?? "Could not save.", "error");
      onChange(saved.video);
      const failed = await postToChannels(picked.id, todo, (c) => setBusy(`Posting to ${CHANNEL_LABEL[c]}…`), onChange);
      if (failed.length) onNotice(failed.join(" · "), "error");
      else {
        onNotice(`Posted to ${channelList(todo)}.`);
        setPickedId("");
      }
    } finally {
      setBusy("");
    }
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
          <ul className="fk-no-scrollbar -mx-2 mt-4 flex gap-3 overflow-x-auto px-2 pt-1 pb-6 -mb-3">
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

        <h2 className="mt-7 font-heading text-xl font-semibold text-ink-black">3. Post it</h2>
        <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="w-full lg:max-w-md">
            <p className="mb-1.5 text-sm font-medium text-ink">Schedule for</p>
            <DateTimePicker label="Date and time" value={when} onChange={setWhen} />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Btn onClick={() => void schedule()} loading={busy === "Scheduling…"} disabled={busy !== "" || !picked || !channels.length || !when} className="sm:flex-1">
              {picked ? "Schedule it" : "Choose a video first"}
            </Btn>
            <Btn variant="dark" onClick={() => void publishNow()} disabled={busy !== "" || !picked || !channels.length} className="sm:flex-1">
              Publish now
            </Btn>
          </div>
        </div>
        {busy && busy !== "Scheduling…" && (
          <p role="status" className="mt-4 flex items-center gap-2 text-sm font-medium text-brand">
            <span className="size-2 animate-pulse rounded-full bg-brand" aria-hidden />
            {busy} This can take a minute, please keep this page open.
          </p>
        )}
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

      {failed.length > 0 && (
        <section>
          <h2 className="font-heading text-2xl font-semibold text-red-700">Needs attention</h2>
          <ul className="mt-4 space-y-3">
            {failed.map((v) => (
              <PostedRow key={v.id} video={v} onOpen={onOpen} />
            ))}
          </ul>
        </section>
      )}

      <section>
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-heading text-2xl font-semibold text-ink-black">Recently posted</h2>
          {allPosted.length > 0 && (
            <button type="button" onClick={onViewPosted} className="shrink-0 rounded-full px-1 py-1 text-[15px] font-medium whitespace-nowrap text-brand hover:underline">
              View all ({allPosted.length}) →
            </button>
          )}
        </div>
        {recent.length === 0 ? (
          <p className="mt-4 rounded-3xl bg-white p-8 text-center text-muted shadow-card">Nothing posted yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {recent.map((v) => (
              <PostedRow key={v.id} video={v} onOpen={onOpen} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
