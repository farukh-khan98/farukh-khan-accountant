import type { CSSProperties } from "react";
import type { UsedToolChip } from "@/types/expertise";

/** Where each paper chip sits inside the 274x128 note area (Figma), and how far it is tilted. Extra chips reuse the spots. */
const spots = [
  { x: 20, y: 6, r: -8 },
  { x: 142, y: 0, r: 9 },
  { x: 69, y: 31, r: 2 },
  { x: 40, y: 55, r: 8 },
  { x: 132, y: 48, r: -9 },
  { x: 16, y: 81, r: -5 },
  { x: 70, y: 95, r: -3 },
];

/**
 * Figma: "Frame 2147207742" 314x202 frosted glass card (shared `glass-card` look from the homepage hero) holding a grey
 * note with tilted paper chips. Each chip bobs gently on its own rhythm.
 */
export default function UsedToolsCard({ title, chips }: { title: string; chips: UsedToolChip[] }) {
  return (
    <div className="glass-card float-slow mx-auto w-[314px] max-w-full rounded-[18px] p-[10.9px]">
      <p className="mb-[10.9px] text-center text-[15.4px] leading-[23px] font-semibold text-ink-black">{title}</p>
      <div className="relative h-[146px] rounded-[10.9px] bg-[#f4f4f4]/80 p-[9px] shadow-[0_1px_1px_rgb(0_0_0/0.25),0_3.6px_10px_rgb(0_0_0/0.25)]">
        <ul className="relative h-[128px]">
          {chips.map((chip, i) => {
            const s = spots[i % spots.length];
            return (
              <li
                key={chip.label}
                className="intro intro-pop chip-bob absolute rounded-[5.3px] bg-white px-[20px] py-[6.6px] font-heading text-[11.85px] leading-[1.35] whitespace-nowrap text-ink-black shadow-[0_5px_5px_rgb(0_0_0/0.18)]"
                style={{ left: s.x, top: s.y, "--r": `${s.r}deg`, "--bob": `${(i % 4) * -1.3}s`, "--d": `${1000 + i * 90}ms` } as CSSProperties}
              >
                {chip.label}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
