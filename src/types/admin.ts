/** Shared shapes for the /admin video studio (server and browser). */

export const CHANNELS = ["youtube", "instagram", "facebook"] as const;
export type Channel = (typeof CHANNELS)[number];

export const CHANNEL_LABEL: Record<Channel, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
  facebook: "Facebook",
};

export type VideoStatus = "draft" | "scheduled" | "publishing" | "published" | "failed";

export interface ChannelResult {
  channel: Channel;
  status: "posted" | "failed";
  remoteId?: string;
  url?: string;
  error?: string;
  at?: string;
}

export interface AdminVideo {
  id: string;
  title: string;
  caption: string;
  tags: string[];
  fileName: string;
  publicId: string;
  videoUrl: string;
  thumbnailUrl: string;
  /** True when the thumbnail was chosen at upload, not the automatic frame. */
  customThumbnail: boolean;
  bytes: number;
  duration: number;
  width: number;
  height: number;
  channels: Channel[];
  /** Post the YouTube copy as a Short. */
  youtubeShort: boolean;
  status: VideoStatus;
  scheduledAt: string | null;
  publishedAt: string | null;
  attempts: number;
  results: ChannelResult[];
  createdAt: string;
}

export interface Connections {
  youtube: { connected: boolean; label?: string; canConnect: boolean };
  instagram: { connected: boolean };
  facebook: { connected: boolean };
  uploads: boolean;
}

/** Answer of "Check connection" for one platform, in plain words. */
export interface ConnectionCheck {
  state: "ok" | "warning" | "error" | "missing";
  message: string;
}

/** The private "Admin settings" document (Sanity id `admin.settings`). */
export interface AdminSettings {
  youtubePrivacy?: "public" | "unlisted" | "private";
  defaultHashtags?: string;
  facebookPageId?: string;
  facebookPageToken?: string;
  instagramUserId?: string;
  instagramToken?: string;
  youtubeClientId?: string;
  youtubeClientSecret?: string;
  youtubeRefreshToken?: string;
  youtubeChannel?: string;
}
