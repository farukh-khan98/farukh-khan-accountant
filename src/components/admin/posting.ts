import { CHANNEL_LABEL, type AdminVideo, type Channel, type Connections } from "@/types/admin";
import { api } from "./ui";

/** Which of the chosen channels still need a post, and which of those are not connected. */
export function postingPlan(video: AdminVideo, channels: Channel[], connections: Connections) {
  const posted = new Set(video.results.filter((r) => r.status === "posted").map((r) => r.channel));
  const todo = channels.filter((c) => !posted.has(c));
  const missing = todo.filter((c) => !connections[c].connected);
  return { todo, missing };
}

export const channelList = (channels: Channel[]) => channels.map((c) => CHANNEL_LABEL[c]).join(", ");

/**
 * Posts a video right now, one channel per request (each call stays short; the server keeps the status honest).
 * Returns the failures, empty when everything posted.
 */
export async function postToChannels(
  videoId: string,
  todo: Channel[],
  onProgress: (channel: Channel) => void,
  onVideo: (video: AdminVideo) => void,
): Promise<string[]> {
  const failed: string[] = [];
  for (const [i, channel] of todo.entries()) {
    onProgress(channel);
    const data = await api<{ ok?: boolean; video?: AdminVideo }>(`/api/admin/videos/${videoId}/publish`, {
      method: "POST",
      body: JSON.stringify({ channel, first: i === 0, last: i === todo.length - 1 }),
    });
    if (data.video) onVideo(data.video);
    if (data.error || !data.ok) failed.push(`${CHANNEL_LABEL[channel]}: ${data.error ?? "failed"}`);
  }
  return failed;
}
