import type { CSSProperties } from "react";

/** The confetti of four-point stars above "Thanks for Submitting": [x, y, size, colour] as drawn in Figma. */
const STARS: Array<[number, number, number, string]> = [
  [693, 201, 12, "#e8503a"],
  [666, 216, 14, "#f2923a"],
  [691, 226, 22, "#ee7f72"],
  [667, 247, 30, "#e9679f"],
  [689, 265, 26, "#f6b042"],
  [652, 269, 12, "#c23fd6"],
  [674, 292, 22, "#e4483a"],
  [700, 314, 22, "#b565c0"],
  [758, 219, 40, "#8ea2f2"],
  [775, 249, 34, "#e83e80"],
  [747, 251, 11, "#9b2fae"],
  [761, 278, 24, "#c795da"],
  [782, 283, 10, "#e04848"],
  [756, 301, 34, "#f0a468"],
];
/** A star with pinched sides, one unit from centre to tip. */
const STAR = "M0-1C.1-.4.4-.1 1 0C.4.1.1.4 0 1C-.1.4-.4.1-1 0C-.4-.1-.1-.4 0-1Z";

/** Each star bursts out from the middle, then keeps twinkling (see `.spark` in globals.css). */
export default function Sparkles() {
  return (
    <svg aria-hidden viewBox="645 193 150 133" className="h-auto w-[120px] overflow-visible lg:w-[150px]">
      {STARS.map(([x, y, size, color], i) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <g className="spark" style={{ "--fx": `${720 - x}px`, "--fy": `${260 - y}px`, "--d": `${(i % 7) * 70}ms`, "--t": `${(i % 5) * 0.35}s` } as CSSProperties}>
            <path d={STAR} fill={color} transform={`rotate(18) scale(${size / 2})`} />
          </g>
        </g>
      ))}
    </svg>
  );
}
