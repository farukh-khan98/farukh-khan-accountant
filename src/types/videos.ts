export type VideoLevel = "basic" | "intermediate" | "advanced";

/** "short" = YouTube Short (vertical), "video" = an ordinary wide video */
export type VideoFormat = "video" | "short";

/** The series a video belongs to, as shown on a card. */
export interface VideoSeriesRef {
  title: string;
  slug: string;
}

/** What a video card needs. The picture is derived from `youtubeId`, so nothing is stored for it. */
export interface VideoSummary {
  youtubeId: string;
  title: string;
  slug: string;
  description: string;
  /** ISO date */
  publishedAt: string;
  format: VideoFormat;
  level: VideoLevel;
  topics: string[];
  featured: boolean;
  /** Seconds, when known */
  durationSeconds?: number;
  episode?: number;
  series?: VideoSeriesRef;
}

export interface VideoDetail extends VideoSummary {
  summary?: string;
  transcript?: string;
  dayType?: string;
  seo?: { title?: string; description?: string };
}

export interface VideoSeries {
  title: string;
  slug: string;
  description?: string;
  level: VideoLevel;
  order: number;
  /** How many videos are in it */
  count: number;
}
