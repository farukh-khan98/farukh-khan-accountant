"use client";

import { useRef, useState } from "react";
import { CHANNEL_LABEL, type AdminVideo, type Channel, type Connections } from "@/types/admin";
import { Modal, useConfirm } from "./overlay";
import { DateTimePicker } from "./pickers";
import { channelList, postToChannels, postingPlan } from "./posting";
import { cx, Btn, PlatformPicker, StatusBadge, api, fieldClass, fmtDateTime, fmtDuration, fmtSize, toLocalInput } from "./ui";

interface Props {
  video: AdminVideo;
  connections: Connections;
  onChange: (video: AdminVideo) => void;
  onDeleted: (id: string) => void;
  onNotice: (text: string, tone?: "ok" | "error" | "info") => void;
  onClose: () => void;
}

/** Pop-up to edit one video: preview, text, platforms, schedule, publish now, delete. */
export default function VideoDetail({ video, connections, onChange, onDeleted, onNotice, onClose }: Props) {
  const confirm = useConfirm();
  const [viewing, setViewing] = useState(false);
  const preview = useRef<HTMLVideoElement>(null);
  const [title, setTitle] = useState(video.title);
  const [caption, setCaption] = useState(video.caption);
  const [tags, setTags] = useState(video.tags.join(", "));
  const [channels, setChannels] = useState<Channel[]>(video.channels);
  const [short, setShort] = useState(video.youtubeShort);
  const [when, setWhen] = useState(toLocalInput(video.scheduledAt));
  const [busy, setBusy] = useState("");

  const locked = video.status === "publishing" || busy !== "";
  const posted = new Set(video.results.filter((r) => r.status === "posted").map((r) => r.channel));
  const tagList = () => tags.split(/[,\s]+/).map((t) => t.replace(/^#/, "").trim()).filter(Boolean);
  const name = title.trim() || video.fileName;

  // Unsaved edits? Then closing by accident (outside click, Escape) asks first.
  const dirty =
    title.trim() !== video.title ||
    caption !== video.caption ||
    tagList().join(",") !== video.tags.join(",") ||
    short !== video.youtubeShort ||
    [...channels].sort().join() !== [...video.channels].sort().join();

  async function requestClose() {
    if (busy) return;
    if (dirty) {
      const r = await confirm({ title: "Discard your changes?", body: "You edited this video but did not save.", confirmLabel: "Discard", cancelLabel: "Keep editing", danger: true });
      if (!r.ok) return;
    }
    onClose();
  }

  async function save(extra: Record<string, unknown> = {}): Promise<AdminVideo | null> {
    const data = await api<{ video: AdminVideo }>(`/api/admin/videos/${video.id}`, {
      method: "PATCH",
      body: JSON.stringify({ title, caption, tags: tagList(), channels, youtubeShort: short, ...extra }),
    });
    if (data.error || !data.video) {
      onNotice(data.error ?? "Could not save.", "error");
      return null;
    }
    onChange(data.video);
    return data.video;
  }

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    try {
      await fn();
    } catch (error) {
      onNotice(error instanceof Error ? error.message : "Something went wrong.", "error");
    } finally {
      setBusy("");
    }
  }

  const saveOnly = () =>
    run("Saving…", async () => {
      if (await save()) onNotice("Changes saved.");
    });

  const schedule = () =>
    run("Scheduling…", async () => {
      if (!when) return onNotice("Pick a date and time first.", "error");
      const saved = await save({ scheduledAt: new Date(when).toISOString() });
      if (saved) onNotice(`Scheduled for ${fmtDateTime(saved.scheduledAt)}. It will post by itself.`);
    });

  const unschedule = () =>
    run("Saving…", async () => {
      setWhen("");
      if (await save({ scheduledAt: null })) onNotice("Taken off the schedule.");
    });

  async function publishNow() {
    const { todo, missing } = postingPlan(video, channels, connections);
    if (!todo.length) return onNotice("Choose at least one platform that has not posted yet.", "error");
    if (missing.length) return onNotice(`${channelList(missing)} not connected. Add the keys in Sanity → Admin settings.`, "error");
    const r = await confirm({ title: "Post this video now?", body: `“${name}” will be posted to ${channelList(todo)} right away.`, confirmLabel: "Post now" });
    if (!r.ok) return;
    await run("Publishing…", async () => {
      if (!(await save({ scheduledAt: null }))) return;
      const failed = await postToChannels(video.id, todo, (c) => setBusy(`Posting to ${CHANNEL_LABEL[c]}…`), onChange);
      if (failed.length) onNotice(failed.join(" · "), "error");
      else onNotice(`Posted to ${channelList(todo)}.`);
    });
  }

  const onYouTube = video.results.some((r) => r.channel === "youtube" && r.status === "posted" && r.remoteId);
  async function remove() {
    const r = await confirm({
      title: "Delete this video?",
      body: "It is removed from the library and from storage. This cannot be undone. Posts on Instagram and Facebook stay where they are.",
      confirmLabel: "Delete",
      danger: true,
      checkbox: onYouTube ? { label: "Also delete it from YouTube", hint: "Removes the video from your channel too." } : undefined,
    });
    if (!r.ok) return;
    await run("Deleting…", async () => {
      const data = await api<{ ok?: boolean }>(`/api/admin/videos/${video.id}${r.checked ? "?youtube=1" : ""}`, { method: "DELETE" });
      if (data.error) {
        if (/reconnect youtube/i.test(data.error)) {
          const again = await confirm({
            title: "YouTube needs a new permission",
            body: "To delete videos from your channel, YouTube must be connected once more. Nothing was deleted. Reconnect, then try again.",
            confirmLabel: "Reconnect YouTube",
            cancelLabel: "Not now",
          });
          if (again.ok) window.open("/api/admin/youtube/auth", "_self");
          return;
        }
        return onNotice(data.error, "error");
      }
      onDeleted(video.id);
      onNotice(r.checked ? "Deleted, and removed from YouTube." : "Video deleted.");
      onClose();
    });
  }

  return (
    <Modal onClose={() => void requestClose()} dismissible={!busy} label="Edit video" panelClassName="max-w-4xl p-5 sm:p-7">
      <div>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={video.status} />
              {video.status === "scheduled" && <span className="text-sm text-muted">Posts {fmtDateTime(video.scheduledAt)}</span>}
              {video.status === "published" && <span className="text-sm text-muted">Posted {fmtDateTime(video.publishedAt)}</span>}
            </div>
            <p className="mt-1 truncate text-xs text-muted">
              {video.fileName} · {video.duration ? `${fmtDuration(video.duration)} · ` : ""}
              {fmtSize(video.bytes)}
              {video.width ? ` · ${video.width}×${video.height}` : ""}
            </p>
          </div>
          <button type="button" onClick={() => void requestClose()} disabled={busy !== ""} aria-label="Close" className="grid size-10 place-items-center rounded-full bg-black/5 text-xl hover:bg-black/10 disabled:opacity-40">
            ×
          </button>
        </div>

        <div className="mt-5 grid gap-6 md:grid-cols-[240px_1fr]">
          {/* Stays in view while the form beside it scrolls (side-by-side layout only). */}
          <div className="mx-auto w-full max-w-[200px] md:sticky md:top-0 md:max-w-none md:self-start">
            <video ref={preview} src={video.videoUrl || undefined} poster={video.thumbnailUrl || undefined} controls preload="none" playsInline className="aspect-[9/16] w-full rounded-2xl bg-ink-black object-contain" />
            <Btn
              variant="soft"
              className="mt-3 w-full"
              disabled={!video.videoUrl}
              onClick={() => {
                preview.current?.pause();
                setViewing(true);
              }}
            >
              View full video
            </Btn>
          </div>

          <div className="min-w-0 space-y-4">
            <label className="block text-sm font-medium text-ink">
              Title
              <input className={`${fieldClass} mt-1.5`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Shown as the YouTube and Facebook title" maxLength={100} disabled={locked} />
            </label>
            <label className="block text-sm font-medium text-ink">
              Caption
              <textarea className={`${fieldClass} mt-1.5 min-h-28`} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="The text under the video" maxLength={2000} disabled={locked} />
            </label>
            <label className="block text-sm font-medium text-ink">
              Hashtags
              <input className={`${fieldClass} mt-1.5`} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="GST, TaxTips, Hisar" disabled={locked} />
            </label>

            <div>
              <p className="mb-2 text-sm font-medium text-ink">Post to</p>
              <PlatformPicker value={channels} onChange={setChannels} connections={connections} disabled={locked} short={short} onShort={setShort} />
            </div>

            {video.results.length > 0 && (
              <ul className="space-y-1.5 rounded-2xl bg-canvas p-4 text-sm">
                {video.results.map((r) => (
                  <li key={r.channel} className={r.status === "posted" ? "text-emerald-700" : "text-red-700"}>
                    <strong>{CHANNEL_LABEL[r.channel]}:</strong>{" "}
                    {r.status === "posted" ? (
                      r.url ? (
                        <a href={r.url} target="_blank" rel="noreferrer" className="underline">
                          posted, view it
                        </a>
                      ) : (
                        "posted"
                      )
                    ) : (
                      r.error || "failed"
                    )}
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-brand/5 p-4">
              <div className="min-w-[230px] flex-1 text-sm font-medium text-ink">
                <span className="mb-1.5 block">Schedule for</span>
                <DateTimePicker label="Schedule date and time" value={when} onChange={setWhen} disabled={locked || video.status === "published"} />
              </div>
              <Btn onClick={schedule} disabled={locked || !when || video.status === "published"}>
                {video.status === "scheduled" ? "Reschedule" : "Schedule"}
              </Btn>
              {video.status === "scheduled" && (
                <Btn variant="ghost" onClick={unschedule} disabled={locked}>
                  Unschedule
                </Btn>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-black/10 pt-4">
              <Btn variant="danger" onClick={() => void remove()} disabled={locked} loading={busy === "Deleting…"} className="max-sm:w-full">
                {busy === "Deleting…" ? "Deleting…" : "Delete"}
              </Btn>
              <span className="flex-1 max-sm:hidden" />
              <Btn variant="ghost" onClick={saveOnly} disabled={locked || !dirty} className="max-sm:flex-1">
                Save changes
              </Btn>
              <Btn variant="dark" onClick={() => void publishNow()} disabled={locked || (video.status === "published" && channels.every((c) => posted.has(c)))} className="max-sm:flex-1">
                {video.status === "failed" ? "Retry now" : "Publish now"}
              </Btn>
            </div>
            {((busy && busy !== "Deleting…") || video.status === "publishing") && <p className="text-sm font-medium text-brand">{busy || "Publishing… this can take a few minutes."}</p>}
          </div>
        </div>
      </div>
      {viewing && (
        <Modal onClose={() => setViewing(false)} label="Full video" layer="z-[70]" panelClassName={cx("p-3 sm:p-4", video.width > video.height ? "max-w-4xl" : "max-w-md")}>
          <div className="flex items-center justify-between gap-3 pb-3">
            <p className="min-w-0 truncate font-semibold text-ink-black">{video.title || video.fileName}</p>
            <button type="button" onClick={() => setViewing(false)} aria-label="Close video" className="grid size-10 shrink-0 place-items-center rounded-full bg-black/5 text-xl hover:bg-black/10">
              ×
            </button>
          </div>
          <video src={video.videoUrl} poster={video.thumbnailUrl || undefined} controls autoPlay playsInline className="mx-auto max-h-[78dvh] w-full rounded-2xl bg-ink-black object-contain" />
        </Modal>
      )}
    </Modal>
  );
}
