"use client";

import { useState } from "react";
import { CHANNELS, type AdminVideo, type Channel, type Connections } from "@/types/admin";
import { useConfirm } from "./overlay";
import { DateTimePicker } from "./pickers";
import { Select } from "./pickers";
import { Btn, PageHeading, PlatformPicker, Thumb, api, cx, fieldClass, fmtDateTime } from "./ui";

interface Props {
  videos: AdminVideo[];
  connections: Connections;
  onChanged: (videos: AdminVideo[]) => void;
  onDone: () => void;
  onNotice: (text: string, tone?: "ok" | "error") => void;
}

const FREQUENCIES = [
  { label: "Every day", hours: 24 },
  { label: "Every 2 days", hours: 48 },
  { label: "Every 3 days", hours: 72 },
  { label: "Every week", hours: 168 },
  { label: "Every 12 hours", hours: 12 },
  { label: "Custom", hours: 0 },
];

function tomorrowAt10(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AutomationTab({ videos, connections, onChanged, onDone, onNotice }: Props) {
  const confirm = useConfirm();
  const pool = videos.filter((v) => v.status !== "published" && v.status !== "publishing");
  const [order, setOrder] = useState<string[]>([]); // chosen video ids, in posting order
  const [channels, setChannels] = useState<Channel[]>(() => CHANNELS.filter((c) => connections[c].connected));
  const [short, setShort] = useState(false);
  const [start, setStart] = useState(tomorrowAt10);
  const [freq, setFreq] = useState(24);
  const [customDays, setCustomDays] = useState(1);
  const [busy, setBusy] = useState(false);

  const everyHours = freq === 0 ? Math.max(1, Math.round(customDays * 24)) : freq;
  const chosen = order.map((id) => pool.find((v) => v.id === id)).filter((v): v is AdminVideo => Boolean(v));
  const startMs = new Date(start).getTime();
  const plan = chosen.map((v, i) => ({ video: v, at: new Date(startMs + i * everyHours * 3_600_000).toISOString() }));

  const toggle = (id: string) => setOrder((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const move = (i: number, d: number) =>
    setOrder((cur) => {
      const next = [...cur];
      const j = i + d;
      if (j < 0 || j >= next.length) return cur;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  async function begin() {
    if (!chosen.length) return onNotice("Choose at least one video.", "error");
    if (!channels.length) return onNotice("Choose at least one platform.", "error");
    if (Number.isNaN(startMs)) return onNotice("Pick a start date and time.", "error");
    const replaced = chosen.filter((v) => v.status === "scheduled").length;
    if (replaced) {
      const r = await confirm({ title: "Replace existing times?", body: `${replaced} of these videos are already scheduled. Their times will be replaced.`, confirmLabel: "Replace and start" });
      if (!r.ok) return;
    }
    setBusy(true);
    const data = await api<{ videos: AdminVideo[] }>("/api/admin/automation", {
      method: "POST",
      body: JSON.stringify({ videoIds: order, channels, youtubeShort: short, start: new Date(start).toISOString(), everyHours }),
    });
    setBusy(false);
    if (data.error || !data.videos) return onNotice(data.error ?? "Could not start the automation.", "error");
    onChanged(data.videos);
    setOrder([]);
    onNotice(`Automation started: ${data.videos.length} video${data.videos.length === 1 ? "" : "s"} scheduled. See them in the Schedule tab.`);
    onDone();
  }

  const step = "font-heading text-xl font-semibold text-ink-black";

  return (
    <div className="space-y-8">
      <PageHeading lead="Post on" accent="autopilot." sub="Choose several videos and a rhythm, for example one video a day for 7 days. We schedule them all in one go." />

      <section className="rounded-[2rem] bg-white p-5 shadow-card sm:p-7">
        <h2 className={step}>1. Pick the videos</h2>
        <p className="mt-1 text-sm text-muted">Tap in the order you want them posted. The number shows the order.</p>
        {pool.length === 0 ? (
          <p className="mt-4 text-muted">No videos available. Upload some in the Videos tab.</p>
        ) : (
          <>
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn variant="soft" onClick={() => setOrder(pool.filter((v) => v.status === "draft").map((v) => v.id))}>
                Select all drafts
              </Btn>
              <Btn variant="ghost" onClick={() => setOrder([])} disabled={!order.length}>
                Clear
              </Btn>
            </div>
            <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
              {pool.map((v) => {
                const n = order.indexOf(v.id);
                return (
                  <li key={v.id}>
                    <button
                      type="button"
                      onClick={() => toggle(v.id)}
                      aria-pressed={n !== -1}
                      className={cx("relative block w-full rounded-2xl border-2 p-1 text-left transition", n !== -1 ? "border-brand shadow-[0_8px_20px_rgb(18_86_255/0.2)]" : "border-transparent hover:border-black/15")}
                    >
                      <Thumb video={v} />
                      {n !== -1 && <span className="absolute top-2 left-2 grid size-7 place-items-center rounded-full bg-brand text-sm font-semibold text-white shadow-btn">{n + 1}</span>}
                      {v.status === "scheduled" && <span className="absolute top-2 right-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">scheduled</span>}
                      <span className="mt-1 block line-clamp-1 px-1 text-xs font-medium">{v.title || v.fileName}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      <section className="rounded-[2rem] bg-white p-5 shadow-card sm:p-7">
        <h2 className={step}>2. Pick the platforms</h2>
        <div className="mt-3">
          <PlatformPicker value={channels} onChange={setChannels} connections={connections} short={short} onShort={setShort} />
        </div>
      </section>

      <section className="rounded-[2rem] bg-white p-5 shadow-card sm:p-7">
        <h2 className={step}>3. Pick the rhythm</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="text-sm font-medium text-ink">
            <span className="mb-1.5 block">First video goes out</span>
            <DateTimePicker label="First video date and time" value={start} onChange={setStart} />
          </div>
          <div className="text-sm font-medium text-ink">
            <span className="mb-1.5 block">Then</span>
            <Select label="How often" value={freq} onChange={setFreq} options={FREQUENCIES.map((f) => ({ value: f.hours, label: f.label }))} />
          </div>
          {freq === 0 && (
            <label className="text-sm font-medium text-ink">
              Number of days between videos
              <input type="number" min={0.5} max={90} step={0.5} value={customDays} onChange={(e) => setCustomDays(Number(e.target.value))} className={`${fieldClass} mt-1.5`} />
            </label>
          )}
        </div>
      </section>

      <section className="rounded-[2rem] bg-ink-black p-5 text-white sm:p-7">
        <h2 className="font-heading text-xl font-semibold">Your plan</h2>
        {chosen.length === 0 ? (
          <p className="mt-2 text-white/70">Choose videos above to see the plan.</p>
        ) : (
          <ol className="mt-4 space-y-2">
            {plan.map((p, i) => (
              <li key={p.video.id} className="flex items-center gap-2.5 rounded-2xl bg-white/8 p-2 sm:gap-3 sm:pr-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-sm font-semibold sm:size-8">{i + 1}</span>
                <Thumb video={p.video} className="hidden w-9 shrink-0 rounded-lg sm:block" />
                                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 block leading-snug font-medium sm:truncate">{p.video.title || p.video.fileName}</span>
                  <span className="block text-sm text-white/70">{fmtDateTime(p.at)}</span>
                </span>
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier" className="grid size-8 place-items-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30">
                  ↑
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === chosen.length - 1} aria-label="Move later" className="grid size-8 place-items-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30">
                  ↓
                </button>
                <button type="button" onClick={() => toggle(p.video.id)} aria-label="Remove" className="grid size-8 place-items-center rounded-full bg-white/10 hover:bg-white/20">
                  ×
                </button>
              </li>
            ))}
          </ol>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Btn onClick={begin} disabled={busy || !chosen.length || !channels.length} className="max-sm:w-full">
            {busy ? "Starting…" : `Start automation${chosen.length ? ` (${chosen.length} video${chosen.length === 1 ? "" : "s"})` : ""}`}
          </Btn>
          {chosen.length > 0 && <span className="text-sm text-white/70">Finishes {fmtDateTime(plan[plan.length - 1].at)}</span>}
        </div>
      </section>
    </div>
  );
}
