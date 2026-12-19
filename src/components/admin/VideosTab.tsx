"use client";

import { useRef, useState, type DragEvent } from "react";
import type { AdminVideo, Connections, VideoStatus } from "@/types/admin";
import { uploadVideo, type UploadTicket } from "./upload";
import { Btn, PageHeading, PlatformDots, StatusBadge, Thumb, cx, fmtDateTime, fmtDuration } from "./ui";

interface Job {
  key: string;
  name: string;
  progress: number;
  error?: string;
}

type Filter = "all" | VideoStatus;
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "draft", label: "Drafts" },
  { id: "scheduled", label: "Scheduled" },
  { id: "published", label: "Published" },
  { id: "failed", label: "Needs attention" },
];

interface Props {
  videos: AdminVideo[];
  connections: Connections;
  onAdded: (video: AdminVideo) => void;
  onOpen: (id: string) => void;
  onNotice: (text: string, tone?: "ok" | "error") => void;
}

export default function VideosTab({ videos, connections, onAdded, onOpen, onNotice }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function handleFiles(list: FileList | File[]) {
    const files = [...list].filter((f) => f.type.startsWith("video/") || /\.(mp4|mov|m4v|webm|mkv)$/i.test(f.name));
    if (!files.length) return onNotice("Choose video files (MP4 or MOV).", "error");

    const sigRes = await fetch("/api/admin/upload-signature", { method: "POST" });
    const ticket = (await sigRes.json().catch(() => ({}))) as UploadTicket & { error?: string };
    if (!sigRes.ok) return onNotice(ticket.error ?? "Uploading is not set up.", "error");

    const batch = files.map((file) => ({ file, key: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}` }));
    setJobs((cur) => [...cur, ...batch.map(({ file, key }) => ({ key, name: file.name, progress: 0 }))]);
    const patch = (key: string, p: Partial<Job>) => setJobs((cur) => cur.map((j) => (j.key === key ? { ...j, ...p } : j)));

    for (const { file, key } of batch) {
      try {
        const up = await uploadVideo(file, ticket, (progress) => patch(key, { progress }));
        const res = await fetch("/api/admin/videos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileName: file.name, publicId: up.public_id, videoUrl: up.secure_url, bytes: up.bytes, duration: up.duration, width: up.width, height: up.height }),
        });
        const data = (await res.json().catch(() => ({}))) as { video?: AdminVideo; error?: string };
        if (!res.ok || !data.video) throw new Error(data.error ?? "Could not save the video.");
        onAdded(data.video);
        setJobs((cur) => cur.filter((j) => j.key !== key));
      } catch (error) {
        patch(key, { error: error instanceof Error ? error.message : "Upload failed." });
      }
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) void handleFiles(e.dataTransfer.files);
  }

  const shown = videos.filter((v) => filter === "all" || v.status === filter);
  const count = (f: Filter) => (f === "all" ? videos.length : videos.filter((v) => v.status === f).length);
  const uploadsOff = !connections.uploads;

  return (
    <div className="space-y-8">
      <PageHeading lead="Your" accent="video library." sub="Upload all your videos once. Open any video to write its caption, choose platforms, schedule it or post it now." />

      <section
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cx(
          "flex flex-col items-center gap-4 rounded-[2rem] border-2 border-dashed px-6 py-9 text-center transition sm:flex-row sm:text-left",
          dragging ? "border-brand bg-brand/8" : "border-brand/30 bg-brand/[0.04]",
        )}
      >
        <span className="grid size-16 shrink-0 place-items-center rounded-full bg-white text-brand shadow-card" aria-hidden>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 16V4m0 0L7 9m5-5 5 5M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
          </svg>
        </span>
        <div className="flex-1">
          <p className="font-heading text-xl font-semibold text-ink-black">Drop videos here</p>
          <p className="text-[15px] text-muted">Select as many as you like. MP4 or MOV; vertical 9:16 is best for Reels and Shorts.</p>
          {uploadsOff && <p className="mt-1 text-sm text-red-700">Cloudinary keys are missing on the server, so uploads are off.</p>}
        </div>
        <Btn onClick={() => input.current?.click()} disabled={uploadsOff}>
          Choose videos
        </Btn>
        <input
          ref={input}
          type="file"
          accept="video/*,.mp4,.mov,.m4v,.webm"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files?.length) void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </section>

      {jobs.length > 0 && (
        <ul className="space-y-3 rounded-3xl bg-white p-5 shadow-card">
          {jobs.map((j) => (
            <li key={j.key} className="text-sm">
              <div className="flex justify-between gap-3">
                <span className="truncate font-medium">{j.name}</span>
                <span className={j.error ? "text-red-700" : "text-muted"}>{j.error ? "failed" : `${Math.round(j.progress * 100)}%`}</span>
              </div>
              {j.error ? (
                <div className="mt-1 flex items-center gap-3 text-red-700">
                  <span className="flex-1">{j.error}</span>
                  <button type="button" className="underline" onClick={() => setJobs((cur) => cur.filter((x) => x.key !== j.key))}>
                    Dismiss
                  </button>
                </div>
              ) : (
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-brand/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand to-brand-sky transition-[width]" style={{ width: `${j.progress * 100}%` }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <div>
        <nav className="flex flex-wrap gap-2" aria-label="Filter videos">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={cx("rounded-full px-4 py-2 text-sm transition", filter === f.id ? "bg-ink-black text-white" : "bg-white text-muted shadow-card hover:text-ink")}
            >
              {f.label} <span className="opacity-60">{count(f.id)}</span>
            </button>
          ))}
        </nav>

        {shown.length === 0 ? (
          <p className="mt-5 rounded-3xl bg-white p-10 text-center text-muted shadow-card">
            {videos.length === 0 ? "No videos yet. Drop your first one above." : "No videos in this view."}
          </p>
        ) : (
          <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {shown.map((v) => (
              <li key={v.id}>
                <button type="button" onClick={() => onOpen(v.id)} className="group block w-full rounded-3xl bg-white p-2.5 text-left shadow-card transition hover:-translate-y-1 hover:shadow-[0_14px_40px_rgb(18_86_255/0.18)]">
                  <div className="relative">
                    <Thumb video={v} />
                    <span className="absolute top-2 left-2">
                      <StatusBadge status={v.status} />
                    </span>
                    {v.duration > 0 && <span className="absolute right-2 bottom-2 rounded-full bg-ink-black/70 px-2 py-0.5 text-xs text-white">{fmtDuration(v.duration)}</span>}
                  </div>
                  <div className="space-y-1.5 px-1.5 pt-3 pb-1.5">
                    <p className="line-clamp-2 min-h-[2.75rem] text-[15px] leading-[1.35] font-semibold text-ink-black">{v.title || v.fileName}</p>
                    <div className="flex items-center justify-between gap-2">
                      <PlatformDots video={v} />
                      {v.status === "scheduled" && <span className="truncate text-xs text-muted">{fmtDateTime(v.scheduledAt)}</span>}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
