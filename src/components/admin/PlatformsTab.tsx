"use client";

import { useState, type ReactNode } from "react";
import { CHANNELS, CHANNEL_LABEL, type Channel, type ConnectionCheck, type Connections } from "@/types/admin";
import { ADMIN_SETTINGS_URL, Btn, PageHeading, PlatformIcon, api, cx } from "./ui";

interface Info {
  blurb: string;
  steps: string[];
}

const INFO: Record<Channel, Info> = {
  youtube: {
    blurb: "Post videos and Shorts to your YouTube channel.",
    steps: ["Click Connect YouTube.", "Choose the Google account that owns the channel.", "Allow access. You come straight back here."],
  },
  instagram: {
    blurb: "Publish Reels to your Instagram professional account.",
    steps: [
      "Use an Instagram Business or Creator account linked to a Facebook Page.",
      "Set up Facebook first: the same access token works for Instagram.",
      "Press Check connection here to see your Instagram account ID, then paste it in Sanity → Admin settings.",
    ],
  },
  facebook: {
    blurb: "Post videos to your Facebook Page.",
    steps: ["In a Meta developer app, create a long-lived Page access token.", "Paste the Page ID and token in Sanity → Admin settings and Publish.", "Come back here and press Check connection."],
  },
};

function StatusPill({ on }: { on: boolean }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap", on ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800")}>
      <span className={cx("size-2 rounded-full", on ? "bg-emerald-500" : "bg-amber-500")} aria-hidden />
      {on ? "Connected" : "Not connected"}
    </span>
  );
}

const CHECK_STYLE: Record<ConnectionCheck["state"], string> = {
  ok: "bg-emerald-50 text-emerald-900",
  warning: "bg-amber-50 text-amber-900",
  missing: "bg-amber-50 text-amber-900",
  error: "bg-red-50 text-red-800",
};

/** Tries the saved keys without posting anything and shows the answer in plain words. */
function CheckConnection({ channel, onConnections }: { channel: Channel; onConnections: (c: Connections) => void }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ConnectionCheck | null>(null);

  async function run() {
    setBusy(true);
    setResult(null);
    try {
      const data = await api<{ check?: ConnectionCheck; connections?: Connections }>("/api/admin/check-connection", { method: "POST", body: JSON.stringify({ channel }) });
      setResult(data.check ?? { state: "error", message: data.error ?? "The check could not run." });
      if (data.connections) onConnections(data.connections);
    } catch (error) {
      console.error("[admin] connection check", error);
      setResult({ state: "error", message: "Network problem. Try again." });
    }
    setBusy(false);
  }

  return (
    <div className="mb-3 space-y-3">
      <div aria-live="polite">{result && <p className={cx("rounded-2xl px-4 py-3 text-sm break-words", CHECK_STYLE[result.state])}>{result.message}</p>}</div>
      <Btn variant="soft" loading={busy} disabled={busy} onClick={() => void run()} className="w-full">
        {busy ? "Checking…" : "Check connection"}
      </Btn>
    </div>
  );
}

const linkBtn = "inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-[15px] font-medium whitespace-nowrap transition";

/** One card per platform: status, what it does, how to connect, and the connect button. */
export default function PlatformsTab({ connections, onConnections }: { connections: Connections; onConnections: (c: Connections) => void }) {
  const connectedCount = CHANNELS.filter((c) => connections[c].connected).length;

  return (
    <div className="space-y-8">
      <PageHeading lead="Connect" accent="your platforms." sub={`${connectedCount} of ${CHANNELS.length} connected. Videos can only go to the platforms that show green.`} />

      <div className="grid gap-5 lg:grid-cols-3">
        {CHANNELS.map((c) => {
          const on = connections[c].connected;
          const yt = connections.youtube;
          let action: ReactNode;
          let note: ReactNode = null;

          if (c === "youtube") {
            if (yt.canConnect) {
              action = (
                <a href="/api/admin/youtube/auth" className={cx(linkBtn, on ? "border border-black/15 bg-white text-ink hover:bg-black/5" : "btn-primary-shadow relative isolate overflow-hidden bg-brand text-white hover:brightness-110")}>
                  {on ? "Reconnect YouTube" : "Connect YouTube"}
                </a>
              );
              note = on ? "Reconnect if posting or deleting from here stops working." : null;
            } else {
              action = (
                <a href={ADMIN_SETTINGS_URL} target="_blank" rel="noreferrer" className={cx(linkBtn, "border border-black/15 bg-white text-ink hover:bg-black/5")}>
                  Add Google keys in Sanity ↗
                </a>
              );
              note = "The Google client ID and secret are missing.";
            }
          } else {
            action = (
              <a href={ADMIN_SETTINGS_URL} target="_blank" rel="noreferrer" className={cx(linkBtn, on ? "border border-black/15 bg-white text-ink hover:bg-black/5" : "bg-ink-black text-white hover:bg-ink")}>
                {on ? "Update keys in Sanity ↗" : "Open Sanity settings ↗"}
              </a>
            );
          }

          return (
            <section key={c} className={cx("flex flex-col rounded-[2rem] bg-white p-6 shadow-card", on && "ring-2 ring-emerald-500/25")}>
              <div className="flex items-start justify-between gap-3">
                <span className="grid size-14 place-items-center rounded-2xl bg-canvas shadow-card">
                  <PlatformIcon channel={c} size={30} />
                </span>
                <StatusPill on={on} />
              </div>
              <h2 className="mt-5 font-heading text-2xl font-semibold text-ink-black">{CHANNEL_LABEL[c]}</h2>
              <p className="mt-1 text-muted">{INFO[c].blurb}</p>
              {c === "youtube" && on && yt.label && (
                <p className="mt-3 rounded-2xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
                  Channel: <strong className="font-semibold">{yt.label}</strong>
                </p>
              )}

              {!on && (
                <ol className="mt-5 space-y-2.5 text-[15px] text-ink">
                  {INFO[c].steps.map((s, i) => (
                    <li key={s} className="flex items-start gap-3">
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-brand/10 text-xs font-semibold text-brand">{i + 1}</span>
                      <span className="min-w-0">{s}</span>
                    </li>
                  ))}
                </ol>
              )}

              <div className="mt-auto pt-6">
                <CheckConnection channel={c} onConnections={onConnections} />
                {action}
                {note && <p className="mt-2 text-center text-xs text-muted">{note}</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
