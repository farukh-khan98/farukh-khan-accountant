"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import {
  CHANNELS,
  CHANNEL_LABEL,
  type AdminVideo,
  type Channel,
  type Connections,
  type VideoStatus,
} from "@/types/admin";

/** Small building blocks shared by the admin tabs, styled like the public site (blue, black pill, soft cards). */

/** The private "Admin settings" document in Sanity Studio: login email, password and platform keys. */
export const ADMIN_SETTINGS_URL = "https://farukh-khan-accountant.sanity.studio/structure/admin.settings";

export const cx = (...c: (string | false | null | undefined)[]) =>
  c.filter(Boolean).join(" ");

export const fmtDateTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";
/** "Mon, 21 Dec 2026" and "2:25 pm", for posted videos. */
export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
export const fmtDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
export const fmtSize = (b: number) =>
  b > 1e9
    ? `${(b / 1e9).toFixed(1)} GB`
    : `${Math.max(1, Math.round(b / 1e6))} MB`;
export const fmtDuration = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/** ISO time -> value for <input type="datetime-local"> in the browser's own time zone. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export async function api<T>(
  url: string,
  init?: RequestInit,
): Promise<T & { error?: string }> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok && !data.error) data.error = `Request failed (${res.status}).`;
  return data;
}

/* ---------------------------------- buttons --------------------------------- */

type BtnVariant = "primary" | "dark" | "soft" | "ghost" | "danger" | "dangerSolid";
const BTN: Record<BtnVariant, string> = {
  primary:
    "relative isolate overflow-hidden bg-brand text-white btn-primary-shadow hover:brightness-110",
  dark: "bg-ink-black text-white hover:bg-ink",
  soft: "bg-brand/10 text-brand hover:bg-brand/15",
  ghost: "border border-black/15 bg-white text-ink hover:bg-black/5",
  danger: "text-red-600 hover:bg-red-50",
  dangerSolid: "bg-red-600 text-white hover:bg-red-700",
};

/** A tick drawn as an SVG, so it sits exactly in the middle of its circle (a text "✓" never does). */
export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={cx("size-3", className)} aria-hidden>
      <path d="m3.5 8 3 3 6-6.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={cx("size-4 animate-spin", className)} aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Btn({
  variant = "primary",
  className,
  loading,
  disabled,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: BtnVariant;
  loading?: boolean;
}) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[15px] font-medium whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-50",
        BTN[variant],
        className,
      )}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export const fieldClass =
  "w-full rounded-2xl border border-black/12 bg-white px-4 py-2.5 text-[15px] text-ink outline-none transition placeholder:text-muted/70 focus:border-brand focus:ring-4 focus:ring-brand/15 disabled:bg-black/5";

/* ------------------------------ status & icons ------------------------------ */

const STATUS: Record<VideoStatus, { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "bg-white text-muted shadow-sm" },
  scheduled: { label: "Scheduled", cls: "bg-amber-100 text-amber-800" },
  publishing: { label: "Posting…", cls: "bg-sky-100 text-sky-800" },
  published: { label: "Published", cls: "bg-emerald-100 text-emerald-800" },
  failed: { label: "Needs attention", cls: "bg-red-100 text-red-700" },
};

export function StatusBadge({ status }: { status: VideoStatus }) {
  const s = STATUS[status];
  return (
    <span
      className={cx(
        "rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap",
        s.cls,
      )}
    >
      {s.label}
    </span>
  );
}

const ICON_PATH: Record<Channel, ReactNode> = {
  youtube: (
    <path d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.3 5 12 5 12 5s-6.3 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2C2 8.76 2 12 2 12s0 3.24.4 4.8a2.5 2.5 0 0 0 1.76 1.77C5.7 19 12 19 12 19s6.3 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77C22 15.24 22 12 22 12s0-3.24-.4-4.8ZM10 15V9l5.2 3L10 15Z" />
  ),
  instagram: (
    <path d="M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2Zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8A3.6 3.6 0 0 0 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6A3.6 3.6 0 0 0 16.4 4H7.6Zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
  ),
  facebook: (
    <path d="M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-.95.4-1.7 1.8-1.7h1.6V3.8A20 20 0 0 0 14.6 3.7c-2.6 0-4.1 1.55-4.1 4.3v2.5H7.7v3.3h2.8V22h3Z" />
  ),
};

const ICON_COLOR: Record<Channel, string> = {
  youtube: "#ff0033",
  instagram: "#d62976",
  facebook: "#1877f2",
};

export function PlatformIcon({
  channel,
  size = 18,
  muted,
}: {
  channel: Channel;
  size?: number;
  muted?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={muted ? "#a0a4ab" : ICON_COLOR[channel]}
      aria-label={CHANNEL_LABEL[channel]}
      role="img"
    >
      {ICON_PATH[channel]}
    </svg>
  );
}

/** Row of small platform icons: coloured when posted, outlined-grey when only planned. */
export function PlatformDots({ video }: { video: AdminVideo }) {
  const posted = new Set(
    video.results.filter((r) => r.status === "posted").map((r) => r.channel),
  );
  if (!video.channels.length)
    return <span className="text-xs text-muted">No platform chosen</span>;
  return (
    <span className="flex items-center gap-1.5">
      {video.channels.map((c) => (
        <span
          key={c}
          title={`${CHANNEL_LABEL[c]}${posted.has(c) ? " (posted)" : ""}`}
        >
          <PlatformIcon channel={c} size={16} muted={!posted.has(c)} />
        </span>
      ))}
    </span>
  );
}

/** Big toggle cards for choosing platforms. */
export function PlatformPicker({
  value,
  onChange,
  connections,
  disabled,
  short,
  onShort,
}: {
  value: Channel[];
  onChange: (next: Channel[]) => void;
  connections: Connections;
  disabled?: boolean;
  short?: boolean;
  onShort?: (next: boolean) => void;
}) {
  return (
    <div className="@container">
      <div
        className="grid grid-cols-3 gap-2 @2xl:gap-3"
        role="group"
        aria-label="Platforms"
      >
        {CHANNELS.map((c) => {
          const on = value.includes(c);
          const ready = connections[c].connected;
          return (
            <button
              key={c}
              type="button"
              disabled={disabled || (!ready && !on)}
              aria-pressed={on}
              title={!ready && !on ? `${CHANNEL_LABEL[c]} is not connected yet. Connect it in the Platforms tab.` : undefined}
              onClick={() =>
                onChange(on ? value.filter((x) => x !== c) : [...value, c])
              }
              className={cx(
                "relative flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border-2 px-2 py-3 text-center transition disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-black/10 @2xl:flex-row @2xl:gap-3 @2xl:px-4 @2xl:text-left",
                on
                  ? "border-brand bg-brand/6 shadow-[0_8px_20px_rgb(18_86_255/0.12)]"
                  : "border-black/10 bg-white hover:border-black/25",
              )}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white shadow-card">
                <PlatformIcon channel={c} size={22} />
              </span>
              <span className="w-full min-w-0 @2xl:flex-1">
                <span className="block truncate font-semibold text-ink-black">
                  {CHANNEL_LABEL[c]}
                </span>
                <span
                  className={cx(
                    "block truncate text-xs",
                    ready ? "text-emerald-700" : "text-amber-700",
                  )}
                >
                  {ready ? (
                    "Connected"
                  ) : (
                    <>
                      <span className="@2xl:hidden">Not set up</span>
                      <span className="hidden @2xl:inline">Not connected</span>
                    </>
                  )}
                </span>
              </span>
              <span
                className={cx(
                  "absolute top-2 right-2 grid size-5 shrink-0 place-items-center rounded-full border-2 text-white @2xl:static @2xl:size-6",
                  on ? "border-brand bg-brand" : "border-black/20",
                )}
                aria-hidden
              >
                {on && <CheckIcon />}
              </span>
            </button>
          );
        })}
      </div>
      {onShort && value.includes("youtube") && (
        <button
          type="button"
          role="switch"
          aria-checked={!!short}
          disabled={disabled}
          onClick={() => onShort(!short)}
          className={cx(
            "mt-3 flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition disabled:opacity-60",
            short
              ? "border-brand bg-brand/6"
              : "border-black/10 bg-white hover:border-black/25",
          )}
        >
          <span
            className={cx(
              "relative h-6 w-11 shrink-0 rounded-full transition",
              short ? "bg-brand" : "bg-black/20",
            )}
            aria-hidden
          >
            <span
              className={cx(
                "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all",
                short ? "left-[22px]" : "left-0.5",
              )}
            />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-ink-black">
              Post to YouTube as a Short
            </span>
            <span className="block text-xs text-muted">
              Vertical or square, up to 3 minutes.
            </span>
          </span>
        </button>
      )}
    </div>
  );
}

/** A heading in the site's style: dark words with one blue italic accent. */
export function PageHeading({
  lead,
  accent,
  sub,
}: {
  lead: string;
  accent: string;
  sub?: string;
}) {
  return (
    <div>
      <h1 className="font-heading text-[clamp(2rem,4vw,3rem)] leading-[1.1] font-semibold text-ink-black">
        {lead} <em className="font-medium text-brand">{accent}</em>
      </h1>
      {sub && <p className="mt-2 max-w-2xl text-[17px] text-muted">{sub}</p>}
    </div>
  );
}

/** Video thumbnail (a frame grabbed by Cloudinary), 9:16. */
export function Thumb({
  video,
  className,
}: {
  video: AdminVideo;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "relative aspect-[9/16] overflow-hidden rounded-2xl bg-ink-black",
        className,
      )}
    >
      {video.thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary frame grab, not part of the public site
        <img
          src={video.thumbnailUrl}
          alt=""
          className="h-full w-full object-cover"
          loading="lazy"
        />
      )}
    </div>
  );
}
