"use client";

import { useMemo, useState } from "react";
import Button from "@/components/common/Button";
import { cn, reveal } from "@/components/common/helper";
import { filterVideos, LEVELS, topicsOf } from "@/lib/videos";
import type { videosData } from "@/data/videos";
import type { VideoLevel, VideoSummary } from "@/types/videos";
import VideoCard from "./VideoCard";

type ListCopy = (typeof videosData)["list"];

/** Pill button for one filter choice. */
function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-10 shrink-0 rounded-full border px-5 text-[16px] leading-6 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        active ? "border-brand bg-brand text-white" : "border-[#e6e6e6] bg-white text-ink-black hover:bg-[#eef3ff]",
      )}
    >
      {children}
    </button>
  );
}

/** The video list: topic and level filters, the cards (9 at first) and a "Load more" button. Changing a filter starts again from the first 9. */
export default function VideoBrowser({ videos, copy }: { videos: VideoSummary[]; copy: ListCopy }) {
  const [topic, setTopic] = useState<string | null>(null);
  const [level, setLevel] = useState<VideoLevel | null>(null);
  const [shown, setShown] = useState(copy.pageSize);

  const topics = useMemo(() => topicsOf(videos), [videos]);
  const levels = useMemo(() => LEVELS.filter((l) => videos.some((v) => v.level === l.value)), [videos]);
  const filtered = useMemo(() => filterVideos(videos, topic, level), [videos, topic, level]);

  if (!videos.length) return <p className="text-lead mx-auto max-w-[480px] text-center">{copy.emptyText}</p>;

  const visible = filtered.slice(0, shown);
  const remaining = filtered.length - visible.length;
  const fresh = Boolean(topic || level);
  const pickTopic = (t: string | null) => {
    setTopic(t);
    setShown(copy.pageSize);
  };
  const pickLevel = (l: VideoLevel | null) => {
    setLevel(l);
    setShown(copy.pageSize);
  };

  return (
    <div>
      <div className="flex flex-col gap-4">
        {topics.length ? (
          <div role="group" aria-label={copy.topicLabel} className="flex flex-wrap items-center gap-2.5">
            <span className="mr-1 text-[16px] leading-6 font-semibold text-ink-black">{copy.topicLabel}</span>
            <Chip active={topic === null} onClick={() => pickTopic(null)}>{copy.allLabel}</Chip>
            {topics.map((t) => (
              <Chip key={t} active={topic === t} onClick={() => pickTopic(t)}>{t}</Chip>
            ))}
          </div>
        ) : null}
        {levels.length > 1 ? (
          <div role="group" aria-label={copy.levelLabel} className="flex flex-wrap items-center gap-2.5">
            <span className="mr-1 text-[16px] leading-6 font-semibold text-ink-black">{copy.levelLabel}</span>
            <Chip active={level === null} onClick={() => pickLevel(null)}>{copy.allLabel}</Chip>
            {levels.map((l) => (
              <Chip key={l.value} active={level === l.value} onClick={() => pickLevel(l.value)}>{l.label}</Chip>
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-8 lg:mt-10">
        <p role="status" aria-live="polite" className="sr-only">
          {filtered.length} / {videos.length}
        </p>
        {visible.length ? (
          <ul className="grid grid-cols-1 justify-center gap-6 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,350px))]">
            {visible.map((v, i) => (
              // the first batch fades in on scroll; cards added later (or after a filter) use a plain CSS entrance
              <li key={v.slug} {...(i < copy.pageSize && !fresh ? reveal("card", (i % 3) * 120) : {})} className={i < copy.pageSize && !fresh ? undefined : "animate-[fk-note-in_0.5s_cubic-bezier(0.16,1,0.3,1)] motion-reduce:animate-none"}>
                <VideoCard video={v} watchLabel={copy.watchLabel} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-lead mx-auto max-w-[520px] py-10 text-center">{copy.noResultsText}</p>
        )}
      </div>

      {remaining > 0 ? (
        <div className="mt-12 flex justify-center lg:mt-[56px]">
          <Button type="button" size="md" onClick={() => setShown((n) => n + copy.pageSize)} aria-label={`${copy.loadMoreLabel} (${remaining})`}>
            {copy.loadMoreLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
