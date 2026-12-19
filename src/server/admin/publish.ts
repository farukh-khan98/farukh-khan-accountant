import { CHANNEL_LABEL, type Channel } from "@/types/admin";
import { postToChannel } from "./publishers";
import { claimVideo, dueVideos, finalStatus, getSettings, getVideoDoc, patchVideo, recordChannelResult, type VideoDoc } from "./store";

/** Post one video to one channel and save the outcome. A channel that already posted is never posted twice. */
export async function publishChannel(id: string, channel: Channel, opts: { finalize: boolean }) {
  const doc = await getVideoDoc(id);
  if (!doc) throw new Error("Video not found.");
  if (doc.results?.some((r) => r.channel === channel && r.status === "posted")) {
    return { ok: true, already: true as const, video: await recordChannelResult(id, { ...doc.results.find((r) => r.channel === channel)! }, opts) };
  }
  const outcome = await postToChannel(channel, doc, await getSettings(true));
  const error = outcome.notConnected ? `${CHANNEL_LABEL[channel]} is not connected yet (add its keys in Sanity → Admin settings).` : outcome.error;
  const video = await recordChannelResult(
    id,
    outcome.ok
      ? { channel, status: "posted", remoteId: outcome.remoteId, url: outcome.url }
      : { channel, status: "failed", error },
    opts,
  );
  return { ok: outcome.ok, error, video };
}

/** Publish every chosen channel of a claimed video, one after another; one failure never blocks the rest. */
async function runVideo(doc: VideoDoc): Promise<string> {
  const settings = await getSettings(true);
  const channels = doc.channels ?? [];
  const lines: string[] = [];
  let results = doc.results ?? [];
  for (const channel of channels) {
    if (results.some((r) => r.channel === channel && r.status === "posted")) continue;
    const outcome = await postToChannel(channel, doc, settings);
    const error = outcome.notConnected ? `${CHANNEL_LABEL[channel]} is not connected.` : outcome.error;
    const saved = await recordChannelResult(
      doc._id,
      outcome.ok ? { channel, status: "posted", remoteId: outcome.remoteId, url: outcome.url } : { channel, status: "failed", error },
      { finalize: false },
    );
    results = saved.results;
    lines.push(`${channel}: ${outcome.ok ? "posted" : `FAILED ${error}`}`);
  }

  const attempts = (doc.attempts ?? 0) + 1;
  const fin = finalStatus(channels, results, attempts);
  // One automatic retry on the next run; after that the admin sees "failed" and decides.
  if (fin.status === "failed" && attempts < 2) {
    await patchVideo(doc._id, { status: "scheduled", attempts });
    lines.push("will retry on the next run");
  } else {
    await patchVideo(doc._id, fin);
  }
  return lines.join("; ");
}

/** Called by the Cloudflare cron trigger every few minutes. */
export async function publishDueVideos() {
  const due = await dueVideos(2);
  const done: { id: string; summary: string }[] = [];
  for (const doc of due) {
    if (!(await claimVideo(doc))) continue;
    try {
      done.push({ id: doc._id, summary: await runVideo(doc) });
    } catch (error) {
      console.error("[admin] scheduled publish crashed", doc._id, error);
      await patchVideo(doc._id, { status: "failed", attempts: (doc.attempts ?? 0) + 1 }).catch((e) => console.error("[admin] could not mark failed", e));
      done.push({ id: doc._id, summary: `crashed: ${error instanceof Error ? error.message : String(error)}` });
    }
  }
  return { checked: due.length, done };
}
