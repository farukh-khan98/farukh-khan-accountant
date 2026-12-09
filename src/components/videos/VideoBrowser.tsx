"use client";

import { useMemo, useState } from "react";
import Button from "@/components/common/Button";
import { cn, reveal } from "@/components/common/helper";
import type { VideoChannel, VideosPageData } from "@/data/videos";
import { filterVideos, LEVELS, topicsOf } from "@/lib/videos";
import type { VideoLevel, VideoSummary } from "@/types/videos";
import VideoCard from "./VideoCard";

type ListCopy = VideosPageData["list"];

/** One filter chip, like YouTube's chip bar: grey, turning black when chosen. */
function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-9 shrink-0 rounded-lg px-4 text-[15px] leading-6 font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        active ? "bg-ink-black text-white" : "bg-[#f2f2f2] text-ink-black hover:bg-[#e5e5e5]",
      )}
    >
      {children}
    </button>
  );
}

/**
 * The video list in YouTube's layout: a chip bar that stays at the top while you scroll (All, topics, then levels), and a
 * tight grid of cards (12 at first) with a "Load more" button. Changing a filter starts again from the first 12.
 */
export default function VideoBrowser({ videos, copy, channel }: { videos: VideoSummary[]; copy: ListCopy; channel: Pick<VideoChannel, "name" | "avatar"> }) {
  const [topic, setTopic] = useState<string | null>(null);
  const [level, setLevel] = useState<VideoLevel | null>(null);
  const [shown, setShown] = useState(copy.pageSize);

  const topics = useMemo(() => topicsOf(videos), [videos]);
  const levels = useMemo(() => LEVELS.filter((l) => videos.some((v) => v.level === l.value)), [videos]);
  const filtered = useMemo(() => filterVideos(videos, topic, level), [videos, topic, level]);

  if (!videos.length) return <p className="text-lead mx-auto max-w-[480px] py-16 text-center">{copy.emptyText}</p>;

  const visible = filtered.slice(0, shown);
  const remaining = filtered.length - visible.length;
  const fresh = Boolean(topic || level);
  const pickTopic = (t: string) => {
    setTopic((cur) => (cur === t ? null : t));
    setShown(copy.pageSize);
  };
  const pickLevel = (l: VideoLevel) => {
    setLevel((cur) => (cur === l ? null : l));
    setShown(copy.pageSize);
  };

  return (
    <div>
      <div className="sticky top-0 z-30 -mx-5 bg-white/95 px-5 py-3 backdrop-blur sm:mx-0 sm:px-0">
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Chip
            active={!topic && !level}
            onClick={() => {
              setTopic(null);
              setLevel(null);
              setShown(copy.pageSize);
            }}
          >
            {copy.allLabel}
          </Chip>
          {topics.length ? (
            <div role="group" aria-label={copy.topicLabel} className="flex shrink-0 items-center gap-2">
              {topics.map((t) => (
                <Chip key={t} active={topic === t} onClick={() => pickTopic(t)}>{t}</Chip>
              ))}
            </div>
          ) : null}
          {levels.length > 1 ? (
            <>
              <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-[#d9d9d9]" />
              <div role="group" aria-label={copy.levelLabel} className="flex shrink-0 items-center gap-2">
                {levels.map((l) => (
                  <Chip key={l.value} active={level === l.value} onClick={() => pickLevel(l.value)}>{l.label}</Chip>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>

      <div className="mt-4 lg:mt-6">
        <p role="status" aria-live="polite" className="sr-only">
          {filtered.length} / {videos.length}
        </p>
        {visible.length ? (
          <ul className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visible.map((v, i) => (
              // the first batch fades in on scroll; cards added later (or after a filter) use a plain CSS entrance
              <li key={v.slug} {...(i < copy.pageSize && !fresh ? reveal("card", (i % 4) * 100) : {})} className={i < copy.pageSize && !fresh ? undefined : "animate-[fk-note-in_0.5s_cubic-bezier(0.16,1,0.3,1)] motion-reduce:animate-none"}>
                <VideoCard video={v} watchLabel={copy.watchLabel} channel={channel} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-lead mx-auto max-w-[520px] py-10 text-center">{copy.noResultsText}</p>
        )}
      </div>

      {remaining > 0 ? (
        <div className="mt-12 flex justify-center">
          <Button type="button" size="md" onClick={() => setShown((n) => n + copy.pageSize)} aria-label={`${copy.loadMoreLabel} (${remaining})`}>
            {copy.loadMoreLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
