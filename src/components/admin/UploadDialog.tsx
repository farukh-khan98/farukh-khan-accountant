"use client";

import { useEffect, useRef, useState } from "react";
import type { AdminVideo } from "@/types/admin";
import CropDialog from "./CropDialog";
import { Modal, useConfirm } from "./overlay";
import { uploadImage, uploadVideo, type UploadTicket } from "./upload";
import { Btn, CheckIcon, cx, fieldClass } from "./ui";

interface Item {
  key: string;
  file: File;
  title: string;
  caption: string;
  progress: number;
  publicId?: string;
  videoUrl?: string;
  bytes?: number;
  duration?: number;
  width?: number;
  height?: number;
  error?: string;
  thumbUrl?: string;
  thumbBusy?: boolean;
  thumbError?: string;
}

const autoFrame = (cloud: string, publicId: string) => `https://res.cloudinary.com/${cloud}/video/upload/so_1,w_480,c_limit,f_jpg,q_auto/${publicId}.jpg`;
const fmtMb = (n: number) => `${Math.max(1, Math.round(n / 1048576))} MB`;

/** YouTube-style "details" step shown right after choosing videos: title, description and thumbnail while the upload runs. */
export default function UploadDialog({
  files,
  ticket,
  onAdded,
  onClose,
  onNotice,
}: {
  files: File[];
  ticket: UploadTicket;
  onAdded: (video: AdminVideo) => void;
  onClose: () => void;
  onNotice: (text: string, tone?: "ok" | "error") => void;
}) {
  const confirm = useConfirm();
  const [items, setItems] = useState<Item[]>(() =>
    files.map((file) => ({ key: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`, file, title: file.name.replace(/\.[^.]+$/, "").slice(0, 100), caption: "", progress: 0 })),
  );
  const [saving, setSaving] = useState(false);
  const [cropping, setCropping] = useState<{ key: string; file: File } | null>(null);
  const alive = useRef(true);
  const picker = useRef<HTMLInputElement>(null);
  const pickFor = useRef<string>("");

  const patch = (key: string, p: Partial<Item>) => setItems((cur) => cur.map((i) => (i.key === key ? { ...i, ...p } : i)));

  useEffect(() => {
    alive.current = true;
    const keys = items.map((i) => ({ key: i.key, file: i.file }));
    (async () => {
      for (const { key, file } of keys) {
        if (!alive.current) return;
        try {
          const up = await uploadVideo(file, ticket, (progress) => alive.current && patch(key, { progress }));
          if (alive.current) patch(key, { progress: 1, publicId: up.public_id, videoUrl: up.secure_url, bytes: up.bytes, duration: up.duration, width: up.width, height: up.height });
        } catch (error) {
          if (alive.current) patch(key, { error: error instanceof Error ? error.message : "Upload failed." });
        }
      }
    })();
    return () => {
      alive.current = false;
    };
    // The upload starts once, when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const uploading = items.some((i) => !i.publicId && !i.error);
  const ready = items.filter((i) => i.publicId);
  const busyThumb = items.some((i) => i.thumbBusy);

  async function close() {
    if (uploading || saving) {
      const { ok } = await confirm({ title: "Stop this upload?", body: "The videos still uploading will be discarded.", confirmLabel: "Discard", cancelLabel: "Keep uploading", danger: true });
      if (!ok) return;
    } else if (ready.length) {
      const { ok } = await confirm({ title: "Close without saving?", body: "The uploaded videos will not be added to your library.", confirmLabel: "Close", cancelLabel: "Go back", danger: true });
      if (!ok) return;
    }
    onClose();
  }

  async function applyCrop(key: string, blob: Blob) {
    setCropping(null);
    patch(key, { thumbBusy: true, thumbError: undefined });
    try {
      const url = await uploadImage(blob, ticket);
      patch(key, { thumbUrl: url, thumbBusy: false });
    } catch (error) {
      patch(key, { thumbBusy: false, thumbError: error instanceof Error ? error.message : "Could not upload the thumbnail." });
    }
  }

  async function save() {
    setSaving(true);
    let saved = 0;
    for (const i of ready) {
      const res = await fetch("/api/admin/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: i.file.name, title: i.title.trim(), caption: i.caption, thumbnailUrl: i.thumbUrl ?? "", publicId: i.publicId, videoUrl: i.videoUrl, bytes: i.bytes, duration: i.duration, width: i.width, height: i.height }),
      });
      const data = (await res.json().catch(() => ({}))) as { video?: AdminVideo; error?: string };
      if (res.ok && data.video) {
        onAdded(data.video);
        saved++;
        setItems((cur) => cur.filter((x) => x.key !== i.key));
      } else {
        patch(i.key, { error: data.error ?? "Could not save the video." });
      }
    }
    setSaving(false);
    if (saved) onNotice(saved === 1 ? "Video added to your library." : `${saved} videos added to your library.`);
    if (saved === ready.length) onClose();
  }

  return (
    <>
      <Modal onClose={() => void close()} label="Video details" panelClassName="max-w-3xl p-5 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-semibold text-ink-black sm:text-3xl">Video details</h2>
            <p className="mt-1 text-[15px] text-muted">Fill these in while the upload runs. You can change them later.</p>
          </div>
          <button type="button" onClick={() => void close()} aria-label="Close" className="grid size-10 shrink-0 place-items-center rounded-full bg-black/5 text-xl transition hover:bg-black/10">
            ×
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {items.map((i) => {
            const auto = i.publicId ? autoFrame(ticket.cloudName, i.publicId) : "";
            return (
              <section key={i.key} className="rounded-3xl bg-canvas p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate font-medium">{i.file.name}</span>
                  <span className={cx("shrink-0 whitespace-nowrap", i.error ? "text-red-700" : "text-muted")}>
                    {i.error ? "failed" : i.publicId ? `Uploaded · ${fmtMb(i.file.size)}` : `${Math.round(i.progress * 100)}% of ${fmtMb(i.file.size)}`}
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand/10">
                  <div className={cx("h-full rounded-full transition-[width]", i.error ? "bg-red-500" : "bg-gradient-to-r from-brand to-brand-sky")} style={{ width: `${(i.error ? 1 : i.progress) * 100}%` }} />
                </div>
                {i.error && (
                  <p className="mt-2 flex items-center gap-3 text-sm text-red-700">
                    <span className="flex-1">{i.error}</span>
                    <button type="button" className="underline" onClick={() => setItems((cur) => cur.filter((x) => x.key !== i.key))}>
                      Remove
                    </button>
                  </p>
                )}

                <div className="mt-4 space-y-4">
                  <label className="block">
                    <span className="flex justify-between text-[15px] font-medium">
                      Title <span className="text-xs font-normal text-muted">{i.title.length}/100</span>
                    </span>
                    <input className={`${fieldClass} mt-1.5`} value={i.title} maxLength={100} onChange={(e) => patch(i.key, { title: e.target.value })} placeholder="Add a title that describes your video" />
                  </label>
                  <label className="block">
                    <span className="text-[15px] font-medium">Description</span>
                    <textarea className={`${fieldClass} mt-1.5 min-h-28`} value={i.caption} maxLength={5000} onChange={(e) => patch(i.key, { caption: e.target.value })} placeholder="Tell viewers about your video" />
                  </label>

                  <div>
                    <p className="text-[15px] font-medium">Thumbnail</p>
                    <p className="text-sm text-muted">Pick a frame from the video or upload your own picture and crop it.</p>
                    <div className="mt-2 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          pickFor.current = i.key;
                          picker.current?.click();
                        }}
                        disabled={i.thumbBusy}
                        className="relative grid h-28 w-44 place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-brand/40 bg-white text-center text-sm text-brand transition hover:bg-brand/5 disabled:opacity-60"
                      >
                        {i.thumbUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary image uploaded by the admin
                          <img src={i.thumbUrl} alt="Your thumbnail" className="size-full object-cover" />
                        ) : (
                          <span className="px-2">{i.thumbBusy ? "Uploading…" : "Upload thumbnail"}</span>
                        )}
                        {i.thumbUrl && (
                          <span className="absolute inset-x-0 bottom-0 bg-ink-black/65 py-1 text-xs text-white">{i.thumbBusy ? "Uploading…" : "Change & crop"}</span>
                        )}
                        {i.thumbUrl && (
                          <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-brand text-white">
                            <CheckIcon />
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={!auto}
                        onClick={() => patch(i.key, { thumbUrl: undefined, thumbError: undefined })}
                        className={cx("relative grid h-28 w-44 place-items-center overflow-hidden rounded-2xl border-2 bg-ink-black text-sm text-white/70 transition disabled:opacity-60", !i.thumbUrl && auto ? "border-brand" : "border-transparent")}
                      >
                        {auto ? (
                          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary frame grab
                          <img src={auto} alt="Frame from the video" className="size-full object-contain" />
                        ) : (
                          "Preparing…"
                        )}
                        <span className="absolute inset-x-0 bottom-0 bg-ink-black/65 py-1 text-xs text-white">Frame from video</span>
                        {!i.thumbUrl && auto && (
                          <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-brand text-white">
                            <CheckIcon />
                          </span>
                        )}
                      </button>
                    </div>
                    {i.thumbError && <p className="mt-2 text-sm text-red-700">{i.thumbError}</p>}
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        <input
          ref={picker}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            if (file.size > 10 * 1048576) return onNotice("Choose an image under 10 MB.", "error");
            setCropping({ key: pickFor.current, file });
          }}
        />

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
          <p className="text-sm text-muted sm:mr-auto">{uploading ? "Wait for the upload to finish, then save." : ready.length ? "Ready to add to your library." : ""}</p>
          <Btn variant="soft" onClick={() => void close()}>
            Cancel
          </Btn>
          <Btn onClick={() => void save()} loading={saving} disabled={uploading || busyThumb || ready.length === 0}>
            {uploading ? "Uploading…" : ready.length > 1 ? `Save ${ready.length} videos` : "Save video"}
          </Btn>
        </div>
      </Modal>
      {cropping && <CropDialog file={cropping.file} onCancel={() => setCropping(null)} onDone={(blob) => void applyCrop(cropping.key, blob)} />}
    </>
  );
}
